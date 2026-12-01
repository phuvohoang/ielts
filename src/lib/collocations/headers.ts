/** Exact paired column labels only: never reject a real phrase by a substring. */
const label = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[\s_]+/g, " ")
    .trim()
    .replace(/:$/, "");
const english = new Set([
  "collocation",
  "collocations",
  "english",
  "english collocation",
  "english collocations",
  "tieng anh",
  "cum tieng anh",
  "en",
]);
const vietnamese = new Set([
  "nghia",
  "nghia tieng viet",
  "tieng viet",
  "vietnamese",
  "vietnamese meaning",
  "meaning",
  "meaning vi",
  "vi",
]);
export const isHeaderPair = (a: string, b: string) =>
  (english.has(label(a)) && vietnamese.has(label(b))) ||
  (vietnamese.has(label(a)) && english.has(label(b)));
export const isHeaderEntry = (item: {
  meaning_vi: string;
  english: string[];
}) =>
  item.english.length === 1 && isHeaderPair(item.meaning_vi, item.english[0]);
