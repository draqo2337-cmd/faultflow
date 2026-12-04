import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-3xl font-semibold text-ink">Diagnostic page not found</h1>
      <p className="mt-4 leading-7 text-ink-soft">That brand, appliance, or diagnostic tree is not in the verified registry.</p>
      <Link href="/diagnose" className="mt-6 inline-flex min-h-[56px] items-center rounded-md bg-primary-600 px-5 py-3 font-semibold text-white hover:bg-primary-700">Browse diagnostics</Link>
    </div>
  );
}
