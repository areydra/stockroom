import type { ReactNode } from "react";

import { Inter } from "next/font/google";

import { StoreProvider } from "@/store/StoreProvider";

import type { Metadata } from "next";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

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
