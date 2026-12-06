"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button, Card, Eyebrow, Screen, Title } from "@/app/components/day-of-deception/ui";

export default function AccountPage() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteAccount() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't delete the account. Try again.");
      await signOut().catch(() => {});
      try {
        // Forget this phone's games too
        Object.keys(localStorage)
          .filter((k) => k.startsWith("day-of-deception") || k.startsWith("dod_"))
          .forEach((k) => localStorage.removeItem(k));
      } catch {}
      router.replace("/day-of-deception?deleted=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the account. Try again.");
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Eyebrow>Account</Eyebrow>
      <Title className="mt-2">Your account</Title>

      {loading ? null : !user ? (
        <p className="mt-6 text-[15px] text-white/55">You&apos;re not signed in.</p>
      ) : (
        <div className="mt-6 space-y-4">
          <Card>
            <p className="text-sm text-white/50">Signed in as</p>
            <p className="mt-1 text-[16px] font-medium text-white">{user.email ?? "Apple ID (email hidden)"}</p>
            <Button variant="secondary" className="mt-4" onClick={() => signOut().then(() => router.replace("/day-of-deception"))}>
              Sign out
            </Button>
          </Card>

          <Card>
            <p className="text-[16px] font-semibold text-white">Delete my account</p>
            <p className="mt-1 text-sm leading-relaxed text-white/55">
              Deletes your account and every game you hosted. In games you played, your name stays so the other
              players&apos; game still makes sense, but it&apos;s no longer linked to you. This can&apos;t be undone.
            </p>
            {!confirming ? (
              <Button variant="danger" className="mt-4" onClick={() => setConfirming(true)}>
                Delete my account
              </Button>
            ) : (
              <div className="mt-4 space-y-3">
                <label className="block text-sm text-white/60">
                  Type DELETE to confirm
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoCapitalize="characters"
                    className="mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-[#FFFFFF] px-3 text-[16px] text-white focus:border-rose-500 focus:outline-none"
                  />
                </label>
                <div className="flex gap-2">
                  <Button variant="danger" disabled={busy || typed.trim().toUpperCase() !== "DELETE"} onClick={deleteAccount}>
                    {busy ? "Deleting" : "Delete forever"}
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
          </Card>
        </div>
      )}

      <div className="mt-10 flex gap-5 text-sm text-white/45">
        <Link href="/privacy" className="hover:text-white">Privacy</Link>
        <Link href="/support" className="hover:text-white">Support</Link>
        <Link href="/day-of-deception" className="hover:text-white">My games</Link>
      </div>
    </Screen>
  );
}
