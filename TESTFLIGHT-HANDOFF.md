# Handoff: get Day of Deception onto Luke's iPhone through TestFlight

You're helping Luke put his iPhone app on TestFlight for **internal testing
only**. That means no App Store listing, no screenshots, and no Apple review.
All the code is done and live. Your job is the account and dashboard work.

When this is done, Luke and a few friends can install the app from the
TestFlight app. Submitting to the App Store comes later and is covered in
`APP-STORE-HANDOFF.md`. **Don't do any of that now.**

## Rules for you

- Steps marked **👤 LUKE** need Luke in person: his Apple ID and two-factor
  codes, payment, identity checks, legal agreements, file downloads, or his
  phone. Tell him exactly what to click and wait for him.
- **Never ask Luke to paste a secret into this chat.** That includes `.p8`
  key files, API keys and private keys. He pastes them straight into the
  dashboard field they belong in.
- Don't change any code. If something fails in a way this doc doesn't cover,
  stop and tell Luke to send the error to Claude.
- Keep a checklist. After each step, tell Luke what's done and what's next.

## Facts you'll need

| Thing | Value |
| --- | --- |
| App name | Day of Deception |
| Live site | `https://gamenightapp.netlify.app` |
| Bundle ID | `com.gamenightapp.traitors` (nobody sees it; don't change it) |
| App link scheme (for sign-in) | `com.gamenightapp.traitors` |
| SKU | `dayofdeception-ios-1` |
| GitHub repo | `lrella4597/Game-Night`, branch `main` |

---

## Step 1. Join the Apple Developer Program 👤 LUKE

<https://developer.apple.com/programs/enroll/>, $99 a year.

- Luke signs in with his Apple ID, pays, and accepts the agreement.
- **Enroll as an individual** unless Luke says otherwise. It's the fastest
  (often hours, up to 2 days). A company needs a D-U-N-S number first and
  takes a week or more.
- Wait for the "Welcome to the Apple Developer Program" email. Nothing below
  works until it arrives.

## Step 2. Register the app ID

<https://developer.apple.com/account/resources/identifiers/list> → **+** →
App IDs → App → Continue.

- Description: `Day of Deception`
- Bundle ID: **Explicit**, `com.gamenightapp.traitors`
- Capabilities: tick **Push Notifications**. Nothing else is needed.
- Continue → Register.

## Step 3. Make the notifications key

<https://developer.apple.com/account/resources/authkeys/list> → **+**.

- Key name: `Day of Deception notifications`
- Tick **Apple Push Notifications service (APNs)**. Continue → Register.
- **👤 LUKE:** clicks **Download**. The `.p8` file can only be downloaded
  once, so he keeps it somewhere safe (e.g. a password manager).
- Write down the **Key ID** (10 characters, shown on the key page) and the
  **Team ID** (top right of the developer site, under Luke's name). Neither
  is secret.

## Step 4. Netlify: turn on Apple notifications

<https://app.netlify.com> → the Game Night site → **Site configuration →
Environment variables → Add a variable**. Add these four:

| Key | Value |
| --- | --- |
| `APNS_KEY_ID` | Key ID from step 3 |
| `APNS_TEAM_ID` | Team ID from step 3 |
| `APNS_BUNDLE_ID` | `com.gamenightapp.traitors` |
| `APNS_PRIVATE_KEY` | **👤 LUKE** opens the `.p8` file in a text editor and pastes all of it, including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines. Mark it **secret**. |

**Do not add `APNS_SANDBOX`.** TestFlight uses Apple's live notification
servers, and leaving it out is what makes that work.

Then **Deploys → Trigger deploy → Deploy site** and wait until it says
Published.

## Step 5. Supabase: let sign-in come back to the app

Google and email sign-in open in a browser sheet, then jump back into the
app. Supabase has to allow that.

<https://supabase.com/dashboard> → the Game Night project →
**Authentication → URL Configuration → Redirect URLs → Add URL**:

`com.gamenightapp.traitors://**`

Save. **Don't remove or change any existing entries.**

(Skip Sign in with Apple for now. It's only needed for the App Store.)

## Step 6. Create the app in App Store Connect

<https://appstoreconnect.apple.com>

1. **👤 LUKE:** if a banner asks to review or accept agreements, he accepts
   them (**Business → Agreements**). The free apps agreement is enough.
2. **Apps → + → New App**:
   - Platforms: iOS
   - Name: `Day of Deception`. If Apple says the name is taken, stop and
     ask Luke. Don't invent another one.
   - Primary language: English (U.S.)
   - Bundle ID: `com.gamenightapp.traitors` (pick it from the list)
   - SKU: `dayofdeception-ios-1`
   - User access: Full Access
   - Create.

That's all that's needed on this page. Leave the listing blank.

## Step 7. Build the app and upload it

Pick **one** option. **A** needs no Mac. **B** is for when Luke is at his Mac.

### Option A: Codemagic (cloud build, no Mac)

1. **Make an App Store Connect API key** so Codemagic can upload:
   App Store Connect → **Users and Access → Integrations → App Store Connect
   API** → (request access if asked) → **+**.
   - Name: `Codemagic`. Access: **App Manager**.
   - **👤 LUKE:** clicks **Download API Key** (`.p8`, one-time download again).
     Note the **Issuer ID** (top of the page) and the key's **Key ID**.
2. Sign up at <https://codemagic.io> with Luke's GitHub. **Add application**
   → GitHub → `lrella4597/Game-Night` → it detects `codemagic.yaml`.
3. **Teams → (Luke's team) → Integrations → Developer Portal → Connect**.
   - Name it exactly **`App Store Connect`**. The build config looks for
     that name.
   - Enter the Issuer ID and Key ID. **👤 LUKE** uploads the API `.p8` file.
4. **Signing key.** In the app's **Environment variables** tab, create a
   variable group named exactly **`ios_signing`** with one variable,
   `CERTIFICATE_PRIVATE_KEY`, marked **Secure**.
   - **👤 LUKE** makes the key. On a Mac or Linux terminal:
     `ssh-keygen -t rsa -b 2048 -m PEM -f ~/Desktop/ios_signing_key -q -N ""`
     Then he opens `ios_signing_key` (not the `.pub` one) and pastes its
     whole contents into the variable.
   - If Luke has no terminal handy, follow Codemagic's doc "Automatic code
     signing (iOS)". It explains the same thing.
5. **Start new build** → branch `main` → workflow **"iPhone app → TestFlight"**.
   It takes about 15–25 minutes.
6. **If the build fails:** download the full log (the ⋯ menu on the build)
   and tell Luke to send it to Claude. Don't change code or the YAML
   yourself. The config has never been run, so a first-time fix is normal.

### Option B: Xcode on Luke's Mac 👤 LUKE

Needs Xcode from the Mac App Store and Node 24 or newer.

```sh
git clone https://github.com/lrella4597/Game-Night.git   # or git pull
cd Game-Night
npm install
npx cap sync ios
open ios/App/App.xcodeproj
```

In Xcode: click **App** in the sidebar → **Signing & Capabilities** →
Team: Luke's team. Then **Product → Archive** → when it finishes,
**Distribute App → App Store Connect → Upload**, and accept the defaults.

## Step 8. Turn on internal testing

The build shows up in App Store Connect → the app → **TestFlight** about
10–30 minutes after upload. It says "Processing" first. Wait for it to
finish.

- If it asks about **export compliance**: the app already declares it uses
  no special encryption, so this normally doesn't appear. If it does,
  answer "None of the algorithms mentioned above".
- **Internal Testing → +** (next to the heading) → name the group
  `Friends` → tick **Enable automatic distribution** → Create.
- **Add Luke:** in the group, **Testers → +** → tick Luke → Add.

**To add friends** (up to 100):

1. **Users and Access → +**. Enter the friend's name and the email they use
   for their Apple ID. Role: **Customer Support**. Under Apps, limit
   access to Day of Deception only. Invite.
2. The friend accepts the email invite (they create no new Apple ID; they
   just accept).
3. Back in **TestFlight → Friends group → Testers → +**, add them.

Ask Luke for each friend's name and Apple ID email. Don't guess.

## Step 9. Install it 👤 LUKE

1. Install **TestFlight** from the App Store on the iPhone.
2. Open the TestFlight invite email on the phone → **View in TestFlight** →
   **Install**.
3. Open Day of Deception. When it asks to send notifications, tap **Allow**.

## Step 10. Quick test

Have Luke (with at least one friend) check these, and write down the
answers:

- [ ] The app opens to the Day of Deception home screen
- [ ] Google sign-in opens a sheet, then comes **back to the app** signed in
- [ ] Join or host a game with a code
- [ ] With the phone **locked**, a game notification arrives
- [ ] The phone buzzes on the role reveal
- [ ] Turning on airplane mode shows the "Can't reach the game" screen, and
      Try again works after turning it off
- [ ] Anything that looks wrong or confusing

Send the answers and any problems to Claude.

---

## Done when

- [ ] Luke has Day of Deception installed from TestFlight and has played a game on it
- [ ] Friends who want it are added as internal testers
- [ ] Luke has both `.p8` files stored safely (they can't be downloaded again)
- [ ] The test answers from step 10 have gone to Claude

Each TestFlight build expires after 90 days. A new build from step 7
restarts that clock.
