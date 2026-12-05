import data from "./approved-vocabulary.json";
import reviewedNouns from "./reviewed-noun-meanings.json";
import reviewedForms from "./reviewed-form-meanings.json";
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
    id: family.id,
    updatedAt: family.updatedAt,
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
// Editorial Vietnamese meanings for the 100-family imported library audited
// on 2026-12-05. These do not approve CEFR levels or expand the AI pool.
export const reviewedNounCatalog = reviewedNouns;
const reviewedByPrompt = new Map<string, Record<string, string>>(
  reviewedNouns.families.map((f) => [
    key(f.meaning_vi),
    Object.fromEntries(
      Object.entries(f.nouns).filter(([, v]) => typeof v === "string"),
    ),
  ]),
);
const reviewedDefaults: Record<string, string> = Object.assign(
  {},
  ...reviewedByPrompt.values(),
);
export function nounMeanings(family: Family): Record<string, string> {
  const result: Record<string, string> = Object.create(null);
  for (const v of approvedVariants(family).filter((v) => v.part === "noun"))
    for (const word of v.accepted) result[key(word)] = v.meaning_vi;
  const scoped = reviewedByPrompt.get(key(family.data.meaning_vi));
  for (const word of family.data.noun) {
    const normalized = key(word);
    if (typeof scoped?.[normalized] === "string")
      result[normalized] = scoped[normalized];
    else if (
      !result[normalized] &&
      typeof reviewedDefaults[normalized] === "string"
    )
      result[normalized] = reviewedDefaults[normalized];
    const custom = family.nounMeanings?.[normalized];
    if (typeof custom === "string" && custom.trim())
      result[normalized] = custom.trim();
  }
  return result;
}
export function missingNounMeanings(family: Family): string[] {
  const meanings = nounMeanings(family);
  // A single ordinary Noun input uses the family's Vietnamese prompt. Extra
  // distinct Noun inputs require their own explicit/reviewed meanings.
  return Object.keys(meanings).length
    ? family.data.noun.filter((word) => !meanings[key(word)])
    : [];
}
export const reviewedFormCatalog = reviewedForms;
const reviewedFormsByPrompt = new Map(
  reviewedForms.families.map((f) => [key(f.meaning_vi), f]),
);
export function partMeanings(
  family: Family,
  part: Part,
): Record<string, string> {
  if (part === "noun") return nounMeanings(family);
  const result: Record<string, string> = Object.create(null);
  for (const v of approvedVariants(family).filter((v) => v.part === part))
    for (const word of v.accepted) result[key(word)] = v.meaning_vi;
  // Context-scoped: a homograph in another family must not acquire this sense.
  const scoped = reviewedFormsByPrompt.get(key(family.data.meaning_vi))?.[
    part
  ] as Record<string, string> | undefined;
  for (const word of family.data[part]) {
    const normalized = key(word);
    if (typeof scoped?.[normalized] === "string")
      result[normalized] = scoped[normalized];
    const custom = family.formMeanings?.[part]?.[normalized];
    if (typeof custom === "string" && custom.trim())
      result[normalized] = custom.trim();
  }
  return result;
}
export function missingFormMeanings(family: Family): string[] {
  return wordParts.flatMap((part) => {
    const meanings = partMeanings(family, part);
    return Object.keys(meanings).length
      ? family.data[part]
          .filter((word) => !meanings[key(word)])
          .map((word) => `${part}: ${word}`)
      : [];
  });
}
export function recallVariants(family: Family): RecallVariant[] {
  const known = approvedVariants(family);
  return wordParts.flatMap((part) => {
    const meanings = partMeanings(family, part);
    const scoped =
      part === "noun"
        ? undefined
        : reviewedFormsByPrompt.get(key(family.data.meaning_vi))?.[part];
    // Curated senses can deliberately share the same English spelling (e.g.
    // directly = immediately / without an intermediary). Keep those independent.
    if (
      part !== "noun" &&
      Object.keys(family.formMeanings?.[part] ?? {}).length === 0 &&
      !family.data[part].some(
        (w) =>
          typeof (scoped as Record<string, string> | undefined)?.[key(w)] ===
          "string",
      )
    ) {
      const approved = known.filter((v) => v.part === part);
      if (approved.length) return approved;
    }
    if (Object.keys(meanings).length) {
      const groups = new Map<string, RecallVariant>();
      for (const word of family.data[part]) {
        const meaning = meanings[key(word)];
        if (!meaning) continue; // Never ask an extra unnamed meaning.
        const groupKey = key(meaning);
        const existing = groups.get(groupKey);
        if (existing) {
          existing.accepted.push(word);
          continue;
        }
        const source = known.find(
          (v) =>
            v.part === part &&
            v.accepted.some((a) =>
              family.data[part].some(
                (w) =>
                  key(w) === key(a) && key(meanings[key(w)] ?? "") === groupKey,
              ),
            ),
        );
        groups.set(groupKey, {
          id:
            source && ![...groups.values()].some((v) => v.id === source.id)
              ? source.id
              : `${part}-meaning:${key(word)}`,
          part,
          meaning_vi: meaning,
          accepted: [word],
          group: family.id,
          ...(source && key(source.meaning_vi) === groupKey
            ? { cefr: source.cefr }
            : {}),
        });
      }
      return [...groups.values()];
    }
    // Preserve ordinary imports with no reviewed meanings as one alternative-answer
    // field. Do not invent separate semantic prompts for unknown derivatives.
    return family.data[part].length
      ? [
          {
            id: `library-${part}`,
            part,
            meaning_vi: family.data.meaning_vi,
            accepted: family.data[part],
            group: family.id,
          },
        ]
      : [];
  });
}
