# Handoff: get the Day of Deception iPhone app into TestFlight and the App Store

> **Doing internal TestFlight only? Use `TESTFLIGHT-HANDOFF.md` instead.**
> This doc is for the full App Store submission, which comes later.

You're helping Luke publish an iPhone app. All the code is done and in the
GitHub repo `lrella4597/Game-Night`. Your job is the account and dashboard
work: Apple, Supabase, Netlify, Codemagic and App Store Connect.

## Rules for you

- Steps marked **👤 LUKE** need Luke in person: his Apple ID with two-factor
  codes, payment, identity checks, legal agreements, or his phone. Tell him
  exactly what to do and wait for him.
- **Never ask Luke to paste a secret into this chat.** That means the `.p8`
  key file, Supabase keys and API keys. Have him download files himself and
  paste them straight into the dashboard field they belong in.
- Don't change any code. If something in the code looks wrong, or a step
  fails in a way this doc doesn't cover, stop and tell Luke to ask Claude.
- Keep a checklist. After each step, tell Luke what's done and what's next.

## Facts you'll need

| Thing | Value |
| --- | --- |
| Live site | `https://gamenightapp.netlify.app` |
| Bundle ID | `com.gamenightapp.traitors` |
| App link scheme (for sign-in) | `com.gamenightapp.traitors` |
| Support URL | `https://gamenightapp.netlify.app/support` |
| Privacy policy URL | `https://gamenightapp.netlify.app/privacy` |
| Sign in with Apple Services ID (you create it) | `com.gamenightapp.traitors.signin` |

The bundle ID can't be changed once it's registered with Apple. Don't
invent a different one.

---

## Step 0. Before you start 👤 LUKE

Already done:

- **App name: Day of Deception.** The roles in the game are **Imposters**
  and **Innocents**. Never use "Traitors" or "Faithful" anywhere in the
  listing: that's the TV show *The Traitors*, and Apple can reject it.
- **The code is live** on the website: the app's sign-in, account,
  privacy and support pages.
- **Support email: hello@rellasolutions.com.** Already on the support and
  privacy pages. Use it wherever App Store Connect asks for a support or
  contact email.

Nothing else is needed before step 1.

## Step 1. Apple Developer Program

<https://developer.apple.com/programs/enroll/>, $99 a year.

- **👤 LUKE:** signs in with his Apple ID, pays, accepts the agreement, and
  does any identity check Apple asks for. Enrolling as himself is fastest
  (usually 1–2 days). Enrolling as a company needs a D-U-N-S number first,
  which can take a week or more. Let Luke decide which.
- Wait for the "Welcome to the Apple Developer Program" email before step 2.

## Step 2. Apple identifiers and keys

At <https://developer.apple.com/account/resources>:

1. **Identifiers → +** → App IDs → App.
   - Description: Day of Deception. Bundle ID: Explicit, `com.gamenightapp.traitors`.
   - Capabilities: tick **Push Notifications** and **Sign in with Apple**. Save.
2. **Identifiers → +** → Services IDs.
   - Description: "Day of Deception sign in". Identifier: `com.gamenightapp.traitors.signin`.
   - After saving, open it, tick **Sign in with Apple**, click **Configure**:
     - Primary App ID: the one from 2.1.
     - Domains: the Supabase project domain, e.g. `abcd1234.supabase.co`
       (find it in step 3: Supabase → Project Settings → API → Project URL).
     - Return URL: `https://abcd1234.supabase.co/auth/v1/callback` (same domain).
3. **Keys → +**.
   - Name: "Day of Deception push and sign in". Tick **Apple Push Notifications
     service (APNs)** and **Sign in with Apple** (configure it with the App ID
     from 2.1).
   - **👤 LUKE:** clicks Download. The `.p8` file can only be downloaded
     once, so he must keep it somewhere safe.
   - Write down the **Key ID** (10 characters, on the key's page) and the
     **Team ID** (top right of the developer site, 10 characters). These two
     are not secret.

## Step 3. Supabase (sign in with Apple)

At <https://supabase.com/dashboard>, in the Game Night project:

1. **Authentication → Sign In / Providers → Apple**: turn it on.
   - Client IDs: `com.gamenightapp.traitors.signin`
   - Secret key: Supabase's page explains how to make it from the Team ID, Key
     ID and the `.p8` file. **👤 LUKE** handles the `.p8` file himself.
   - Apple makes this secret expire after at most 6 months. Tell Luke to put a
     reminder in his calendar to renew it, or Sign in with Apple stops working.
2. **Authentication → URL Configuration → Redirect URLs**: add
   `com.gamenightapp.traitors://**` and save. Don't remove existing entries.

## Step 4. Netlify environment variables

At <https://app.netlify.com>, open the site → **Site configuration →
Environment variables**. Add these:

| Key | Value |
| --- | --- |
| `APNS_KEY_ID` | Key ID from step 2.3 |
| `APNS_TEAM_ID` | Team ID |
| `APNS_PRIVATE_KEY` | **👤 LUKE** pastes the whole `.p8` file, including the BEGIN and END lines. Mark it secret. |
| `APNS_BUNDLE_ID` | `com.gamenightapp.traitors` |
| `NEXT_PUBLIC_APPLE_SIGN_IN` | `true` |

Also check that `SUPABASE_SERVICE_ROLE_KEY` already exists (don't show its
value). If it's missing, stop and tell Luke: "Delete my account" won't work
without it.

Then go to **Deploys → Trigger deploy → Deploy site**, and wait for it to
finish.

**Check:** open `https://gamenightapp.netlify.app/day-of-deception/play` in
a private browser window. A black "Continue with Apple" button should show.
Tap it, sign in with an Apple ID, and confirm you land back on the game's
join page signed in. If it fails, re-check step 2.2 and step 3.

## Step 5. App Store Connect: create the app

At <https://appstoreconnect.apple.com> → **Apps → + → New App**:

- Platform: iOS. Name: Day of Deception. Language: English (U.S.).
- Bundle ID: `com.gamenightapp.traitors`. SKU: `dayofdeception-ios-1`.
- User access: Full Access.

**👤 LUKE:** if App Store Connect asks to accept agreements (Business →
Agreements), he accepts them. The Free Apps agreement is enough; the app is
free.

## Step 6. App Store Connect API key (for the cloud build)

**Users and Access → Integrations → App Store Connect API → +**:

- Name: "Codemagic", Access: App Manager.
- **👤 LUKE:** downloads the `.p8` API key (one-time download again). Note
  the **Issuer ID** and **Key ID**.

## Step 7. Build and send to TestFlight

Pick ONE of these.

### Option A: Codemagic in the cloud (no Mac needed)

The repo already has a `codemagic.yaml`.

1. Sign up at <https://codemagic.io> with Luke's GitHub, and add the
   `lrella4597/Game-Night` repo.
2. **Teams → Integrations → Developer Portal → Connect**: name it exactly
   `App Store Connect`. Use the Issuer ID and Key ID from step 6, and
   **👤 LUKE** uploads the API `.p8` file.
3. **App settings → Environment variables**: create a group named exactly
   `ios_signing` with a variable `CERTIFICATE_PRIVATE_KEY` (mark it secure).
   Follow Codemagic's doc "Automatic code signing" to make it. It's an RSA
   private key Codemagic uses to make the signing certificate. **👤 LUKE**
   makes and pastes it; don't put it in chat.
4. Start a build of the workflow **"iPhone app → TestFlight"** on branch `main`.
5. If the build fails, download the full build log and tell Luke to send it
   to Claude. Don't try to fix the code yourself.

### Option B: Xcode on Luke's Mac 👤 LUKE

Steps are in `IOS-APP.md`, section 6: a few commands, then Product →
Archive → Distribute App → Upload.

## Step 8. TestFlight

When the build appears in App Store Connect → TestFlight (10–30 minutes
after upload):

1. Answer the export compliance question if asked. The answer is "None of
   the algorithms mentioned" (the app only uses standard HTTPS).
2. **Internal Testing → +**: create a group "Friends" and add testers by
   their Apple ID email. Internal testers must be added under Users and
   Access first. For more than a few friends, use **External Testing**
   instead. That needs a short beta review (about a day) and a "What to test"
   note: "Join a game with a code, turn on notifications, play a round."
3. **👤 LUKE:** installs TestFlight from the App Store, installs the app,
   and plays one real game with friends.
4. Ask Luke these and write down the answers:
   - Did notifications arrive with the phone locked?
   - Did Google and Apple sign-in come back to the app?
   - Did anything look wrong?
   Problems go to Claude.

## Step 9. The App Store listing

In the app's page in App Store Connect:

- **Screenshots:** 6.9-inch iPhone size. **👤 LUKE** takes them during a real
  game on a big iPhone (or ask Claude to make them). At least 3: join screen,
  role reveal, voting.
- **Subtitle (30 characters max):** "Find the imposters among friends".
- **Promotional text / Description / Keywords:** write them and show Luke
  before saving. Use "Imposters" and "Innocents" for the roles, and
  "social deduction party game" to describe it. Never use "Traitors",
  "Faithful" or "Among Us". Keyword ideas: party game, social deduction,
  imposter, murder mystery, friends, group game, bluff.
- **Support URL** and **Privacy Policy URL:** from the facts table.
- **Category:** Games → Board (or Games → Family). Ask Luke.
- **Age rating questionnaire:** answer honestly. The game involves pretend
  "murders" between friends, with no graphic violence. "Infrequent/Mild
  Cartoon or Fantasy Violence" is probably the closest. Ask Luke if unsure.
- **App Privacy** (data collection):
  - Contact Info → Name, Email Address: linked to the user, App Functionality,
    not used for tracking.
  - User Content → Other User Content (game answers): linked, App
    Functionality.
  - Identifiers → User ID: linked, App Functionality.
  - Tracking: **No**.
- **Price:** Free.

## Step 10. Review notes (the most important part)

The Apple reviewer is one person and can't gather a group to play. Without
help they'll reject the app as not working.

1. **👤 LUKE** (or you, with his OK) makes a demo account on the site with
   email and password ("Use email instead" on the join page).
2. With that account, host a game and add 3–4 players using other browsers or
   phones, so the reviewer can see a game in progress. If this is too fiddly,
   stop and tell Luke to ask Claude for a demo or practice mode.
3. In **App Review Information**: enter the demo email and password, Luke's
   contact details (**👤 LUKE** provides them), and a note like:
   > A party game played in person with friends. Sign in with the demo account
   > above, tap My games, and open the game that's already running to see the
   > player screens. Account deletion is under My games → Account.

## Step 11. Submit 👤 LUKE confirms

Show Luke the whole listing first. When he says go: **Add for Review →
Submit**. Review usually takes 1–2 days.

If Apple rejects it, copy the full rejection message (it names a guideline
number) and tell Luke to send it to Claude.

---

## Done when

- [ ] App is live on the App Store, or approved and waiting for Luke to release it
- [ ] Luke has a reminder to renew the Sign in with Apple secret before 6 months
- [ ] Luke has both `.p8` files stored safely (they can't be downloaded again)
