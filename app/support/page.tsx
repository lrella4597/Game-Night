import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/app/components/LegalPage";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/support";

export const metadata: Metadata = { title: `Support · ${APP_NAME}` };

export default function SupportPage() {
  return (
    <LegalPage title="Support">
      <p>
        Stuck, found a bug, or have an idea?{" "}
        {SUPPORT_EMAIL ? (
          <>
            Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and we&apos;ll get back to you.
          </>
        ) : (
          "Contact the host who invited you."
        )}
      </p>

      <h2>Common questions</h2>
      <p>
        <strong>I got kicked back to the join screen.</strong> Sign in again with the same account. Your spot in the
        game is saved to your account, and you&apos;ll go straight back in.
      </p>
      <p>
        <strong>I&apos;m not getting alerts.</strong> Open the game and tap Allow when it asks. If you said no before,
        turn notifications on for {APP_NAME} in your phone&apos;s Settings.
      </p>
      <p>
        <strong>How do I play?</strong> Tap the ? button at the top of any game screen.
      </p>
      <p>
        <strong>How do I delete my account?</strong> My games, then Account, then Delete my account. See also the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
