/**
 * Loading placeholders for the learning pages, shaped like the page that is coming so nothing
 * jumps when it arrives. They are static (no shimmer or pulse), and the status text tells
 * screen reader users what is happening.
 */
const block = "rounded-lg bg-surface-soft";

export function CatalogSkeleton({ label }: { label: string }) {
  return <div className="space-y-12" aria-busy="true">
    <p role="status" className="sr-only">{label}</p>
    <div aria-hidden="true" className="max-w-reading space-y-4">
      <div className="h-5 w-32 rounded-md bg-surface-soft" />
      <div className="h-10 w-64 rounded-md bg-surface-card" />
      <div className="h-6 w-full rounded-md bg-surface-soft" />
    </div>
    <ul aria-hidden="true" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((index) => <li key={index} className={`${block} h-48`} />)}
    </ul>
  </div>;
}

export function DetailSkeleton({ label }: { label: string }) {
  return <div className="space-y-12" aria-busy="true">
    <p role="status" className="sr-only">{label}</p>
    <div aria-hidden="true" className="h-5 w-48 rounded-md bg-surface-soft" />
    <div aria-hidden="true" className="h-40 rounded-lg bg-surface-card" />
    <div aria-hidden="true" className="max-w-reading space-y-3">
      {[100, 92, 96, 70].map((width) => <div key={width} className="h-5 rounded-md bg-surface-soft" style={{ width: `${width}%` }} />)}
    </div>
  </div>;
}
