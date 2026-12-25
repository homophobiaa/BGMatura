/** What happens, in order: a pen number, a short title and one sentence. Plain text, not cards. */
export function StepList({ label, steps }: { label: string; steps: readonly { readonly title: string; readonly text: string }[] }) {
  return <ol aria-label={label} className="grid gap-x-10 gap-y-4 md:grid-cols-3">
    {steps.map(({ title, text }, index) => <li key={title} className="flex gap-4">
      <span aria-hidden="true" className="font-hand text-[2rem] font-semibold leading-none text-pen">{index + 1}</span>
      <span>
        <span className="block text-label text-ink">{title}</span>
        <span className="block text-body text-muted">{text}</span>
      </span>
    </li>)}
  </ol>;
}
