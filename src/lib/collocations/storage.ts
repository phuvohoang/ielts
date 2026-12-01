import { isHeaderEntry } from "./headers";
import { previewPaste } from "./import";
import { db } from "../db";
import {
  collocationInputSchema,
  collocationSchema,
  collocationRunSchema,
  normalize,
  type CollocationRun,
  withoutHeaderQuestions,
} from "./model";
export async function loadCollocations() {
  const [items, runs] = await Promise.all([
    db.collocations.toArray(),
    db.collocationRuns.toArray(),
  ]);
  const ignoredHeaders = new Set(
    [...items, ...runs.flatMap((run) => run.items)]
      .filter(isHeaderEntry)
      .map((item) => item.id),
  ).size;
  return {
    ignoredHeaders,
    items: items
      .filter((item) => !isHeaderEntry(item))
      .sort((a, b) => b.updatedAt - a.updatedAt),
    runs: runs
      .flatMap((run) => {
        const cleaned = withoutHeaderQuestions(run);
        return cleaned ? [cleaned] : [];
      })
      .sort((a, b) => b.updatedAt - a.updatedAt),
  };
}
export async function saveCollocation(input: unknown, id?: string) {
  const parsed = collocationInputSchema.safeParse(input);
  if (!parsed.success)
    throw Error(
      "Nhập nghĩa tiếng Việt và 1–20 đáp án tiếng Anh, mỗi mục tối đa 500 ký tự.",
    );
  const valid = parsed.data;
  if (isHeaderEntry(valid))
    throw Error("Đây là dòng tiêu đề cột, không phải một collocation.");
  return db.transaction("rw", db.collocations, async () => {
    if (id && !(await db.collocations.get(id)))
      throw Error("Mục này đã bị xóa. Hãy tải lại thư viện.");
    const items = await db.collocations.toArray();
    if (
      items.some(
        (item) =>
          item.id !== id &&
          !isHeaderEntry(item) &&
          normalize(item.meaning_vi) === normalize(valid.meaning_vi),
      )
    )
      throw Error(
        "Nghĩa tiếng Việt đã có. Hãy sửa mục hiện tại hoặc dùng nghĩa cụ thể hơn.",
      );
    const item = collocationSchema.parse({
      ...valid,
      id: id ?? crypto.randomUUID(),
      updatedAt: Date.now(),
    });
    await db.collocations.put(item);
    return item;
  });
}
export const saveCollocationRun = (run: CollocationRun) =>
  db.collocationRuns.put(collocationRunSchema.parse(run));

/** Recheck against current storage and commit the reviewed batch atomically. */
export async function importCollocations(
  text: string,
  order: import("./import").Order,
) {
  return db.transaction("rw", db.collocations, async () => {
    const current = await db.collocations.toArray();
    const rows = previewPaste(text, current, order).filter(
      (row) => row.action !== "header",
    );
    if (!rows.length || rows.some((row) => row.error))
      throw Error("Hãy sửa các dòng báo lỗi trước khi nhập.");
    const byMeaning = new Map(
      current
        .filter((item) => !isHeaderEntry(item))
        .map((item) => [normalize(item.meaning_vi), item]),
    );
    const changed = rows
      .filter((row) => row.action !== "duplicate")
      .map((row) =>
        collocationSchema.parse({
          meaning_vi: row.meaning_vi,
          english: row.english,
          id:
            byMeaning.get(normalize(row.meaning_vi))?.id ?? crypto.randomUUID(),
          updatedAt: Date.now(),
        }),
      );
    await db.collocations.bulkPut(changed);
    return { saved: changed.length, skipped: rows.length - changed.length };
  });
}
