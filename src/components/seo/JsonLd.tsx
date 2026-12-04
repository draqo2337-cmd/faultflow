/**
 * Renders schema.org structured data. `<` is escaped so the serialized JSON
 * can never close the script element early (XSS-safe JSON-LD).
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
