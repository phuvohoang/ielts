import "fake-indexeddb/auto";
import { legacyRun } from "./legacy-test-fixture";
import { beforeEach, expect, it } from "vitest";
import { db, exportBackup, importBackup } from "../db";
import {
  reviewedNounCatalog,
  nounMeanings,
  recallVariants,
  missingNounMeanings,
  approvedFamily,
} from "./vocabulary";
import { resumeRun, grade, type Family } from "./model";
import {
  saveFamily,
  backfillNounMeanings,
  importFamilies,
  loadWordFamilies,
  saveRun,
} from "./storage";
const make = (meaning_vi: string, noun: string[]): Family => ({
  id: crypto.randomUUID(),
  updatedAt: 42,
  data: {
    meaning_vi,
    noun,
    adjective: ["evaluative"],
    adverb: [],
    verb: ["evaluate"],
  },
});
beforeEach(async () => {
  await Promise.all([
    db.wordFamilies.clear(),
    db.wordFamilyRuns.clear(),
    db.wordFamilyWeaknesses.clear(),
    db.wordFamilySelections.clear(),
  ]);
});
it("audits all 100 library families and 173 noun spellings: every separate noun input has a Vietnamese prompt", () => {
  expect(reviewedNounCatalog.families).toHaveLength(100);
  expect(
    reviewedNounCatalog.families.reduce(
      (n, f) => n + Object.keys(f.nouns).length,
      0,
    ),
  ).toBe(173);
  for (const entry of reviewedNounCatalog.families) {
    const family = make(entry.meaning_vi, Object.keys(entry.nouns));
    expect(nounMeanings(family)).toMatchObject(entry.nouns);
    expect(missingNounMeanings(family)).toEqual([]);
    const nouns = recallVariants(family).filter((s) => s.part === "noun");
    expect(nouns.every((s) => s.meaning_vi.trim().length > 0)).toBe(true);
    expect(nouns.flatMap((s) => s.accepted).sort()).toEqual(
      [...family.data.noun].sort(),
    );
    expect(new Set(nouns.map((s) => s.id)).size).toBe(nouns.length);
  }
});
it("distinguishes evaluation/evaluator and groups UK/US aliases and true synonyms, without inventing CEFR", () => {
  const f = make("Sự đánh giá", ["evaluation", "evaluator"]);
  const nouns = recallVariants(f).filter((s) => s.part === "noun");
  expect(nouns.map((s) => s.meaning_vi)).toEqual([
    "sự đánh giá",
    "người đánh giá",
  ]);
  expect(nouns[1].cefr).toBeUndefined();
  const aliases = recallVariants(
    make("Sự tổ chức", [
      "organisation",
      "organization",
      "organiser",
      "organizer",
    ]),
  ).filter((s) => s.part === "noun");
  expect(aliases.map((s) => s.accepted)).toEqual([
    ["organisation", "organization"],
    ["organiser", "organizer"],
  ]);
  expect(
    recallVariants(
      make("Sự phụ thuộc", ["dependence", "dependency", "dependability"]),
    )
      .filter((s) => s.part === "noun")
      .map((s) => s.accepted),
  ).toEqual([["dependence", "dependency"], ["dependability"]]);
});
it("backfills missing meanings once and keeps words, stable IDs, selections, timestamps and prior history intact", async () => {
  const f = await saveFamily(
    make("Sự đánh giá", ["evaluation", "evaluator"]).data,
  );
  await db.wordFamilySelections.put({ familyId: f.id });
  const run = legacyRun([f], 10, "selected");
  await saveRun(run);
  expect(await backfillNounMeanings()).toBe(1);
  expect(await backfillNounMeanings()).toBe(0);
  const saved = (await db.wordFamilies.get(f.id))!;
  expect(saved.data).toEqual(f.data);
  expect(saved.updatedAt).toBe(f.updatedAt);
  expect(saved.nounMeanings).toEqual({
    evaluation: "sự đánh giá",
    evaluator: "người đánh giá",
  });
  expect(await db.wordFamilySelections.count()).toBe(1);
  expect(await db.wordFamilyRuns.get(run.id)).toEqual(run);
  const backup = await exportBackup();
  await db.wordFamilies.clear();
  await importBackup(backup);
  expect((await loadWordFamilies()).families[0].nounMeanings).toEqual(
    saved.nounMeanings,
  );
  await importFamilies([{ ...f.data, adjective: ["evaluated"] }]);
  expect((await db.wordFamilies.get(f.id))?.nounMeanings).toEqual(
    saved.nounMeanings,
  );
});
it("keeps a user-edited noun meaning and leaves new noun metadata out of AI payloads", async () => {
  const f = await saveFamily(
    make("Sự đánh giá", ["evaluation", "evaluator"]).data,
    undefined,
    { evaluator: "người thẩm định của tôi" },
  );
  await backfillNounMeanings();
  const saved = (await db.wordFamilies.get(f.id))!;
  expect(saved.nounMeanings?.evaluator).toBe("người thẩm định của tôi");
  expect(nounMeanings(saved).evaluation).toBe("sự đánh giá");
  expect(approvedFamily(saved)?.nounMeanings).toBeUndefined();
});
it("repairs an old unnamed noun draft without losing original answers or changing checked scores", () => {
  const f = make("Sự đánh giá", ["evaluation", "evaluator"]),
    run = legacyRun([f], 10, "all"),
    q = run.questions[0];
  run.scope = undefined;
  q.slots = recallVariants(f);
  q.slots![1] = {
    id: "library-noun",
    part: "noun",
    meaning_vi: "",
    accepted: ["evaluator"],
    group: f.id,
  };
  q.variantAnswers = {
    [q.slots!.find((s) => s.accepted.includes("evaluation"))!.id]: "EVALUATION",
    "library-noun": "  Evaluator  ",
  };
  const fixed = resumeRun(run).questions[0];
  expect(
    fixed.slots!.filter((s) => s.part === "noun").every((s) => s.meaning_vi),
  ).toBe(true);
  expect(fixed.variantAnswers?.["noun-meaning:evaluator"]).toBe(
    "  Evaluator  ",
  );
  expect(fixed.variantAnswers?.["library-noun"]).toBe("  Evaluator  ");
  expect(
    grade(fixed)
      .filter((s) => s.part === "noun")
      .every((s) => s.correct),
  ).toBe(true);
  q.checked = true;
  expect(resumeRun(run).questions[0].variantAnswers).toEqual(q.variantAnswers);
  expect(grade(resumeRun(run).questions[0]).map((r) => r.correct)).toEqual(
    grade(q).map((r) => r.correct),
  );
});
it("never asks an extra unnamed noun when an unrelated imported form lacks a verified meaning", () => {
  const f = make("Sự đánh giá", ["evaluation", "unknown-unreviewed-form"]);
  expect(missingNounMeanings(f)).toEqual(["unknown-unreviewed-form"]);
  const slots = recallVariants(f);
  expect(slots.filter((s) => s.part === "noun")).toHaveLength(1);
  expect(slots.some((s) => s.part === "adjective")).toBe(true);
  expect(
    slots.filter((s) => s.part === "noun").every((s) => s.meaning_vi),
  ).toBe(true);
});
