import { isHeaderEntry } from "./headers";
import { z } from "zod";
export const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();
const phrase = z.string().trim().min(1).max(500);
export const collocationInputSchema = z.object({
  meaning_vi: phrase,
  english: z
    .array(phrase)
    .min(1)
    .max(20)
    .transform((values) => [
      ...new Map(values.map((v) => [normalize(v), v])).values(),
    ]),
});
export const collocationSchema = collocationInputSchema.extend({
  id: z.string().min(1),
  updatedAt: z.number().finite(),
});
export type Collocation = z.infer<typeof collocationSchema>;
export const isCorrect = (answer: string, accepted: string[]) =>
  accepted.some((value) => normalize(value) === normalize(answer));
export const collocationRunSchema = z
  .object({
    id: z.string().min(1),
    items: z.array(collocationSchema).min(1).max(5000),
    answers: z.array(z.string().max(500)),
    checked: z.array(z.boolean()),
    index: z.number().int().nonnegative(),
    completed: z.boolean(),
    updatedAt: z.number().finite(),
  })
  .refine(
    (r) =>
      r.index < r.items.length &&
      r.answers.length === r.items.length &&
      r.checked.length === r.items.length &&
      new Set(r.items.map((i) => i.id)).size === r.items.length &&
      (!r.completed || r.checked.every(Boolean)),
    "Phiên luyện không hợp lệ",
  );
export type CollocationRun = z.infer<typeof collocationRunSchema>;
export function createRun(items: Collocation[], count: number): CollocationRun {
  items = items.filter((item) => !isHeaderEntry(item));
  if (!items.length) throw new Error("Chưa có collocation để luyện.");
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));
  return collocationRunSchema.parse({
    id: crypto.randomUUID(),
    items: selected,
    answers: selected.map(() => ""),
    checked: selected.map(() => false),
    index: 0,
    completed: false,
    updatedAt: Date.now(),
  });
}
export const score = (run: CollocationRun) =>
  run.items.filter(
    (item, i) => run.checked[i] && isCorrect(run.answers[i], item.english),
  ).length;

/** Repair a loaded snapshot without changing its surviving answers or their order. */
export function withoutHeaderQuestions(
  run: CollocationRun,
): CollocationRun | undefined {
  const keep = run.items.flatMap((item, i) => (isHeaderEntry(item) ? [] : [i]));
  if (keep.length === run.items.length) return run;
  if (!keep.length) return undefined;
  const checked = keep.map((i) => run.checked[i]);
  const next = keep.findIndex((i) => i >= run.index);
  const index =
    next >= 0
      ? next
      : Math.max(
          0,
          checked.findIndex((v) => !v),
        );
  return collocationRunSchema.parse({
    ...run,
    items: keep.map((i) => run.items[i]),
    answers: keep.map((i) => run.answers[i]),
    checked,
    index,
    completed: run.completed || checked.every(Boolean),
  });
}
