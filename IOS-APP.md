# Getting the iPhone app into the App Store

The app is a native shell around the live site (`capacitor.config.ts`). Anything
deployed to Netlify shows up in the app immediately; you only upload a new
build when the native parts change.

What the app adds over the website, which is what gets it past Apple's
"not just a website" rule (guideline 4.2):

- Notifications sent through Apple. No "Add to Home Screen" step.
- Sign in with Google or Apple in Safari's secure sheet.
- Haptic buzzes when you see your role, lock a vote or check in.
- An offline screen when there's no signal.

Apple also requires these, which are now in the site:

- Sign in with Apple, because the app offers Google (guideline 4.8).
- Account deletion inside the app: My games → Account (5.1.1(v)).
- A privacy policy and a support page: `/privacy` and `/support`.

---

## 1. Decide the name (before anything else)

"Traitors" is the TV show's trademark, so it can't be the App Store name, and
Apple may also reject it inside the app (guideline 5.2). Pick a name, then
change it in:

- `capacitor.config.ts`: `appName`
- `ios/App/App/Info.plist`: `CFBundleDisplayName`
- `lib/support.ts`: `APP_NAME`
- The in-game header (`app/day-of-deception/layout.tsx`), if the game itself is renamed

The bundle ID `com.gamenightapp.traitors` works fine as is, since nobody sees
it. If you change it, change it everywhere it appears: `capacitor.config.ts`,
`ios/App/App.xcodeproj/project.pbxproj`, `ios/App/App/Info.plist`, `lib/native.ts`.

## 2. Join the Apple Developer Program ($99 a year)

<https://developer.apple.com/programs/enroll/>

- **As yourself:** fastest, usually approved within a day or two. Your own name shows as the seller.
- **As a company:** shows the company name, but needs a D-U-N-S number first, which can take a week or more.

## 3. Set up Apple's side (developer.apple.com → Certificates, IDs & Profiles)

1. **Identifiers → +** → App IDs → App. Bundle ID: `com.gamenightapp.traitors`.
   Turn on **Push Notifications** and **Sign in with Apple**.
2. **Keys → +** → turn on **Apple Push Notifications service (APNs)** and
   **Sign in with Apple**. Download the `.p8` file (you only get one chance)
   and note the **Key ID**. Your **Team ID** is at the top right of the page.
3. **Identifiers → +** → Services IDs, e.g. `com.gamenightapp.traitors.signin`.
   Turn on Sign in with Apple, then Configure:
   - Domain: your Supabase project's domain (`xxxx.supabase.co`)
   - Return URL: `https://xxxx.supabase.co/auth/v1/callback`

## 4. Set up Supabase (dashboard → Authentication)

1. **Sign In / Providers → Apple:** turn it on. Client ID is the Services ID
   from step 3.3. For the secret, follow the steps Supabase shows there; it
   uses the Team ID, Key ID and the `.p8` file.
2. **URL Configuration → Redirect URLs:** add `com.gamenightapp.traitors://**`
   (this is how sign-in comes back to the app).

## 5. Set up Netlify (Site configuration → Environment variables)

| Variable | Value |
| --- | --- |
| `APNS_KEY_ID` | Key ID from step 3.2 |
| `APNS_TEAM_ID` | Team ID |
| `APNS_PRIVATE_KEY` | Whole contents of the `.p8` file, including the BEGIN/END lines |
| `APNS_BUNDLE_ID` | `com.gamenightapp.traitors` |
| `NEXT_PUBLIC_APPLE_SIGN_IN` | `true` (shows the Apple button; only after step 4 works) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | The email people should contact |
| `SUPABASE_SERVICE_ROLE_KEY` | Should already be set. Account deletion needs it. |

Redeploy after adding them.

## 6. Build and upload (on the Mac)

You need Xcode from the Mac App Store, and Node 24 or newer.

```sh
git pull
npm install
npx cap sync ios
open ios/App/App.xcodeproj
```

In Xcode:

1. Click **App** in the left sidebar → **Signing & Capabilities** → choose your Team.
2. Plug in your iPhone and press ▶ to try it on your own phone first.
3. **Product → Archive**, then **Distribute App → App Store Connect → Upload**.

No Mac handy? Codemagic (codemagic.io) can build and upload from this repo in the cloud.

## 7. TestFlight before the App Store

In App Store Connect (appstoreconnect.apple.com), create the app, then add
friends as testers under TestFlight. Play one real game on it before submitting.

## 8. Submit for review

App Store Connect needs:

- **Screenshots** for the largest iPhone size. Take them on a real game.
- **Description, keywords, support URL** (`https://gamenightapp.netlify.app/support`)
  and **privacy policy URL** (`https://gamenightapp.netlify.app/privacy`).
- **App Privacy answers:** contact info (email, name), user content (game
  answers), identifiers (user ID). Used for app functionality only. Not used
  for tracking.
- **Age rating:** answer the questionnaire honestly. The game is about
  pretend murders.
- **Review notes. This is the part that gets apps rejected.** The reviewer is
  one person and can't gather a group. Give them a demo account (email and
  password) and a game already set up with a few players, plus a short
  explanation of how to see a round.

Review usually takes a day or two. If it's rejected, Apple says which
guideline. Send me the message.
