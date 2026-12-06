"use client";

import { useEffect } from "react";
import { APP_SCHEME, isNativeApp } from "@/lib/native";

/**
 * Glue for the iPhone app, mounted once for the whole site. Does nothing in
 * a browser.
 *
 * After signing in with Google or Apple in Safari's sheet, Supabase sends
 * the player to com.gamenightapp.traitors://auth?code=...&next=... . iOS
 * hands that link to the app; this closes the sheet and finishes the sign-in
 * on the site's own /auth/callback, inside the app, so the session cookie
 * lands where the game runs.
 */
export default function NativeBridge() {
  useEffect(() => {
    if (!isNativeApp()) return;
    let remove: (() => void) | undefined;
    (async () => {
      const [{ App }, { Browser }] = await Promise.all([import("@capacitor/app"), import("@capacitor/browser")]);
      const handle = await App.addListener("appUrlOpen", async ({ url }) => {
        if (!url.startsWith(`${APP_SCHEME}://`)) return;
        const link = new URL(url.replace(`${APP_SCHEME}://`, "https://app.invalid/"));
        await Browser.close().catch(() => {});
        if (link.pathname.startsWith("/auth")) {
          window.location.href = `/auth/callback${link.search}`;
        }
      });
      remove = () => handle.remove();
    })();
    return () => remove?.();
  }, []);
  return null;
}
