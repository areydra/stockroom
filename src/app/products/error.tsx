"use client";

import { useEffect, useRef } from "react";

export type ProductsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ProductsError({ reset }: ProductsErrorProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(function focusHeading() {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section
        role="alert"
        className="flex max-w-md flex-col items-center gap-4 text-center"
      >
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-h2 text-ink-950"
        >
          Something went wrong
        </h1>
        <p className="text-small text-ink-500">
          An unexpected error stopped this page from rendering.
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center justify-center rounded-12 bg-ink-950 px-6 text-small font-semibold text-white hover:bg-ink-800 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
