import { z } from "zod";
import {
  recallVariants,
  partMeanings,
  practiceVariants,
  recallScope,
} from "./vocabulary";
export const parts = ["noun", "adjective", "adverb", "verb"] as const;
export type Part = (typeof parts)[number];
export const labels: Record<Part, string> = {
  noun: "Noun",
  adjective: "Adjective",
  adverb: "Adverb",
  verb: "Verb",
};
export const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();
const forms = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .max(120)
      .refine(
        (v) => /\p{L}/u.test(v) && !/[\u0000-\u001f]/.test(v),
        "Phải là từ tiếng Anh, không phải ký hiệu trống.",
      ),
  )
  .max(30)
  .transform((values) => [
    ...new Map(values.map((v) => [normalize(v), v])).values(),
  ]);
export const familyInputSchema = z
  .object({
    meaning_vi: z.string().trim().min(1, "Thiếu nghĩa tiếng Việt").max(500),
    noun: forms.default([]),
    adjective: forms.default([]),
    adverb: forms.default([]),
    verb: forms.default([]),
  })
  .strict()
  .refine(
    (v) => parts.some((p) => v[p].length),
    "Cần ít nhất một dạng từ; để [] cho dạng không có.",
  );
export type FamilyInput = z.output<typeof familyInputSchema>;
export const familySchema = z
  .object({
    id: z.string().uuid(),
    data: familyInputSchema,
    updatedAt: z.number(),
    formMeanings: z
      .object({
        adjective: z
          .record(z.string().min(1).max(120), z.string().trim().min(1).max(500))
          .refine((v) => Object.keys(v).length <= 30)
          .optional(),
        adverb: z
          .record(z.string().min(1).max(120), z.string().trim().min(1).max(500))
          .refine((v) => Object.keys(v).length <= 30)
          .optional(),
        verb: z
          .record(z.string().min(1).max(120), z.string().trim().min(1).max(500))
          .refine((v) => Object.keys(v).length <= 30)
          .optional(),
      })
      .strict()
      .optional(),
    nounMeanings: z
      .record(z.string().min(1).max(120), z.string().trim().min(1).max(500))
      .refine((v) => Object.keys(v).length <= 30)
      .optional(),
  })
  .strict();
export type Family = z.infer<typeof familySchema>;
const answerSchema = z
  .object({
    noun: z.string().max(500).optional(),
    adjective: z.string().max(500).optional(),
    adverb: z.string().max(500).optional(),
    verb: z.string().max(500).optional(),
  })
  .strict();
export type Answers = z.infer<typeof answerSchema>;
export const semanticSlotSchema = z
  .object({
    id: z.string().min(1),
    part: z.enum(parts),
    meaning_vi: z.string(),
    accepted: z.array(z.string().min(1)).min(1),
    cefr: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
    group: z.string().min(1),
  })
  .strict();
export type SemanticSlot = z.infer<typeof semanticSlotSchema>;
export const questionSchema = z
  .object({
    family: familySchema,
    order: z
      .array(z.enum(parts))
      .length(4)
      .refine((v) => new Set(v).size === 4),
    answers: answerSchema,
    checked: z.boolean(),
    verbGiven: z.boolean().optional(),
    slots: z.array(semanticSlotSchema).min(1).max(120).optional(),
    variantAnswers: z.record(z.string(), z.string().max(500)).optional(),
  })
  .refine(
    (q) =>
      !q.slots || new Set(q.slots.map((s) => s.id)).size === q.slots.length,
    "Ô nghĩa không hợp lệ.",
  );
export type Question = z.infer<typeof questionSchema>;
export const runSchema = z
  .object({
    scope: z.literal("practical-b2-v1").optional(),
    id: z.string().uuid(),
    createdAt: z.number(),
    updatedAt: z.number(),
    requested: z.union([
      z.literal(10),
      z.literal(20),
      z.literal(30),
      z.literal(50),
      z.literal("all"),
    ]),
    pool: z.enum(["all", "selected", "incorrect"]),
    questions: z.array(questionSchema).min(1),
    index: z.number().int().min(0),
    completed: z.boolean(),
  })
  .refine(
    (r) =>
      r.index < r.questions.length &&
      new Set(r.questions.map((q) => q.family.id)).size ===
        r.questions.length &&
      (!r.completed || r.questions.every((q) => q.checked)),
    "Phiên luyện không hợp lệ.",
  );
export type Run = z.infer<typeof runSchema>;
export const weaknessSchema = z.object({
  scope: z.literal("practical-b2-v1").optional(),
  familyId: z.string().uuid(),
  incorrect: z
    .array(z.enum(parts))
    .max(4)
    .refine((v) => new Set(v).size === v.length),
  updatedAt: z.number(),
});
export type Weakness = z.infer<typeof weaknessSchema>;
export function grade(question: Question) {
  if (question.slots)
    return question.slots.map((slot) => ({
      id: slot.id,
      meaning: slot.meaning_vi || question.family.data.meaning_vi,
      group: slot.group,
      part: slot.part,
      answer: question.variantAnswers?.[slot.id] ?? "",
      accepted: slot.accepted,
      correct: slot.accepted.some(
        (a) =>
          normalize(a) === normalize(question.variantAnswers?.[slot.id] ?? ""),
      ),
    }));
  return parts
    .filter(
      (p) =>
        question.family.data[p].length && !(question.verbGiven && p === "verb"),
    )
    .map((part) => ({
      id: part,
      meaning: question.family.data.meaning_vi,
      group: question.family.id,
      part,
      answer: question.answers[part] ?? "",
      accepted: question.family.data[part],
      correct: question.family.data[part].some(
        (a) => normalize(a) === normalize(question.answers[part] ?? ""),
      ),
    }));
}
export function summarize(run: Run) {
  const checked = run.questions.filter((q) => q.checked);
  const graded = checked.flatMap((q) =>
    grade(q).map((item) => ({
      ...item,
      familyId: q.family.id,
      familyMeaning: q.family.data.meaning_vi,
    })),
  );
  const score = graded.filter((x) => x.correct).length,
    total = graded.length;
  return {
    score,
    total,
    accuracy: total ? Math.round((score / total) * 100) : 0,
    fullyCorrect: checked.filter(
      (q) => grade(q).length > 0 && grade(q).every((x) => x.correct),
    ).length,
    byPart: parts
      .filter((p) => p !== "verb" || checked.some((q) => !q.verbGiven))
      .map((part) => {
        const rows = graded.filter((x) => x.part === part);
        return {
          part,
          score: rows.filter((x) => x.correct).length,
          total: rows.length,
        };
      }),
    incorrect: graded.filter((x) => !x.correct),
  };
}
function unitRandom() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
export function shuffle<T>(values: readonly T[], random = unitRandom): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function createRun(
  families: Family[],
  requested: Run["requested"],
  pool: Run["pool"],
  random = unitRandom,
): Run {
  const unique = [
    ...new Map(
      families.filter(hasPracticeForms).map((f) => [f.id, f]),
    ).values(),
  ];
  if (!unique.length) throw Error("Chưa có word family phù hợp để luyện.");
  const selected = shuffle(unique, random).slice(
    0,
    requested === "all" ? unique.length : requested,
  );
  // Clock reads record persisted history timestamps, never render keys or animation.
  const now = Date.now();
  return runSchema.parse({
    scope: recallScope,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    requested,
    pool,
    index: 0,
    completed: false,
    questions: selected.map((family) => ({
      family,
      verbGiven: false,
      slots: practiceVariants(family).map(
        ({ id, part, meaning_vi, accepted, cefr, group }) => ({
          id,
          part,
          meaning_vi,
          accepted,
          cefr,
          group,
        }),
      ),
      variantAnswers: {},
      order: [...parts],
      answers: {},
      checked: false,
    })),
  });
}
export function englishKey(data: FamilyInput) {
  return JSON.stringify(parts.map((p) => data[p].map(normalize).sort()));
}
export function duplicate(data: FamilyInput, existing: FamilyInput[]) {
  return existing.some(
    (row) =>
      normalize(row.meaning_vi) === normalize(data.meaning_vi) ||
      englishKey(row) === englishKey(data),
  );
}

export function duplicateIndex(existing: FamilyInput[]) {
  const meanings = new Set(existing.map((row) => normalize(row.meaning_vi)));
  const words = new Set(existing.map(englishKey));
  return {
    has: (data: FamilyInput) =>
      meanings.has(normalize(data.meaning_vi)) || words.has(englishKey(data)),
    add: (data: FamilyInput) => {
      meanings.add(normalize(data.meaning_vi));
      words.add(englishKey(data));
    },
  };
}

export const selectionSchema = z
  .object({ familyId: z.string().uuid() })
  .strict();
export type Selection = z.infer<typeof selectionSchema>;
export function selectedFamilies(families: Family[], selections: Selection[]) {
  const ids = new Set(selections.map((s) => s.familyId));
  return families.filter((f) => ids.has(f.id));
}
export function practiceFamilies(
  families: Family[],
  pool: Run["pool"],
  selections: Selection[],
  incorrectIds: Set<string>,
  ids?: Set<string>,
) {
  const available =
    pool === "selected"
      ? selectedFamilies(families, selections)
      : ids || pool === "all"
        ? families
        : families.filter((f) => incorrectIds.has(f.id));
  return available.filter(
    (f) => hasPracticeForms(f) && (!ids || ids.has(f.id)),
  );
}

export function practiceIncorrectIds(
  families: Family[],
  weaknesses: Weakness[],
) {
  const current = new Map(
    families.map((family) => [
      family.id,
      new Set(practiceVariants(family).map((v) => v.part)),
    ]),
  );
  return new Set(
    weaknesses
      .filter(
        (w) =>
          w.scope === recallScope &&
          w.incorrect.some((p) => current.get(w.familyId)?.has(p)),
      )
      .map((w) => w.familyId),
  );
}

export function hasPracticeForms(family: Family) {
  return practiceVariants(family).length > 0;
}
export function resumeRun(run: Run): Run {
  if (run.completed && run.questions.every((q) => !q.slots)) return run;
  return {
    ...run,
    questions: run.questions.map((q) => {
      if (!q.slots) return { ...q, verbGiven: true };
      if (q.checked || run.completed)
        return {
          ...q,
          // Label-only repair: keep original slots, accepted answers, typed answers,
          // and grading snapshots unchanged for checked/completed questions.
          slots: q.slots.map((slot) => {
            if (slot.meaning_vi.trim()) return slot;
            const meanings = partMeanings(q.family, slot.part);
            const translated = slot.accepted.map(
              (word) => meanings[normalize(word)],
            );
            if (translated.length && translated.every(Boolean))
              return {
                ...slot,
                meaning_vi: [...new Set(translated)].join(" / "),
              };
            return slot;
          }),
        };
      const slots = (
        run.scope === recallScope
          ? practiceVariants(q.family)
          : recallVariants(q.family)
      ).map(({ id, part, meaning_vi, accepted, cefr, group }) => ({
        id,
        part,
        meaning_vi,
        accepted,
        cefr,
        group,
      }));
      const variantAnswers = { ...q.variantAnswers };
      // Match original text by exact stored alternative when a formerly grouped
      // field becomes several named meanings. Never accept a typo by fuzzy match.
      for (const old of q.slots) {
        const answer = q.variantAnswers?.[old.id];
        if (!answer) continue;
        let matched = slots.filter(
          (s) =>
            s.part === old.part &&
            s.accepted.some((a) => normalize(a) === normalize(answer)),
        );
        if (!matched.length)
          matched = slots.filter(
            (s) =>
              s.part === old.part &&
              s.accepted.some((a) =>
                old.accepted.some((w) => normalize(w) === normalize(a)),
              ),
          );
        if (matched.length === 1 && !variantAnswers[matched[0].id])
          variantAnswers[matched[0].id] = answer;
      }
      return { ...q, slots, variantAnswers };
    }),
  };
}
