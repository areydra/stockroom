import Link from "next/link";

import "./globals.css";

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="bg-warm-100 font-sans text-ink-950 antialiased">
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-h1 text-ink-950">Page not found</h1>
          <p className="text-small text-ink-500">{"The page you requested doesn't exist."}</p>
          <Link
            href="/products"
            className="text-small font-semibold text-coral-600 underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Back to products
          </Link>
        </main>
      </body>
    </html>
  );
}
