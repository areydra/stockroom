import type { ReactNode } from "react";

import { inter } from "@/lib/fonts";
import { StoreProvider } from "@/store/StoreProvider";

import type { Metadata } from "next";

import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Stockroom", template: "%s — Stockroom" },
  description: "Stockroom product inventory directory.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={inter.variable}
    >
      <body className="bg-warm-100 font-sans text-ink-950 antialiased">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
