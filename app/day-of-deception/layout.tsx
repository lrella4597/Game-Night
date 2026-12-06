import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Figtree, Instrument_Serif } from "next/font/google";
import { Icon } from "@/app/components/day-of-deception/ui";

const displayFont = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
});

// Rounder and friendlier than the rest of the site's Inter
const bodyFont = Figtree({ subsets: ["latin"], variable: "--font-cozy" });

// Fine paper grain over everything, so flat dark areas feel like a surface
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.75  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export const metadata: Metadata = {
  title: "Traitors",
  description: "All-day social deduction event",
  // iPhone home screen app: full screen, own icon and name
  appleWebApp: {
    capable: true,
    title: "Traitors",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#17120D",
  viewportFit: "cover",
};

export default function TraitorsDayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dod ${displayFont.variable} ${bodyFont.variable} min-h-screen w-full bg-[#17120D] text-white antialiased`}>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[35] opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <nav className="fixed top-0 inset-x-0 z-40 border-b border-white/[0.06] bg-[#17120D]/75 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <Link href="/day-of-deception" className="flex items-center gap-2.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8C67A]/12 text-[#E8C67A] ring-1 ring-[#E8C67A]/25">
              <Icon name="mask" className="h-4 w-4" />
            </span>
            <span className="font-[family-name:var(--font-display)] text-[19px] leading-none">Traitors</span>
          </Link>
          <Link
            href="/day-of-deception"
            className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-white/60 transition-colors hover:text-white hover:border-white/20"
          >
            My games
          </Link>
        </div>
      </nav>
      <div className="pt-[calc(3.5rem+env(safe-area-inset-top))]">{children}</div>
    </div>
  );
}
