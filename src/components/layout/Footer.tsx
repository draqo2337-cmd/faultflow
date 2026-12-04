/**
 * Shared footer with the standing safety & estimate disclaimers required by
 * the blueprint (§15: physical-safety liability messaging on every page).
 * Phase 6 appends legal/privacy links here when those pages exist.
 *
 * `"use cache"` lets the prerendered year stay static (Cache Components
 * forbids reading `new Date()` inline) while still refreshing periodically.
 */
export async function Footer() {
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-canvas-muted">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <p className="max-w-3xl text-sm leading-6 text-ink-soft">
          FaultFlow provides general troubleshooting guidance for informational
          purposes only and is not professional repair advice. Always follow the
          manufacturer&rsquo;s safety instructions, and use a licensed
          professional for gas, sealed refrigerant, or mains-voltage work. Cost
          figures are technical estimates, not quotes.
        </p>
        <p className="mt-3 text-xs text-ink-soft">
          &copy; {year} FaultFlow. Community fix rates are shown only after a
          minimum number of verified reports.
        </p>
      </div>
    </footer>
  );
}
