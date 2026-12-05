import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db, exportBackup, importBackup } from "../db";
import {
  createRun,
  grade,
  summarize,
  resumeRun,
  parts,
  type Family,
} from "./model";
import {
  reviewedFormCatalog,
  reviewedNounCatalog,
  partMeanings,
  recallVariants,
  approvedFamily,
} from "./vocabulary";
import {
  backfillFormMeanings,
  saveFamily,
  saveRun,
  loadWordFamilies,
  importFamilies,
} from "./storage";
const entry = reviewedFormCatalog.families.find(
  (f) => f.meaning_vi === "Sự tự tin",
)!;
const make = (e = entry): Family => ({
  id: crypto.randomUUID(),
  updatedAt: 42,
  data: {
    meaning_vi: e.meaning_vi,
    noun: Object.keys(
      reviewedNounCatalog.families.find((f) => f.meaning_vi === e.meaning_vi)!
        .nouns,
    ),
    adjective: Object.keys(e.adjective),
    adverb: Object.keys(e.adverb),
    verb: Object.keys(e.verb),
  },
});
beforeEach(async () => {
  await Promise.all([
    db.wordFamilies.clear(),
    db.wordFamilyRuns.clear(),
    db.wordFamilySelections.clear(),
    db.wordFamilyWeaknesses.clear(),
  ]);
});
it("audits all 100 imported families: all 556 stored forms have Vietnamese prompts and no English answer is leaked", () => {
  const counts = { noun: 0, adjective: 0, adverb: 0, verb: 0 };
  for (const e of reviewedFormCatalog.families) {
    const f = make(e),
      slots = recallVariants(f);
    for (const p of parts) {
      counts[p] += f.data[p].length;
      expect(
        slots
          .filter((s) => s.part === p)
          .flatMap((s) => s.accepted)
          .sort(),
      ).toEqual([...f.data[p]].sort());
      for (const word of f.data[p])
        expect(partMeanings(f, p)[word]?.trim()).toBeTruthy();
    }
    expect(slots.every((s) => s.meaning_vi.trim().length > 0)).toBe(true);
    expect(new Set(slots.map((s) => s.id)).size).toBe(slots.length);
  }
  expect(counts).toEqual({ noun: 173, adjective: 211, adverb: 82, verb: 90 });
});
it("separates confident/self-confident and -ed/-ing senses, grades locally and groups spelling aliases", () => {
  const q = createRun([make()], 10, "all").questions[0];
  expect(
    q.slots!.filter((s) => s.part === "adjective").map((s) => s.meaning_vi),
  ).toEqual(["tự tin"]);
  q.variantAnswers = Object.fromEntries(
    q.slots!.map((s) => [s.id, `  ${s.accepted[0].toUpperCase()}  `]),
  );
  expect(grade(q).every((r) => r.correct)).toBe(true);
  const adj = q.slots!.filter((s) => s.part === "adjective");
  q.variantAnswers[adj[0].id] = "self-confidant";
  expect(grade(q).find((r) => r.id === adj[0].id)?.correct).toBe(false);
  const surprise = recallVariants(
    make(
      reviewedFormCatalog.families.find(
        (e) => e.meaning_vi === "Sự ngạc nhiên",
      )!,
    ),
  );
  expect(
    surprise.filter((s) => s.part === "adjective").map((s) => s.meaning_vi),
  ).toEqual(["cảm thấy ngạc nhiên", "gây ngạc nhiên"]);
  const analysis = recallVariants(
    make(
      reviewedFormCatalog.families.find(
        (e) => e.meaning_vi === "Sự phân tích",
      )!,
    ),
  );
  expect(
    analysis.find((s) => s.accepted.includes("analytic"))?.accepted,
  ).toEqual(["analytical", "analytic"]);
});
it("idempotently fills all parts while preserving user edits, IDs, selection, draft, history and backup", async () => {
  const f = await saveFamily(make().data, undefined, undefined, {
    adjective: { "self-confident": "tự tin ở bản thân mình" },
  });
  await db.wordFamilySelections.put({ familyId: f.id });
  const run = createRun([f], 10, "selected");
  await saveRun(run);
  expect(await backfillFormMeanings()).toBe(1);
  expect(await backfillFormMeanings()).toBe(0);
  const saved = (await db.wordFamilies.get(f.id))!;
  expect(saved.data).toEqual(f.data);
  expect(saved.updatedAt).toBe(f.updatedAt);
  expect(saved.formMeanings?.adjective?.["self-confident"]).toBe(
    "tự tin ở bản thân mình",
  );
  expect(saved.formMeanings?.adverb?.["self-confidently"]).toBe(
    "một cách tự tin vào bản thân",
  );
  expect(await db.wordFamilyRuns.get(run.id)).toEqual(run);
  expect(await db.wordFamilySelections.count()).toBe(1);
  const backup = await exportBackup();
  await db.wordFamilies.clear();
  await importBackup(backup);
  expect((await loadWordFamilies()).families[0].formMeanings).toEqual(
    saved.formMeanings,
  );
  await importFamilies([
    { ...f.data, noun: ["confidence", "self-confidence"] },
  ]);
  expect((await db.wordFamilies.get(f.id))!.formMeanings).toEqual(
    saved.formMeanings,
  );
  expect(approvedFamily(saved)?.formMeanings).toBeUndefined();
});
it("repairs unchecked drafts in every part and labels old checked fields without changing their answers or score", () => {
  const f = make(),
    run = createRun([f], 10, "all"),
    q = run.questions[0];
  run.scope = undefined;
  q.slots = recallVariants(f);
  const second = q.slots!.find((s) => s.accepted.includes("self-confident"))!;
  second.id = "library-adjective";
  second.meaning_vi = "";
  q.variantAnswers = { "library-adjective": "  SELF-CONFIDENT  " };
  const repaired = resumeRun(run).questions[0];
  const slot = repaired.slots!.find((s) =>
    s.accepted.includes("self-confident"),
  )!;
  expect(slot.meaning_vi).toBe("tự tin vào bản thân");
  expect(repaired.variantAnswers?.[slot.id]).toBe("  SELF-CONFIDENT  ");
  q.variantAnswers = { "library-adjective": "self-confidant" };
  expect(resumeRun(run).questions[0].variantAnswers?.[slot.id]).toBe(
    "self-confidant",
  );
  expect(
    grade(resumeRun(run).questions[0]).find((r) => r.id === slot.id)?.correct,
  ).toBe(false);
  q.checked = true;
  const before = summarize(run),
    checked = resumeRun(run);
  expect(
    checked.questions[0].slots!.find((s) => s.id === "library-adjective")!
      .meaning_vi,
  ).toBe("tự tin vào bản thân");
  expect(checked.questions[0].variantAnswers).toEqual(q.variantAnswers);
  const { incorrect: _old, ...score } = before;
  expect(summarize(checked)).toMatchObject(score);
  run.completed = true;
  expect(summarize(resumeRun(run))).toMatchObject(score);
});
