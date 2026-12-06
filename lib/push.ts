import webpush from "web-push";
import { isApnsEndpoint, sendApns } from "@/lib/apns";
import type { SupabaseClient } from "@supabase/supabase-js";

let vapidInitialized = false;
function ensureVapid() {
  if (vapidInitialized) return;
  webpush.setVapidDetails(
    "mailto:admin@gamenightapp.netlify.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  vapidInitialized = true;
}

export interface PushSubscriptionRecord {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushPayload {
  title: string;
  body: string;
  tag?: string;
}

export async function sendPush(
  subscription: PushSubscriptionRecord,
  payload: PushPayload
): Promise<void> {
  // The iPhone app: through Apple
  if (isApnsEndpoint(subscription.endpoint)) {
    await sendApns(subscription.endpoint, payload);
    return;
  }
  try {
    ensureVapid();
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload)
    );
  } catch (err: unknown) {
    // 410 Gone means the subscription is no longer valid — ignore silently
    const e = err as { statusCode?: number; body?: string; message?: string };
    if (e?.statusCode !== 410) {
      console.error("Push send error:", e?.statusCode, e?.body || e?.message || err);
    }
  }
}

/** Send to all players in a session */
export async function sendPushToSession(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  sessionId: string,
  payload: PushPayload
): Promise<void> {
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("session_id", sessionId);

  if (!subs || subs.length === 0) return;
  await Promise.allSettled(subs.map((s: PushSubscriptionRecord) => sendPush(s, payload)));
}

/** Send to a single player */
export async function sendPushToPlayer(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  sessionId: string,
  playerId: string,
  payload: PushPayload
): Promise<void> {
  const { data: sub } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("session_id", sessionId)
    .eq("player_id", playerId)
    .maybeSingle();

  if (!sub) return;
  await sendPush(sub as PushSubscriptionRecord, payload);
}
