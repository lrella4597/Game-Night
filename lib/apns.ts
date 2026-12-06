import { connect, type ClientHttp2Session } from "node:http2";
import { createPrivateKey, sign } from "node:crypto";
import type { PushPayload } from "@/lib/push";

// Notifications for the iPhone app, sent straight to Apple (APNs).
//
// The app stores its device token as "apns:<token>" in push_subscriptions,
// next to browser subscriptions, so the rest of the game doesn't care which
// kind a player has. Needs these Netlify environment variables, all from the
// Apple Developer account (see IOS-APP.md):
//   APNS_KEY_ID       the key's ID (10 characters)
//   APNS_TEAM_ID      the team ID (10 characters)
//   APNS_PRIVATE_KEY  the contents of the .p8 key file
//   APNS_BUNDLE_ID    the app's bundle ID, e.g. com.gamenightapp.traitors
//   APNS_SANDBOX      "true" only for builds run straight from Xcode

export function isApnsEndpoint(endpoint: string): boolean {
  return endpoint.startsWith("apns:");
}

let cachedJwt: { token: string; at: number } | null = null;

// Apple wants a fresh signed token at most every hour, and not more than
// every 20 minutes
function providerToken(): string | null {
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID;
  const pem = process.env.APNS_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!keyId || !teamId || !pem) return null;
  const now = Math.floor(Date.now() / 1000);
  if (cachedJwt && now - cachedJwt.at < 40 * 60) return cachedJwt.token;

  const b64 = (v: object | Buffer) =>
    (Buffer.isBuffer(v) ? v : Buffer.from(JSON.stringify(v))).toString("base64url");
  const unsigned = `${b64({ alg: "ES256", kid: keyId })}.${b64({ iss: teamId, iat: now })}`;
  const signature = sign("sha256", Buffer.from(unsigned), {
    key: createPrivateKey(pem),
    dsaEncoding: "ieee-p1363",
  });
  cachedJwt = { token: `${unsigned}.${b64(signature)}`, at: now };
  return cachedJwt.token;
}

let session: ClientHttp2Session | null = null;
function apnsSession(): ClientHttp2Session {
  if (session && !session.closed && !session.destroyed) return session;
  const host = process.env.APNS_SANDBOX === "true" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  session = connect(host);
  session.on("error", () => {
    session = null;
  });
  // Don't keep a serverless function alive just for this connection
  session.unref();
  return session;
}

export async function sendApns(endpoint: string, payload: PushPayload): Promise<void> {
  const deviceToken = endpoint.slice("apns:".length);
  const jwt = providerToken();
  const topic = process.env.APNS_BUNDLE_ID;
  if (!jwt || !topic) {
    console.error("APNs not configured: set APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY and APNS_BUNDLE_ID");
    return;
  }

  const body = JSON.stringify({
    aps: { alert: { title: payload.title, body: payload.body }, sound: "default" },
  });

  await new Promise<void>((resolve) => {
    let req;
    try {
      req = apnsSession().request({
        ":method": "POST",
        ":path": `/3/device/${deviceToken}`,
        authorization: `bearer ${jwt}`,
        "apns-topic": topic,
        "apns-push-type": "alert",
        "apns-priority": "10",
        // Same tag replaces the older alert instead of stacking
        ...(payload.tag ? { "apns-collapse-id": payload.tag.slice(0, 64) } : {}),
        "content-type": "application/json",
      });
    } catch (err) {
      console.error("APNs connect error:", err);
      session = null;
      resolve();
      return;
    }
    let status = 0;
    let reply = "";
    req.on("response", (headers) => {
      status = Number(headers[":status"]);
    });
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => (reply += chunk));
    req.on("end", () => {
      // 410: the app was deleted from that phone. Anything else is worth a log.
      if (status !== 200 && status !== 410) console.error("APNs send error:", status, reply);
      resolve();
    });
    req.on("error", (err) => {
      console.error("APNs send error:", err);
      session = null;
      resolve();
    });
    req.setTimeout(10000, () => {
      req.close();
      resolve();
    });
    req.end(body);
  });
}
