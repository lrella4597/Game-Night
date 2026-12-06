"use client";

// The iPhone app (see capacitor.config.ts) runs this same site inside a
// native shell. These helpers use the native features when running there,
// and do nothing (or the web version) in a normal browser.

import { Capacitor } from "@capacitor/core";

/** Running inside the App Store app, not a browser. */
export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** The app's own link scheme, used to come back after signing in. Matches
 *  the bundle ID in capacitor.config.ts and the URL type in Info.plist. */
export const APP_SCHEME = "com.gamenightapp.traitors";

/** A short buzz for big moments (your role, a locked vote, a murder). */
export async function buzz(kind: "light" | "heavy" | "success" | "warning" = "light") {
  if (!isNativeApp()) return;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
    if (kind === "success") await Haptics.notification({ type: NotificationType.Success });
    else if (kind === "warning") await Haptics.notification({ type: NotificationType.Warning });
    else await Haptics.impact({ style: kind === "heavy" ? ImpactStyle.Heavy : ImpactStyle.Light });
  } catch {
    // No haptics on this phone
  }
}

/**
 * Sign in with Google or Apple inside the app. Google refuses to sign in
 * inside an app's web view, so the sign-in page opens in Safari's secure
 * sheet, and the app's link scheme brings the result back (see
 * NativeBridge, which finishes it on this site's /auth/callback).
 */
export async function openNativeSignIn(url: string) {
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({ url, presentationStyle: "popover" });
}

/**
 * Turn on notifications through Apple. Resolves with the phone's device
 * token, or null if the player said no.
 */
export async function registerNativePush(): Promise<string | null> {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let perm = await PushNotifications.checkPermissions();
  if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") {
    perm = await PushNotifications.requestPermissions();
  }
  if (perm.receive !== "granted") return null;

  return new Promise((resolve) => {
    let done = false;
    const finish = (token: string | null) => {
      if (done) return;
      done = true;
      resolve(token);
    };
    PushNotifications.addListener("registration", (t) => finish(t.value));
    PushNotifications.addListener("registrationError", () => finish(null));
    PushNotifications.register().catch(() => finish(null));
    setTimeout(() => finish(null), 15000);
  });
}

/** Has the player already allowed notifications in the app? */
export async function nativePushGranted(): Promise<boolean> {
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    return (await PushNotifications.checkPermissions()).receive === "granted";
  } catch {
    return false;
  }
}
