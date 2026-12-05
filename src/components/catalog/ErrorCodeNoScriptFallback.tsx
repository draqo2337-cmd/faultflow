import type { ErrorCodeEntry } from "@/types/catalog";

export function ErrorCodeNoScriptFallback({ entries }: { entries: readonly ErrorCodeEntry[] }) {
  return (
    <noscript>
      <section aria-label="Error-code catalog without JavaScript" className="mt-4 rounded-xl border border-line bg-canvas p-4">
        <h2 className="font-semibold text-ink">Catalog listing (JavaScript disabled)</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Filters and sorting need JavaScript. The first 25 source-cited entries are available below; use your browser&rsquo;s Find command to locate a code, brand, or appliance.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {entries.slice(0, 25).map((entry) => (
            <li key={entry.id} className="rounded-lg border border-line p-3 text-sm leading-6">
              <a href={`/error-codes/${entry.brand}/${entry.slug}`} className="font-semibold text-primary-700 underline underline-offset-2">
                {entry.brand.replaceAll("-", " ")} {entry.code}: {entry.title}
              </a>
              <p className="mt-1 text-ink-soft">{entry.plainEnglishMeaning}</p>
              <a href={entry.source.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-primary-700 underline underline-offset-2">
                Source: {entry.source.publisher}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </noscript>
  );
}
