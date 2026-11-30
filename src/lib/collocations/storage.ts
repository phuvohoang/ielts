import { previewPaste } from "./import";
import { db } from "../db";
import {
  collocationInputSchema,
  collocationSchema,
  collocationRunSchema,
  normalize,
  type CollocationRun,
} from "./model";
export async function loadCollocations() {
  const [items, runs] = await Promise.all([
    db.collocations.toArray(),
    db.collocationRuns.toArray(),
  ]);
  return {
    items: items.sort((a, b) => b.updatedAt - a.updatedAt),
    runs: runs.sort((a, b) => b.updatedAt - a.updatedAt),
  };
}
export async function saveCollocation(input: unknown, id?: string) {
  const parsed = collocationInputSchema.safeParse(input);
  if (!parsed.success)
    throw Error(
      "Nhập nghĩa tiếng Việt và 1–20 đáp án tiếng Anh, mỗi mục tối đa 500 ký tự.",
    );
  const valid = parsed.data;
  return db.transaction("rw", db.collocations, async () => {
    if (id && !(await db.collocations.get(id)))
      throw Error("Mục này đã bị xóa. Hãy tải lại thư viện.");
    const items = await db.collocations.toArray();
    if (
      items.some(
        (item) =>
          item.id !== id &&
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
    const rows = previewPaste(text, current, order);
    if (!rows.length || rows.some((row) => row.error))
      throw Error("Hãy sửa các dòng báo lỗi trước khi nhập.");
    const byMeaning = new Map(
      current.map((item) => [normalize(item.meaning_vi), item]),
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
