import type { Metadata } from "next";
import LegalPage from "@/app/components/LegalPage";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/support";

export const metadata: Metadata = { title: `Privacy policy · ${APP_NAME}` };

// Written to match what the app actually stores. Keep it in step with the
// code (and with the App Store privacy answers) when that changes.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 2026">
      <p>
        {APP_NAME} is a party game you play with friends in person. This page says what we keep, why, and how to
        delete it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address and name, from Google or Apple if you sign in with them, or
          the email you enter. With Sign in with Apple you can hide your real email.
        </li>
        <li>
          <strong>Your games:</strong> the name you play under, your secret role, missions, votes, clues and what
          happened in each game, so the game can run and show a recap at the end.
        </li>
        <li>
          <strong>Optional &ldquo;about you&rdquo; answers</strong> you give the host to make missions more personal.
        </li>
        <li>
          <strong>Notifications:</strong> if you turn them on, a token from your phone or browser so we can send game
          alerts.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Only to run the game: to sign you in, keep your spot, deal roles, send missions and alerts, and show results.
        When the host uses &ldquo;Customize today&rdquo;, what they type is sent to an AI service (Anthropic) to write
        missions and events for the group. We don&apos;t sell your data, show ads, or track you across other apps or
        websites.
      </p>

      <h2>Who we share it with</h2>
      <p>
        Only the services that run the game: Supabase (database and sign-in), Netlify (hosting), Apple and Google
        (sign-in and notifications), and Anthropic (Customize today). Other players in your game see your name and
        what the game shows everyone.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Your account and games are kept until you delete them. A host can delete a game at any time from My games.
      </p>

      <h2>Deleting your data</h2>
      <p>
        In the app, go to My games, then Account, then Delete my account. That deletes your account and every game you
        hosted. You can also turn notifications off at any time in your phone&apos;s settings.
        {SUPPORT_EMAIL && (
          <>
            {" "}
            Or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and we&apos;ll do it for you.
          </>
        )}
      </p>

      <h2>Children</h2>
      <p>The game is not meant for children under 13, and we don&apos;t knowingly collect their data.</p>

      <h2>Contact</h2>
      <p>
        Questions about your data:{" "}
        {SUPPORT_EMAIL ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : "see the Support page"}.
      </p>
    </LegalPage>
  );
}
