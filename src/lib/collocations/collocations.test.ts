import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db, exportBackup, importBackup } from "../db";
import { collocationInputSchema, createRun, isCorrect, score } from "./model";
import {
  loadCollocations,
  saveCollocation,
  saveCollocationRun,
} from "./storage";
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});
it("validates entries, alternatives and exact grading without accepting misspellings", () => {
  expect(
    collocationInputSchema.safeParse({ meaning_vi: " ", english: [] }).success,
  ).toBe(false);
  const item = collocationInputSchema.parse({
    meaning_vi: " Quyết định ",
    english: ["make a decision", "MAKE A DECISION", "reach a decision"],
  });
  expect(item.english).toHaveLength(2);
  expect(isCorrect("  REACH   a decision  ", item.english)).toBe(true);
  expect(isCorrect("make decision", item.english)).toBe(false);
  expect(isCorrect("make a decison", item.english)).toBe(false);
  expect(isCorrect("", item.english)).toBe(false);
});
it("saves, edits stable IDs, rejects duplicates and preserves snapshots when deleting", async () => {
  const item = await saveCollocation({
    meaning_vi: "đưa ra quyết định",
    english: ["make a decision"],
  });
  await expect(
    saveCollocation({
      meaning_vi: " ĐƯA RA QUYẾT ĐỊNH ",
      english: ["reach a decision"],
    }),
  ).rejects.toThrow("đã có");
  const run = createRun([item], 10);
  await saveCollocationRun(run);
  const changed = await saveCollocation(
    { meaning_vi: item.meaning_vi, english: ["reach a decision"] },
    item.id,
  );
  expect(changed.id).toBe(item.id);
  await db.collocations.delete(item.id);
  expect((await loadCollocations()).items).toHaveLength(0);
  expect((await db.collocationRuns.get(run.id))!.items[0].english).toEqual([
    "make a decision",
  ]);
});
it("caps shuffled practice without duplicate questions and scores only checked answers", async () => {
  const items = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      saveCollocation({ meaning_vi: `Nghĩa ${i}`, english: [`phrase ${i}`] }),
    ),
  );
  const run = createRun(items, 50);
  expect(run.items).toHaveLength(12);
  expect(new Set(run.items.map((i) => i.id)).size).toBe(12);
  expect(createRun(items, 10).items).toHaveLength(10);
  expect(() => createRun([], 10)).toThrow();
  run.answers[0] = run.items[0].english[0];
  expect(score(run)).toBe(0);
  run.checked[0] = true;
  expect(score(run)).toBe(1);
});
it("round-trips drafts/library in backups, preserves them on an older restore, and rejects invalid runs atomically", async () => {
  const item = await saveCollocation({
    meaning_vi: "mưa to",
    english: ["heavy rain"],
  });
  const run = createRun([item], 10);
  run.answers[0] = "heavy";
  await saveCollocationRun(run);
  const backup = await exportBackup();
  await db.collocations.clear();
  await db.collocationRuns.clear();
  await importBackup(backup);
  expect(await exportBackup()).toEqual(backup);
  const old = {
    ...backup,
    collocations: undefined,
    collocationRuns: undefined,
  };
  await importBackup(old);
  expect((await loadCollocations()).runs[0].answers[0]).toBe("heavy");
  await expect(
    importBackup({ ...backup, collocationRuns: [{ ...run, index: 20 }] }),
  ).rejects.toThrow();
  expect((await loadCollocations()).items).toHaveLength(1);
  await expect(
    importBackup({ ...backup, collocationRuns: undefined }),
  ).rejects.toThrow();
});
