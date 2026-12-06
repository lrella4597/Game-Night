import Link from "next/link";

/** Plain page for the privacy policy and support info. */
export default function LegalPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 text-[15px] leading-relaxed text-slate-700 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_a]:text-violet-700 [&_a]:underline">
      <Link href="/day-of-deception" className="text-sm text-slate-500 no-underline hover:text-slate-900">
        ← Back to the game
      </Link>
      <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
      {updated && <p className="mt-1 text-sm text-slate-500">Last updated {updated}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
