import { Check, X } from "lucide-react";

import type { LearningContent } from "../content";

type Block<Type extends string> = Extract<LearningContent["blocks"][number], { type: Type }>;

/** A rule at a glance, as a page of squared paper: when, what to write, and an example in handwriting. */
export function RuleSheet({ rule }: { rule: Block<"rule"> }) {
  return <section aria-label={rule.title} className="rule-sheet">
    <p className="rule-title"><span>{rule.title}</span></p>
    <ul className="rule-cases">{rule.cases.map(({ when, write, example }, index) => <li key={index}>
      <p className="rule-when">{when}</p>
      <p className="rule-write">{write}</p>
      {example && <p className="rule-example">{example}</p>}
    </li>)}</ul>
  </section>;
}

/** Wrong beside right. Words and signs say which is which, not only the colours. */
export function Comparison({ comparison }: { comparison: Block<"comparison"> }) {
  return <section aria-label={comparison.title} className="comparison">
    <p className="font-sans text-label text-ink">{comparison.title}</p>
    <ul>{comparison.pairs.map(({ wrong, right, why }, index) => <li key={index}>
      <p className="comparison-side text-error"><X aria-hidden="true" /><span><span className="sr-only">Грешно: </span><span className="text-ink">{wrong}</span></span></p>
      <p className="comparison-side text-success"><Check aria-hidden="true" /><span><span className="sr-only">Правилно: </span><strong className="marked-right text-ink">{right}</strong></span></p>
      {why && <p className="comparison-why">{why}</p>}
    </li>)}</ul>
  </section>;
}
