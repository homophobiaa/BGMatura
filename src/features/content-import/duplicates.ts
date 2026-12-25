import { normalizeText } from "./normalize-text";

export interface ComparableQuestion {
  /** How the report names it. */
  label: string;
  prompt: string;
  options: readonly string[];
  /** Pictures and texts it is asked about: the same words about another picture are another question. */
  materials: readonly string[];
}

const questionKey = ({ prompt, options }: ComparableQuestion) =>
  JSON.stringify([normalizeText(prompt), options.map(normalizeText).sort()]);

/**
 * Finds questions with the same words and options, ignoring case, punctuation and the order of options.
 * Inside the package, questions about different pictures or texts are not duplicates. For the bank, that is unknown,
 * so the words alone decide. Returns the labels of the twins for each package question that has any.
 */
export function findDuplicates(imported: readonly ComparableQuestion[], bank: readonly ComparableQuestion[]): Map<string, string[]> {
  const byKey = new Map<string, { inPackage: ComparableQuestion[]; inBank: ComparableQuestion[] }>();
  const group = (question: ComparableQuestion) => {
    const key = questionKey(question);
    const found = byKey.get(key) ?? { inPackage: [], inBank: [] };
    byKey.set(key, found);
    return found;
  };
  for (const question of imported) group(question).inPackage.push(question);
  for (const question of bank) group(question).inBank.push(question);

  const duplicates = new Map<string, string[]>();
  for (const question of imported) {
    const { inPackage, inBank } = group(question);
    const twins = [
      ...inPackage.filter((other) => other !== question && other.materials.join() === question.materials.join()),
      ...inBank,
    ];
    if (twins.length > 0) duplicates.set(question.label, twins.map(({ label }) => label));
  }
  return duplicates;
}
