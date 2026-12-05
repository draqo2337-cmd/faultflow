"use client";

import Link from "next/link";

type ErrorBoundaryProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorBoundary({ reset }: ErrorBoundaryProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 sm:py-24" role="alert">
      <p className="text-sm font-semibold uppercase tracking-wide text-pro-700">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">This page could not be loaded</h1>
      <p className="mt-4 max-w-2xl leading-7 text-ink-soft">
        Your information has not been shown here. You can try loading this page again or return to FaultFlow.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-action px-5 font-semibold text-white hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center rounded-md border border-line bg-canvas px-5 font-semibold text-ink hover:bg-canvas-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          Go to homepage
        </Link>
      </div>
    </div>
  );
}
