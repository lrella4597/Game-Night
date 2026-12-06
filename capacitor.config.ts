import type { CapacitorConfig } from "@capacitor/cli";

// The iPhone app. It's a native shell around the live site, so every change
// deployed to Netlify reaches the app at once, with no App Store update.
// The native parts (notifications through Apple, haptics, sign-in in a
// secure browser sheet) are in lib/native.ts.
//
// Before the first upload, set appId to the bundle ID registered in the
// Apple Developer account, and appName to the name on the home screen.
const config: CapacitorConfig = {
  appId: "com.gamenightapp.traitors",
  appName: "Game Night",
  // Shown only when the site can't be reached (no signal)
  webDir: "native/www",
  server: {
    url: "https://gamenightapp.netlify.app/day-of-deception",
    errorPath: "index.html",
  },
  ios: {
    contentInset: "never",
    scheme: "Game Night",
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
