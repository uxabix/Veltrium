import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Parts lab",
  description: "Personal electronics inventory, projects, and battery testing.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <div className="border-b border-line bg-ink text-white">
          <div className="mx-auto flex max-w-6xl items-baseline justify-between px-4 py-3">
            <p className="text-sm font-semibold tracking-wide">Parts lab</p>
            <p className="text-xs text-slate-300">Electronics inventory and testing</p>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col md:min-h-[calc(100vh-49px)] md:flex-row">
          <Nav />
          <main className="min-w-0 flex-1 px-4 py-5">{children}</main>
        </div>
      </body>
    </html>
  );
}
