"use client";

import Link from "next/link";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <head>
        <title>Unexpected error | FaultFlow</title>
        <meta name="robots" content="noindex" />
      </head>
      <body style={{ margin: 0, background: "#0b1220", color: "#e6edf7", fontFamily: "system-ui, sans-serif" }}>
        <main role="alert" style={{ maxWidth: 720, margin: "12vh auto", padding: "24px" }}>
          <p style={{ color: "#fca5a5", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Unexpected error
          </p>
          <h1 style={{ marginTop: 8, fontSize: 36, lineHeight: 1.15 }}>FaultFlow could not start</h1>
          <p style={{ color: "#cbd5e1", lineHeight: 1.7 }}>
            The page encountered a problem. Try again, or return to the homepage. No internal error details are shown here.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
            <button
              type="button"
              onClick={reset}
              style={{ minHeight: 48, padding: "0 20px", border: 0, borderRadius: 8, background: "#2563eb", color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}
            >
              Try again
            </button>
            <Link
              href="/"
              style={{ minHeight: 48, display: "inline-flex", alignItems: "center", padding: "0 20px", border: "1px solid #475569", borderRadius: 8, color: "#e6edf7", fontWeight: 700, textDecoration: "none" }}
            >
              Go to homepage
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
