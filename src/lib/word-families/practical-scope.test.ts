import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db, exportBackup, importBackup } from "../db";
import {
  createRun,
  grade,
  summarize,
  practiceFamilies,
  practiceIncorrectIds,
  resumeRun,
  type Family,
} from "./model";
import {
  practicalRecallCatalog,
  practiceVariants,
  recallVariants,
  recallScope,
  approvedVocabulary,
  approvedVariants,
  approvedImport,
} from "./vocabulary";
import { importFamilies, loadWordFamilies, saveRun, checkRun } from "./storage";
const data = {
  meaning_vi: "Sự khác biệt / khác nhau",
  noun: ["difference", "differentiation"],
  adjective: ["different", "differing", "differential", "differentiated"],
  adverb: ["differently", "differentially"],
  verb: ["differ", "differentiate"],
};
const family = (): Family => ({ id: crypto.randomUUID(), updatedAt: 12, data });
beforeEach(async () => {
  await Promise.all([
    db.wordFamilies.clear(),
    db.wordFamilyRuns.clear(),
    db.wordFamilyWeaknesses.clear(),
    db.wordFamilySelections.clear(),
  ]);
});
it("the reported difference family asks only four familiar, individually approved forms", () => {
  const f = family(),
    slots = practiceVariants(f);
  expect(slots.flatMap((s) => s.accepted)).toEqual([
    "difference",
    "different",
    "differently",
    "differ",
  ]);
  expect(slots.map((s) => s.part)).toEqual([
    "noun",
    "adjective",
    "adverb",
    "verb",
  ]);
  const run = createRun([f], 10, "all");
  expect(run.scope).toBe(recallScope);
  const q = run.questions[0];
  q.variantAnswers = Object.fromEntries(
    q.slots!.map((s) => [s.id, s.accepted[0]]),
  );
  q.checked = true;
  expect(summarize(run)).toMatchObject({ score: 4, total: 4, accuracy: 100 });
  q.variantAnswers[q.slots![1].id] = "differant";
  expect(grade(q).filter((r) => r.correct)).toHaveLength(3);
});
it("enforces per-form evidence, maximum B2 and small meaning counts in both curated datasets", () => {
  for (const f of practicalRecallCatalog.families) {
    expect(f.variants.length).toBeLessThanOrEqual(6);
    for (const p of ["noun", "adjective", "adverb", "verb"])
      expect(f.variants.filter((v) => v.part === p).length).toBeLessThanOrEqual(
        2,
      );
    for (const v of f.variants) {
      expect(["A1", "A2", "B1", "B2"]).toContain(v.cefr);
      expect(v.meaning_vi.trim()).toBeTruthy();
      expect(v.evidence.map((e) => e.answer)).toEqual(v.accepted);
      expect(
        v.evidence.every((e) => ["A1", "A2", "B1", "B2"].includes(e.cefr)),
      ).toBe(true);
    }
  }
  for (const f of approvedVocabulary) {
    const input: Family = {
      id: crypto.randomUUID(),
      updatedAt: 1,
      data: {
        meaning_vi: "test",
        noun: [],
        adjective: [],
        adverb: [],
        verb: [],
      },
    };
    for (const v of f.variants) input.data[v.part].push(...v.accepted);
    expect(practiceVariants(input).length).toBeLessThanOrEqual(6);
  }
});
it("unapproved imported forms and user-supplied meaning metadata never grant practice approval", () => {
  const f = family();
  f.data = {
    meaning_vi: "Từ khó",
    noun: ["epistemology"],
    adjective: [],
    adverb: [],
    verb: [],
  };
  f.nounMeanings = { epistemology: "tri thức luận — B2" };
  expect(practiceFamilies([f], "all", [], new Set())).toEqual([]);
  expect(() => createRun([f], 10, "all")).toThrow();
});
it("preserves every imported word, selection and history; old advanced errors do not carry into current weaknesses", async () => {
  await importFamilies([data]);
  const f = (await loadWordFamilies()).families[0];
  await db.wordFamilySelections.put({ familyId: f.id });
  const old = createRun([f], 10, "selected");
  old.scope = undefined;
  old.questions[0].slots = recallVariants(f);
  old.questions[0].checked = true;
  old.completed = true;
  const before = summarize(old);
  await saveRun(old);
  await db.wordFamilyWeaknesses.put({
    familyId: f.id,
    incorrect: ["noun", "adjective"],
    updatedAt: 1,
  });
  expect(
    practiceIncorrectIds([f], await db.wordFamilyWeaknesses.toArray()).size,
  ).toBe(0);
  const current = createRun([f], 50, "selected");
  expect(current.questions).toHaveLength(1);
  current.questions[0].variantAnswers = Object.fromEntries(
    current.questions[0].slots!.map((s) => [s.id, s.accepted[0]]),
  );
  await checkRun(current);
  expect((await db.wordFamilyWeaknesses.get(f.id))!.incorrect).toEqual([]);
  expect((await db.wordFamilies.get(f.id))!.data).toEqual(data);
  expect(await db.wordFamilySelections.count()).toBe(1);
  expect(summarize(resumeRun(old))).toMatchObject({
    score: before.score,
    total: before.total,
  });
  const backup = await exportBackup();
  await importBackup(backup);
  expect((await loadWordFamilies()).families[0].data).toEqual(data);
  expect(
    summarize((await loadWordFamilies()).runs.find((r) => r.id === old.id)!),
  ).toMatchObject({ score: before.score, total: before.total });
});

it("withholds known conflicting or deferred advanced forms in Recall, context approval and starter imports", () => {
  const f: Family = {
    id: crypto.randomUUID(),
    updatedAt: 1,
    data: {
      meaning_vi: "Sự đánh giá",
      noun: ["evaluation"],
      adjective: [],
      adverb: [],
      verb: ["evaluate"],
    },
  };
  expect(practiceVariants(f)).toEqual([]);
  expect(approvedVariants(f)).toEqual([]);
  expect(approvedImport().flatMap((f) => [...f.noun, ...f.verb])).not.toContain(
    "evaluate",
  );
  expect(approvedImport().flatMap((f) => [...f.noun, ...f.verb])).not.toContain(
    "evaluation",
  );
});
