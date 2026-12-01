import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { Flash } from "@/components/flash";
import { getDb } from "@/db/client";
import { listStock } from "@/server/inventory";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Veltrium",
  description: "Personal electronics inventory, projects, and battery testing.",
};

const themeScript = `(function(){try{var t=localStorage.getItem("veltrium-theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");var s=Number(localStorage.getItem("veltrium-ui-scale"));if(s>=80&&s<=150)document.documentElement.style.fontSize=s+"%";}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const path = headers().get("x-veltrium-path") ?? "";
  let lowStock = 0;
  if (path !== "/login") {
    try {
      const stock = await listStock(await getDb());
      lowStock = stock.filter((lot) => lot.stockLevel !== "ok").length;
    } catch {
      lowStock = 0;
    }
  }
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <AppShell lowStock={lowStock}>{children}</AppShell>
        <Suspense fallback={null}>
          <Flash />
        </Suspense>
      </body>
    </html>
  );
}
