import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Icon } from "@/app/components/day-of-deception/ui";

export const metadata: Metadata = {
  title: "Day of Deception",
  description: "All-day social deduction event",
  // iPhone home screen app: full screen, own icon and name
  appleWebApp: {
    capable: true,
    title: "Day of Deception",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F8FA",
  viewportFit: "cover",
};

export default function TraitorsDayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dod min-h-screen w-full bg-[#F7F8FA] text-white antialiased`}>
      <nav className="fixed top-0 inset-x-0 z-40 border-b border-white/[0.06] bg-[#F7F8FA]/75 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <Link href="/day-of-deception" className="flex items-center gap-2.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F172A] text-[#FFFFFF]">
              <Icon name="mask" className="h-4 w-4" />
            </span>
            <span className="text-[17px] font-bold tracking-tight leading-none">Day of Deception</span>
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
