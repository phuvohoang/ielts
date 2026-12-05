import data from "./approved-vocabulary.json";
import type { Family, FamilyInput, Part } from "./model";

export const cefrLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Cefr = (typeof cefrLevels)[number];
export const mvpLevels = ["B1", "B2"] as const;
export type ApprovedVariant = {
  id: string;
  part: Part;
  meaning_vi: string;
  accepted: string[];
  cefr: Cefr;
  group: string;
  evidence: {
    answer: string;
    cefr: string;
    headword: string;
    source_pos: string;
    source_sense: string;
  }[];
};
export const vocabularySource = data.source;
export const approvedVocabulary = data.families as (Omit<
  (typeof data.families)[number],
  "variants"
> & { variants: ApprovedVariant[] })[];
const key = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
const wordParts = ["noun", "adjective", "adverb", "verb"] as const;

// Approval is code-owned, per form AND meaning. Imported CEFR labels cannot
// approve themselves, and unknown spellings remain stored but never enter MVP.
export function approvedVariants(family: Family): ApprovedVariant[] {
  const candidates = approvedVocabulary
    .map((entry) => ({
      entry,
      matches: entry.variants.filter((v) =>
        v.accepted.some((a) =>
          family.data[v.part].some((w) => key(a) === key(w)),
        ),
      ),
    }))
    .filter((c) => c.matches.length);
  candidates.sort((a, b) => b.matches.length - a.matches.length);
  if (!candidates.length) return [];
  // Do not silently combine unrelated families or guess an ambiguous root.
  if (candidates[1]?.matches.length === candidates[0].matches.length) return [];
  return candidates[0].matches
    .flatMap((v) => {
      if (!(mvpLevels as readonly string[]).includes(v.cefr)) return [];
      const accepted = v.accepted.filter((a) =>
        family.data[v.part].some((w) => key(a) === key(w)),
      );
      return accepted.length ? [{ ...v, accepted }] : [];
    })
    .sort((a, b) => wordParts.indexOf(a.part) - wordParts.indexOf(b.part));
}
export function approvedFamily(
  family: Family,
  ceiling: "B1" | "B2" = "B2",
): Family | undefined {
  const variants = approvedVariants(family).filter(
    (v) => ceiling === "B2" || v.cefr === "B1",
  );
  if (!variants.length) return undefined;
  return {
    ...family,
    data: {
      meaning_vi: family.data.meaning_vi,
      ...Object.fromEntries(
        wordParts.map((p) => [
          p,
          [
            ...new Set(
              variants.filter((v) => v.part === p).flatMap((v) => v.accepted),
            ),
          ],
        ]),
      ),
    } as FamilyInput,
  };
}
export function approvedImport(): FamilyInput[] {
  return approvedVocabulary.map(
    (entry) =>
      ({
        meaning_vi: entry.variants
          .slice(0, 3)
          .map((v) => v.meaning_vi)
          .join(" / "),
        ...Object.fromEntries(
          wordParts.map((p) => [
            p,
            [
              ...new Set(
                entry.variants
                  .filter((v) => v.part === p)
                  .flatMap((v) => v.accepted),
              ),
            ],
          ]),
        ),
      }) as FamilyInput,
  );
}
export function isApprovedAnswer(family: Family, part: Part, answer: string) {
  return approvedVariants(family).some(
    (v) => v.part === part && v.accepted.some((w) => key(w) === key(answer)),
  );
}

// Recall preserves the user's imported forms. CEFR approval controls the curated
// starter/AI pool, not whether an existing library input disappears.
export type RecallVariant = Omit<ApprovedVariant, "cefr" | "evidence"> & {
  cefr?: Cefr;
};
export function recallVariants(family: Family): RecallVariant[] {
  const known = approvedVariants(family);
  return wordParts.flatMap((part) => {
    const variants: RecallVariant[] = known.filter((v) => v.part === part);
    const remaining = family.data[part].filter(
      (word) =>
        !variants.some((v) => v.accepted.some((a) => key(a) === key(word))),
    );
    if (remaining.length)
      variants.push({
        id: `library-${part}`,
        part,
        meaning_vi: "",
        accepted: remaining,
        group: family.id,
      });
    return variants;
  });
}
