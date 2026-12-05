import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import {
  approvedVocabulary,
  approvedImport,
  approvedVariants,
  approvedFamily,
} from "./vocabulary";
import {
  practiceIncorrectIds,
  createRun,
  grade,
  summarize,
  type Family,
  resumeRun,
} from "./model";
import { db, exportBackup, importBackup } from "../db";
import {
  saveFamily,
  checkRun,
  saveRun,
  loadRun,
  importFamilies,
  loadWordFamilies,
} from "./storage";
import {
  contextRequestSchema,
  planContext,
  validateContextQuestion,
  cachedContextSchema,
} from "./context-model";
import { legacyRun } from "./legacy-test-fixture";
const family = (root: string): Family => ({
  id: crypto.randomUUID(),
  updatedAt: 1,
  data: approvedImport().find(
    (f) =>
      f.meaning_vi ===
      approvedVocabulary
        .find((entry) => entry.root === root)!
        .variants.slice(0, 3)
        .map((v) => v.meaning_vi)
        .join(" / "),
  )!,
});
beforeEach(async () => {
  await Promise.all([
    db.wordFamilies.clear(),
    db.wordFamilyRuns.clear(),
    db.wordFamilySelections.clear(),
    db.wordFamilyWeaknesses.clear(),
  ]);
});
it("contains 100 practical roots with sourced B1/B2 approval per spelling, unique sense IDs and at most 3 senses per class", () => {
  expect(approvedVocabulary).toHaveLength(100);
  const ids = new Set<string>();
  const topics = new Set(approvedVocabulary.map((f) => f.topic));
  expect(topics).toEqual(
    new Set([
      "education",
      "employment",
      "technology",
      "environment",
      "health",
      "transport",
      "accommodation",
      "shopping",
      "customer-service",
      "society",
      "economy",
      "daily-life",
    ]),
  );
  for (const f of approvedVocabulary) {
    for (const p of ["noun", "adjective", "adverb", "verb"])
      expect(f.variants.filter((v) => v.part === p).length).toBeLessThanOrEqual(
        3,
      );
    for (const v of f.variants) {
      expect(ids.has(v.id)).toBe(false);
      ids.add(v.id);
      expect(["B1", "B2"]).toContain(v.cefr);
      expect(v.evidence.map((e) => e.answer)).toEqual(v.accepted);
      expect(
        v.evidence.every(
          (e) => ["B1", "B2"].includes(e.cefr) && e.headword && e.source_pos,
        ),
      ).toBe(true);
      expect(v.meaning_vi.length).toBeLessThan(60);
    }
  }
});
it("preserves imported Recall forms without approving them for AI or inventing CEFR levels", async () => {
  const f = family("annoy");
  f.data.adjective.push("annoysome");
  f.data.adverb.push("annoyingly");
  const saved = await saveFamily(f.data);
  const run = createRun([saved], 10, "all");
  expect(run.questions[0].slots!.flatMap((s) => s.accepted)).not.toContain(
    "annoysome",
  );
  expect(run.questions[0].slots!.flatMap((s) => s.accepted)).not.toContain(
    "annoyingly",
  );
  expect((await db.wordFamilies.get(saved.id))?.data).toEqual(f.data);
  expect(
    approvedVariants({
      ...f,
      data: {
        meaning_vi: "Lạ",
        noun: ["epistemology"],
        adjective: [],
        verb: [],
        adverb: [],
      },
    }),
  ).toEqual([]);
  expect(() =>
    createRun(
      [
        {
          ...f,
          data: {
            meaning_vi: "Lạ",
            noun: ["epistemology"],
            adjective: [],
            verb: [],
            adverb: [],
          },
        },
      ],
      10,
      "all",
    ),
  ).toThrow();
});
it("grades each semantic field independently in all four classes, including two verb and two adverb meanings", () => {
  const run = createRun([family("direct")], 10, "all");
  const q = run.questions[0];
  expect(q.verbGiven).toBe(false);
  expect(q.slots!.filter((s) => s.part === "verb")).toHaveLength(2);
  expect(q.slots!.filter((s) => s.part === "adverb")).toHaveLength(2);
  expect(new Set(q.slots!.map((s) => s.part)).size).toBe(4);
  q.variantAnswers = Object.fromEntries(
    q.slots!.map((s) => [s.id, `  ${s.accepted[0].toUpperCase()}  `]),
  );
  expect(grade(q).every((r) => r.correct)).toBe(true);
  const adverbs = q.slots!.filter((s) => s.part === "adverb");
  q.variantAnswers[adverbs[0].id] = adverbs[1].accepted[0];
  q.variantAnswers[adverbs[1].id] = "direclty";
  q.checked = true;
  expect(grade(q).filter((r) => !r.correct)).toHaveLength(2);
  expect(summarize(run)).toMatchObject({
    score: q.slots!.length - 2,
    total: q.slots!.length,
    fullyCorrect: 0,
  });
});
it("distinguishes negative and -ed/-ing adjectives, accepts only stored UK/US spellings and never forces missing classes", () => {
  for (const root of ["annoy", "bore", "confuse", "excite", "relax"]) {
    const run = createRun([family(root)], 10, "all"),
      q = run.questions[0];
    const adjectives = q.slots!.filter((s) => s.part === "adjective");
    expect(adjectives).toHaveLength(2);
    q.variantAnswers = { [adjectives[0].id]: adjectives[1].accepted[0] };
    expect(grade(q).find((r) => r.id === adjectives[0].id)?.correct).toBe(
      false,
    );
  }
  const q = createRun([family("favour")], 10, "all").questions[0];
  expect(q.slots!.map((s) => s.part)).toEqual(["adjective", "adjective"]);
  q.variantAnswers = {
    "favour-a-1": "favorable",
    "favour-a-2": "unfavourable",
  };
  expect(grade(q).every((r) => r.correct)).toBe(true);
});
it("preserves independently entered drafts, histories, selections and backup snapshots; one wrong meaning keeps its POS weak", async () => {
  const f = await saveFamily(family("annoy").data);
  await db.wordFamilySelections.put({ familyId: f.id });
  let run = createRun([f], 10, "selected");
  const q = run.questions[0];
  q.variantAnswers = Object.fromEntries(
    q.slots!.map((s) => [s.id, s.accepted[0]]),
  );
  q.variantAnswers["annoy-a-1"] = "annoying";
  await saveRun(run);
  expect((await loadRun(run.id)).questions[0].variantAnswers).toEqual(
    q.variantAnswers,
  );
  run = await checkRun(run);
  expect((await db.wordFamilyWeaknesses.get(f.id))?.incorrect).toEqual([
    "adjective",
  ]);
  const retry = createRun([f], "all", "incorrect");
  retry.questions[0].variantAnswers = Object.fromEntries(
    retry.questions[0].slots!.map((s) => [s.id, s.accepted[0]]),
  );
  await checkRun(retry);
  expect((await db.wordFamilyWeaknesses.get(f.id))?.incorrect).toEqual([]);
  const backup = await exportBackup();
  await db.wordFamilyRuns.clear();
  await importBackup(backup);
  expect(
    (await loadRun(run.id)).questions[0].variantAnswers?.["annoy-a-1"],
  ).toBe("annoying");
  expect(await db.wordFamilySelections.count()).toBe(1);
  await importFamilies([{ ...f.data, adverb: ["unknown"] }]);
  expect((await loadRun(run.id)).questions[0].family.data.adverb).toEqual([]);
});
it("keeps historical legacy scores/drafts readable without converting alternatives into semantic slots", async () => {
  const f = family("accurate"),
    old = legacyRun([f]);
  old.questions[0].answers.noun = "accuracy";
  await saveRun(old);
  const loaded = await loadRun(old.id);
  expect(loaded.questions[0].slots).toBeUndefined();
  expect(loaded.questions[0].answers.noun).toBe("accuracy");
  expect(resumeRun(old).questions[0].verbGiven).toBe(true);
  expect((await loadWordFamilies()).families).toEqual([]);
});
it("rejects C1 and unapproved injected variants on the server contract and client rendering gate", () => {
  const task = planContext([family("accurate")], {
    count: 5,
    source: "all",
    difficulty: "B2",
    target: "adverb",
  })[0];
  expect(
    contextRequestSchema.safeParse({ tasks: [task], avoid: [] }).success,
  ).toBe(true);
  expect(
    contextRequestSchema.safeParse({
      tasks: [{ ...task, difficulty: "C1" }],
      avoid: [],
    }).success,
  ).toBe(false);
  expect(
    contextRequestSchema.safeParse({
      tasks: [{ ...task, correct_answer: "sophisticatedly" }],
      avoid: [],
    }).success,
  ).toBe(false);
  expect(
    contextRequestSchema.safeParse({
      tasks: [{ ...task, variant_id: "invented" }],
      avoid: [],
    }).success,
  ).toBe(false);
  const q = {
    word_family_id: task.family.id,
    target_pos: task.target_pos,
    variant_id: task.variant_id,
    correct_answer: task.correct_answer,
    options: task.options,
    sentence: "Please check the figures _____ before the meeting.",
    explanation_vi: "Cần trạng từ để bổ nghĩa cho hành động kiểm tra số liệu.",
    translation_vi: "Hãy kiểm tra số liệu chính xác trước cuộc họp.",
  };
  expect(validateContextQuestion(q, task)).toEqual(q);
  expect(() =>
    validateContextQuestion({ ...q, correct_answer: "accurateness" }, task),
  ).toThrow();
  expect(() =>
    validateContextQuestion({ ...q, variant_id: "wrong-sense" }, task),
  ).toThrow();
  expect(
    cachedContextSchema.safeParse({
      id: "old",
      revision: 1,
      family: task.family,
      difficulty: "C1",
      question: { ...q, variant_id: undefined },
      createdAt: 1,
    }).success,
  ).toBe(true);
});
it("uses B1-only forms when requested, exposes no C1 planning and never generates missing derivatives", () => {
  const f = family("annoy");
  const tasks = planContext([f], {
    count: 5,
    source: "all",
    difficulty: "B1",
    target: "all",
  });
  expect(
    tasks.every((t) =>
      approvedVariants(t.family).every((v) => v.cefr === "B1"),
    ),
  ).toBe(true);
  expect(() =>
    planContext([f], {
      count: 5,
      source: "all",
      difficulty: "C1",
      target: "all",
    }),
  ).toThrow();
  const unknown = { ...f, data: { ...f.data, noun: ["annoyance"] } };
  expect(approvedFamily(unknown)?.data.noun).toEqual([]);
});

it("keeps distinct related nouns and different verb derivatives in separate semantic slots", () => {
  for (const [root, part] of [
    ["calculate", "noun"],
    ["fold", "verb"],
  ] as const) {
    const run = createRun([family(root)], 10, "all"),
      q = run.questions[0];
    const slots = q.slots!.filter((s) => s.part === part);
    expect(slots).toHaveLength(2);
    expect(slots[0].accepted[0]).not.toBe(slots[1].accepted[0]);
    q.variantAnswers = {
      [slots[0].id]: slots[1].accepted[0],
      [slots[1].id]: slots[0].accepted[0],
    };
    expect(
      grade(q)
        .filter((r) => r.part === part)
        .every((r) => !r.correct),
    ).toBe(true);
  }
});

it("retains imported word-class weaknesses for local Recall", () => {
  const f = family("analyse");
  f.data.noun = ["analysis"];
  expect(
    practiceIncorrectIds(
      [f],
      [
        {
          scope: "practical-b2-v1",
          familyId: f.id,
          incorrect: ["noun"],
          updatedAt: 1,
        },
      ],
    ).size,
  ).toBe(1);
  expect(
    practiceIncorrectIds(
      [f],
      [
        {
          scope: "practical-b2-v1",
          familyId: f.id,
          incorrect: ["verb"],
          updatedAt: 1,
        },
      ],
    ).has(f.id),
  ).toBe(true);
});

it("splits organization/organizer while retaining imported adjective/adverb inputs and repairing only unchecked drafts", async () => {
  const f = await saveFamily({
    meaning_vi: "Sự tổ chức",
    noun: ["organization", "organizer"],
    adjective: ["organized"],
    adverb: ["organizationally"],
    verb: ["organize"],
  });
  const run = createRun([f], 10, "all"),
    q = run.questions[0];
  expect(
    q.slots!.filter((s) => s.part === "noun").map((s) => s.meaning_vi),
  ).toEqual(["sự tổ chức", "người tổ chức"]);
  expect(q.slots!.find((s) => s.part === "adjective")).toMatchObject({
    id: "scope-adjective-organised",
    accepted: ["organized"],
    meaning_vi: "có tổ chức / ngăn nắp",
  });
  expect(q.slots!.find((s) => s.part === "adjective")?.cefr).toBe("B2");
  expect(q.slots!.find((s) => s.part === "adverb")).toBeUndefined();
  q.slots = q.slots!.filter((s) => s.part === "noun");
  q.variantAnswers = { "organize-n-1": "my original answer" };
  await saveRun(run);
  const resumed = await loadRun(run.id);
  expect(resumed.questions[0].slots!.some((s) => s.part === "adjective")).toBe(
    true,
  );
  expect(resumed.questions[0].variantAnswers).toEqual(q.variantAnswers);
  q.checked = true;
  await saveRun(run);
  expect((await loadRun(run.id)).questions[0].slots).toEqual(q.slots);
});
