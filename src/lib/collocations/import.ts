import { isHeaderPair, isHeaderEntry } from "./headers";
import { collocationInputSchema, normalize, type Collocation } from "./model";
export type Order = "auto" | "vi-en" | "en-vi";
export type PasteRow = {
  line: number;
  meaning_vi: string;
  english: string[];
  error?: string;
  action?: "add" | "update" | "duplicate" | "header";
};
const vietnamese =
  /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
/** Parse only explicit bilingual pairs; never translate or guess missing phrases. */
export function previewPaste(
  text: string,
  existing: Collocation[],
  order: Order = "en-vi",
): PasteRow[] {
  const lines = text.split(/\r?\n/);
  if (lines.length > 1000) throw Error("Mỗi lần dán tối đa 1.000 dòng.");
  const known = new Map(
    existing
      .filter((item) => !isHeaderEntry(item))
      .map((item) => [normalize(item.meaning_vi), item]),
  );
  const seen = new Set<string>();
  return lines.flatMap<PasteRow>((raw, line) => {
    const value = raw.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, "");
    if (!value) return [];
    // A tab takes precedence, so punctuation in a spreadsheet cell stays intact.
    const separator = value.includes("\t") ? /\t+/ : /=>|=|;|:|\s+[–—-]\s+/;
    const pair = value.split(separator);
    if (pair.length !== 2)
      return [
        {
          line: line + 1,
          meaning_vi: value,
          english: [],
          error:
            "Cần đúng hai cột Anh–Việt. Dùng tab, =, : hoặc dấu - có khoảng trắng.",
        },
      ];
    if (isHeaderPair(pair[0], pair[1]))
      return [
        {
          line: line + 1,
          meaning_vi: pair[1].trim(),
          english: [pair[0].trim()],
          action: "header",
        },
      ];
    let [vi, en] = pair.map((part) => part.trim());
    if (
      order === "en-vi" ||
      (order === "auto" && !(vietnamese.test(vi) && !vietnamese.test(en)))
    )
      [vi, en] = [en, vi];
    const parsed = collocationInputSchema.safeParse({
      meaning_vi: vi,
      english: en.split("|").map((v) => v.trim()),
    });
    if (!parsed.success)
      return [
        {
          line: line + 1,
          meaning_vi: vi,
          english: [],
          error:
            "Thiếu nội dung hoặc vượt giới hạn: 500 ký tự mỗi mục, tối đa 20 đáp án.",
        },
      ];
    const item = parsed.data,
      key = normalize(item.meaning_vi);
    if (seen.has(key))
      return [
        {
          line: line + 1,
          ...item,
          error:
            "Nghĩa tiếng Việt lặp trong phần dán. Gộp đáp án vào một dòng bằng dấu |.",
        },
      ];
    seen.add(key);
    const old = known.get(key);
    const same =
      old &&
      old.english.length === item.english.length &&
      old.english.every((v) =>
        item.english.some((e) => normalize(e) === normalize(v)),
      );
    return [
      {
        line: line + 1,
        ...item,
        action: same ? "duplicate" : old ? "update" : "add",
      },
    ];
  });
}
