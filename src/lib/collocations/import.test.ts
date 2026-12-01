import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db } from "../db";
import { previewPaste } from "./import";
import {
  importCollocations,
  saveCollocation,
  saveCollocationRun,
} from "./storage";
import { createRun } from "./model";
beforeEach(async () => {
  await db.collocations.clear();
  await db.collocationRuns.clear();
});
it("recognizes multiline, numbered pairs, spreadsheet tabs and reversed English-Vietnamese", () => {
  const rows = previewPaste(
    "1. mưa to = heavy rain\n• make a decision : đưa ra quyết định\n\ntập trung\tpay attention | focus\ntiết kiệm thời gian - save time",
    [],
    "auto",
  );
  expect(rows).toHaveLength(4);
  expect(rows.every((r) => !r.error)).toBe(true);
  expect(rows[1].english).toEqual(["make a decision"]);
  expect(rows[1].meaning_vi).toBe("đưa ra quyết định");
  expect(rows[2].english).toEqual(["pay attention", "focus"]);
  expect(previewPaste("heavy rain = mua to", [], "en-vi")[0].english).toEqual([
    "heavy rain",
  ]);
  expect(previewPaste("mua to = heavy rain", [], "vi-en")[0].meaning_vi).toBe(
    "mua to",
  );
});
it("reports missing, ambiguous, duplicate and oversized rows instead of guessing", () => {
  const rows = previewPaste(
    "mưa to\nmưa to = \nmưa to = heavy rain\nmưa to = torrential rain\na = b = c",
    [],
    "auto",
  );
  expect(rows.filter((r) => r.error)).toHaveLength(4);
  expect(
    previewPaste(`mưa to = ${"x".repeat(501)}`, [], "vi-en")[0].error,
  ).toBeTruthy();
  expect(() => previewPaste("\n".repeat(1001), [])).toThrow("1.000");
});
it("previews updates, skips identical pairs, preserves stable IDs/history and commits atomically", async () => {
  const old = await saveCollocation({
    meaning_vi: "mưa to",
    english: ["heavy rain"],
  });
  const other = await saveCollocation({
    meaning_vi: "ngủ ngon",
    english: ["sleep well"],
  });
  const run = createRun([old], 1);
  await saveCollocationRun(run);
  expect(previewPaste("MƯA TO = HEAVY RAIN", [old], "vi-en")[0].action).toBe(
    "duplicate",
  );
  const pasted =
    "mưa to = torrential rain\nđưa ra quyết định = make a decision";
  expect(previewPaste(pasted, [old], "vi-en").map((r) => r.action)).toEqual([
    "update",
    "add",
  ]);
  await expect(
    importCollocations(pasted + "\nbroken line", "auto"),
  ).rejects.toThrow();
  expect(await db.collocations.count()).toBe(2);
  expect((await db.collocations.get(old.id))!.english).toEqual(["heavy rain"]);
  expect(await importCollocations(pasted, "auto")).toEqual({
    saved: 2,
    skipped: 0,
  });
  expect((await db.collocations.get(old.id))!.english).toEqual([
    "torrential rain",
  ]);
  expect(await db.collocations.get(other.id)).toEqual(other);
  expect((await db.collocationRuns.get(run.id))!.items[0].english).toEqual([
    "heavy rain",
  ]);
  expect(await importCollocations(pasted, "auto")).toEqual({
    saved: 0,
    skipped: 2,
  });
});

it("defaults to English-left, including unaccented Vietnamese and alternatives", () => {
  const row = previewPaste(
    "make a decision | reach a decision = dua ra quyet dinh",
    [],
  )[0];
  expect(row.meaning_vi).toBe("dua ra quyet dinh");
  expect(row.english).toEqual(["make a decision", "reach a decision"]);
  expect(previewPaste("heavy rain = mua to", [], "auto")[0].english).toEqual([
    "heavy rain",
  ]);
});

it("skips paired table headers without rejecting real vocabulary", async () => {
  const rows = previewPaste(
    "Collocation\tNghĩa\nheavy rain\tmưa to\nEnglish = Vietnamese meaning",
    [],
  );
  expect(rows.map((row) => row.action)).toEqual(["header", "add", "header"]);
  expect(
    await importCollocations("Collocation\tNghĩa\nheavy rain\tmưa to", "en-vi"),
  ).toEqual({ saved: 1, skipped: 0 });
  expect(await db.collocations.count()).toBe(1);
  expect(
    previewPaste("meaning = ý nghĩa\ncollocation = cụm từ", []).every(
      (row) => row.action === "add",
    ),
  ).toBe(true);
  await expect(
    saveCollocation({ meaning_vi: "Nghĩa", english: ["Collocation"] }),
  ).rejects.toThrow("tiêu đề");
});

it("does not let a hidden legacy header block a legitimate word with the same meaning", async () => {
  const header = {
    id: "legacy-header",
    meaning_vi: "Nghĩa",
    english: ["Collocation"],
    updatedAt: 1,
  };
  await db.collocations.put(header);
  const word = await saveCollocation({
    meaning_vi: "Nghĩa",
    english: ["meaning"],
  });
  expect(previewPaste("meaning = Nghĩa", [word, header])[0].action).toBe(
    "duplicate",
  );
  await importCollocations("meaning | significance = Nghĩa", "en-vi");
  expect((await db.collocations.get(word.id))!.english).toEqual([
    "meaning",
    "significance",
  ]);
  expect(await db.collocations.get(header.id)).toEqual(header);
});
