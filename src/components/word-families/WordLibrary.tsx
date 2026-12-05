import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "../astryx/typography";
import { useEffect, useMemo, useRef, useState } from "react";
import { PracticePanel } from "../practice/PracticePanel";
import { Button } from "../ui/button";
import { NativeSelect } from "../ui/native-select";
import { Input } from "../ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Alert, AlertDescription } from "../astryx/feedback";
import { Badge } from "../astryx/feedback";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { FileInput } from "@astryxdesign/core/FileInput";
import {
  parts,
  labels,
  familyInputSchema,
  type Family,
  type FamilyInput,
  type Selection,
  selectedFamilies,
  normalize,
} from "../../lib/word-families/model";
import {
  parseImport,
  previewImport,
  toCsv,
  type ImportRows,
} from "../../lib/word-families/import";
import {
  saveFamily,
  deleteFamily,
  importFamilies,
  setFamilySelection,
  clearFamilySelection,
} from "../../lib/word-families/storage";
import {
  approvedImport,
  vocabularySource,
  partMeanings,
  practiceVariants,
} from "../../lib/word-families/vocabulary";
const empty = {
  meaning_vi: "",
  noun: "",
  adjective: "",
  adverb: "",
  verb: "",
};
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(
    new Blob([text], {
      type,
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
export function WordLibrary({
  families,
  selections,
  practiceSelected,
  reload,
}: {
  families: Family[];
  selections: Selection[];
  practiceSelected: () => void;
  reload: () => Promise<void>;
}) {
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(0),
    [editor, setEditor] = useState<{
      id?: string;
      fields: typeof empty;
      nounMeanings?: Record<string, string>;
      formMeanings?: Family["formMeanings"];
    }>(),
    [deleting, setDeleting] = useState<Family>(),
    [rows, setRows] = useState<ImportRows>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const meaningInput = useRef<HTMLInputElement>(null);
  const [editorRequest, setEditorRequest] = useState(0);
  function openEditor(next: NonNullable<typeof editor>) {
    setEditor(next);
    setError("");
    setEditorRequest((n) => n + 1);
  }
  useEffect(() => {
    if (!editorRequest) return;
    meaningInput.current?.scrollIntoView({
      block: "center",
      behavior: "instant",
    });
    meaningInput.current?.focus({
      preventScroll: true,
    });
  }, [editorRequest]);
  const preview = useMemo(
    () =>
      rows
        ? previewImport(
            rows,
            families.map((f) => f.data),
          )
        : [],
    [rows, families],
  );
  const [selectionFilter, setSelectionFilter] = useState("all");
  const [pendingSelection, setPendingSelection] = useState<Set<string>>();
  const selectedIds =
    pendingSelection ??
    new Set(selectedFamilies(families, selections).map((f) => f.id));
  const selectAll = useRef<HTMLInputElement>(null);
  const filtered = families.filter(
    (f) =>
      (selectionFilter === "all" ||
        (selectionFilter === "selected"
          ? selectedIds.has(f.id)
          : !selectedIds.has(f.id))) &&
      fold(
        [f.data.meaning_vi, ...parts.flatMap((p) => f.data[p])].join(" "),
      ).includes(fold(search.trim())),
  );
  const filteredSelected = filtered.filter((f) => selectedIds.has(f.id)).length;
  useEffect(() => {
    if (selectAll.current)
      selectAll.current.indeterminate =
        filteredSelected > 0 && filteredSelected < filtered.length;
  }, [filteredSelected, filtered.length]);
  const pages = Math.max(1, Math.ceil(filtered.length / 25)),
    currentPage = Math.min(page, pages - 1);
  async function action(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa lưu được. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }
  async function selectWords(ids: string[], selected: boolean) {
    if (busy) return;
    const next = new Set(selectedIds);
    for (const id of ids) {
      if (selected) next.add(id);
      else next.delete(id);
    }
    setPendingSelection(next);
    try {
      await action(() => setFamilySelection(ids, selected));
    } finally {
      setPendingSelection(undefined);
    }
  }
  async function clearSelection() {
    if (busy) return;
    setPendingSelection(new Set());
    try {
      await action(clearFamilySelection);
    } finally {
      setPendingSelection(undefined);
    }
  }
  async function readFile(file?: File) {
    if (!file) return;
    setRows(undefined);
    setNotice("");
    await action(async () => {
      if (file.size > 2 * 1024 * 1024) throw Error("File tối đa 2 MB.");
      const format = file.name.toLowerCase().endsWith(".csv")
        ? "csv"
        : file.name.toLowerCase().endsWith(".json")
          ? "json"
          : undefined;
      if (!format) throw Error("Chọn file .json hoặc .csv.");
      setRows(parseImport(await file.text(), format));
    });
  }
  return (
    <VStack className="flex min-w-0 flex-col" gap={6}>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {error}
            <Text as="p">
              Sửa dữ liệu rồi thực hiện lại thao tác, hoặc tải lại thư viện.
            </Text>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void action(reload)}
            >
              Thử lại
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {notice && (
        <Text role="status" as="p">
          {notice}
        </Text>
      )}
      {busy && (
        <Text role="status" as="p">
          Đang xử lý dữ liệu…
        </Text>
      )}
      {editor && (
        <PracticePanel
          title={editor.id ? "Sửa word family" : "Thêm word family"}
          description="Nhiều đáp án: ngăn cách bằng |. Để trống dạng từ không có; không tự tạo dạng từ."
        >
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void action(async () => {
                const data = familyInputSchema.parse({
                  ...editor.fields,
                  ...Object.fromEntries(
                    parts.map((p) => [
                      p,
                      editor.fields[p]
                        .split("|")
                        .map((v) => v.trim())
                        .filter(Boolean),
                    ]),
                  ),
                });
                await saveFamily(
                  data,
                  editor.id,
                  editor.nounMeanings,
                  editor.formMeanings,
                );
                setEditor(undefined);
                setNotice("Đã lưu word family.");
              });
            }}
          >
            <VStack className="flex flex-col" gap={2}>
              Nghĩa tiếng Việt
              <Input
                ref={meaningInput}
                required
                maxLength={500}
                value={editor.fields.meaning_vi}
                onChange={(e) =>
                  setEditor({
                    ...editor,
                    fields: {
                      ...editor.fields,
                      meaning_vi: e.target.value,
                    },
                  })
                }
                disabled={busy}
                aria-label={"Ngh\u0129a ti\u1EBFng Vi\u1EC7t"}
              />
            </VStack>
            <Grid className="grid sm:grid-cols-2" gap={4}>
              {parts.map((p) => (
                <VStack key={p} className="flex flex-col" gap={2}>
                  {labels[p]}
                  <Input
                    value={editor.fields[p]}
                    maxLength={3600}
                    disabled={busy}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        fields: {
                          ...editor.fields,
                          [p]: e.target.value,
                        },
                      })
                    }
                    aria-label={labels[p]}
                  />
                </VStack>
              ))}
            </Grid>
            {parts.map(
              (part) =>
                editor.fields[part].split("|").filter((v) => v.trim()).length >
                  0 && (
                  <VStack key={part} gap={3}>
                    <Text as="p">Nghĩa riêng của từng {labels[part]}</Text>
                    <Text as="p">
                      Mỗi nghĩa khác nhau có một ô luyện. Các cách viết cùng
                      nghĩa dùng chung nghĩa tiếng Việt; không tự tạo dạng từ
                      còn thiếu.
                    </Text>
                    {editor.fields[part]
                      .split("|")
                      .map((word) => word.trim())
                      .filter(Boolean)
                      .map((word) => {
                        const normalized = normalize(word);
                        const family = {
                          id: editor.id ?? "editor",
                          updatedAt: 0,
                          data: {
                            meaning_vi: editor.fields.meaning_vi,
                            ...Object.fromEntries(
                              parts.map((p) => [
                                p,
                                editor.fields[p]
                                  .split("|")
                                  .map((w) => w.trim())
                                  .filter(Boolean),
                              ]),
                            ),
                          } as FamilyInput,
                          nounMeanings: editor.nounMeanings,
                          formMeanings: editor.formMeanings,
                        };
                        const suggested =
                          partMeanings(family, part)[normalized] ?? "";
                        const custom =
                          part === "noun"
                            ? editor.nounMeanings?.[normalized]
                            : editor.formMeanings?.[part]?.[normalized];
                        return (
                          <VStack key={normalized} gap={2}>
                            <Text as="p">{word}</Text>
                            <Input
                              aria-label={`Nghĩa ${labels[part]}: ${word}`}
                              maxLength={500}
                              disabled={busy}
                              value={
                                typeof custom === "string" ? custom : suggested
                              }
                              onChange={(e) =>
                                setEditor(
                                  part === "noun"
                                    ? {
                                        ...editor,
                                        nounMeanings: {
                                          ...editor.nounMeanings,
                                          [normalized]: e.target.value,
                                        },
                                      }
                                    : {
                                        ...editor,
                                        formMeanings: {
                                          ...editor.formMeanings,
                                          [part]: {
                                            ...editor.formMeanings?.[part],
                                            [normalized]: e.target.value,
                                          },
                                        },
                                      },
                                )
                              }
                            />
                          </VStack>
                        );
                      })}
                  </VStack>
                ),
            )}
            <HStack className="flex" gap={2}>
              <Button type="submit" size="sm" disabled={busy}>
                Lưu word family
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setEditor(undefined)}
              >
                Hủy chỉnh sửa
              </Button>
            </HStack>
          </form>
        </PracticePanel>
      )}
      <PracticePanel
        title="Word Library"
        description={`${families.length} word families · ${families.filter((f) => practiceVariants(f).length).length} mục phù hợp bộ luyện tối đa B2 · Dữ liệu lưu trên thiết bị này và có trong Sao lưu & cài đặt.`}
      >
        <Text as="p">
          Bài Recall chỉ luyện dạng từ thông dụng đã được duyệt tối đa B2, gồm
          cả từ nền tảng A1–A2. Từ nâng cao hoặc chưa rõ mức vẫn giữ trong thư
          viện nhưng không đưa vào bài mới. Nghĩa tiếng Việt không phải là căn
          cứ xác nhận CEFR. Bộ gợi ý không tự thêm từ vào thư viện.
        </Text>
        <Text as="p">
          <a href={vocabularySource.url} target="_blank" rel="noreferrer">
            Nguồn CEFR: British Council Word Family Framework
          </a>
        </Text>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setRows(parseImport(JSON.stringify(approvedImport()), "json"));
            setNotice(
              "Xem trước bộ từ thông dụng. Chỉ lưu khi xác nhận; mục trùng được ghi đè theo quy tắc hiện tại.",
            );
          }}
        >
          Xem trước bộ từ thông dụng tối đa B2
        </Button>
        <HStack className="flex flex-wrap" gap={2}>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() =>
              openEditor({
                fields: {
                  ...empty,
                },
              })
            }
          >
            Thêm word family
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              download(
                "word-families-template.json",
                JSON.stringify(
                  [
                    {
                      meaning_vi: "",
                      noun: [],
                      adjective: [],
                      adverb: [],
                      verb: [],
                    },
                  ],
                  null,
                  2,
                ),
                "application/json",
              )
            }
          >
            Tải mẫu JSON
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              download(
                "word-families-template.csv",
                "meaning_vi,noun,adjective,adverb,verb\r\n,,,,",
                "text/csv;charset=utf-8",
              )
            }
          >
            Tải mẫu CSV
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!families.length}
            onClick={() =>
              download(
                "word-families.json",
                JSON.stringify(
                  families.map((f) => f.data),
                  null,
                  2,
                ),
                "application/json",
              )
            }
          >
            Xuất JSON
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!families.length}
            onClick={() =>
              download(
                "word-families.csv",
                toCsv(families.map((f) => f.data)),
                "text/csv;charset=utf-8",
              )
            }
          >
            Xuất CSV
          </Button>
        </HStack>
        <VStack className="flex flex-col" gap={2}>
          Nhập JSON hoặc CSV
          <FileInput
            label="Nhập JSON hoặc CSV"
            isLabelHidden
            value={null}
            accept=".json,.csv,application/json,text/csv"
            isDisabled={busy}
            onChange={(selected) =>
              void readFile(
                Array.isArray(selected) ? selected[0] : (selected ?? undefined),
              )
            }
          />
        </VStack>
        <Text className="text-muted-foreground" as="p">
          CSV dùng năm cột meaning_vi, noun, adjective, adverb, verb; các đáp án
          trong một ô ngăn bằng |. Các mục trùng nghĩa hoặc trùng toàn bộ dạng
          từ sẽ được ghi đè sau khi bạn duyệt bản xem trước. Các mục khác vẫn
          được giữ.
        </Text>
        <VStack className="flex flex-col" gap={2}>
          Tìm từ hoặc nghĩa tiếng Việt
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            aria-label={
              "T\xECm t\u1EEB ho\u1EB7c ngh\u0129a ti\u1EBFng Vi\u1EC7t"
            }
          />
        </VStack>
        <HStack className="flex flex-wrap items-center" gap={3}>
          <VStack className="flex flex-col" gap={2}>
            Hiển thị
            <NativeSelect
              aria-label="Library selection filter"
              size="sm"
              value={selectionFilter}
              onChange={(e) => {
                setSelectionFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">All words</option>
              <option value="selected">Selected words</option>
              <option value="unselected">Unselected words</option>
            </NativeSelect>
          </VStack>
          <Text role="status" as="p">
            {selectedIds.size} word families đã chọn
          </Text>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || !selectedIds.size}
            onClick={() => void clearSelection()}
          >
            Clear selection
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || !selectedIds.size}
            onClick={practiceSelected}
          >
            Practice selected words ({selectedIds.size})
          </Button>
        </HStack>
        {!families.length ? (
          <VStack>
            <Text as="p">
              Thư viện trống. Nhập file của bạn hoặc thêm word family đầu tiên.
            </Text>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                openEditor({
                  fields: {
                    ...empty,
                  },
                })
              }
            >
              Thêm từ đầu tiên
            </Button>
          </VStack>
        ) : !filtered.length ? (
          <VStack>
            <Text as="p">Không tìm thấy kết quả.</Text>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch("");
                setSelectionFilter("all");
              }}
            >
              Xóa tìm kiếm
            </Button>
          </VStack>
        ) : (
          <>
            <Table aria-label="Word Library">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Input
                      ref={selectAll}
                      type="checkbox"
                      indeterminate={
                        filteredSelected > 0 &&
                        filteredSelected < filtered.length
                      }
                      className="accent-primary"
                      aria-label="Select all filtered words"
                      aria-checked={
                        filteredSelected > 0 &&
                        filteredSelected < filtered.length
                          ? "mixed"
                          : filtered.length > 0 &&
                            filteredSelected === filtered.length
                      }
                      checked={
                        filtered.length > 0 &&
                        filteredSelected === filtered.length
                      }
                      disabled={busy || !filtered.length}
                      onChange={(e) => {
                        const checked = e.currentTarget.checked;
                        void selectWords(
                          filtered.map((f) => f.id),
                          checked,
                        );
                      }}
                    />
                  </TableHead>
                  <TableHead>Nghĩa tiếng Việt</TableHead>
                  {parts.map((p) => (
                    <TableHead key={p}>{labels[p]}</TableHead>
                  ))}
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered
                  .slice(currentPage * 25, currentPage * 25 + 25)
                  .map((f) => (
                    <TableRow
                      key={f.id}
                      data-state={
                        selectedIds.has(f.id) ? "selected" : undefined
                      }
                    >
                      <TableCell>
                        <Input
                          type="checkbox"
                          className="accent-primary"
                          aria-label={`Select ${f.data.meaning_vi}`}
                          checked={selectedIds.has(f.id)}
                          disabled={busy}
                          onChange={(e) => {
                            const checked = e.currentTarget.checked;
                            void selectWords([f.id], checked);
                          }}
                        />
                      </TableCell>
                      <TableCell className="whitespace-normal break-words">
                        {f.data.meaning_vi}
                      </TableCell>
                      {parts.map((p) => (
                        <TableCell
                          key={p}
                          className="whitespace-normal break-words"
                          lang="en"
                        >
                          {f.data[p].join(" / ") || "—"}
                        </TableCell>
                      ))}
                      <TableCell>
                        <HStack className="flex" gap={2}>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            aria-label={`Sửa ${f.data.meaning_vi}`}
                            onClick={() =>
                              openEditor({
                                id: f.id,
                                nounMeanings: f.nounMeanings,
                                formMeanings: f.formMeanings,
                                fields: {
                                  meaning_vi: f.data.meaning_vi,
                                  ...Object.fromEntries(
                                    parts.map((p) => [
                                      p,
                                      f.data[p].join(" | "),
                                    ]),
                                  ),
                                } as typeof empty,
                              })
                            }
                          >
                            Sửa
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            aria-label={`Xóa ${f.data.meaning_vi}`}
                            onClick={() => setDeleting(f)}
                          >
                            Xóa
                          </Button>
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
            <HStack className="flex flex-wrap items-center" gap={3}>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                Trang trước
              </Button>
              <Text type="inherit">
                Trang {currentPage + 1}/{pages} · {filtered.length} kết quả
              </Text>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentPage + 1 >= pages}
                onClick={() => setPage(currentPage + 1)}
              >
                Trang sau
              </Button>
            </HStack>
          </>
        )}
      </PracticePanel>
      {rows && (
        <PracticePanel
          title="Xem trước dữ liệu nhập"
          description={`${preview.filter((r) => r.data && !r.duplicate).length} mục mới · ${preview.filter((r) => r.duplicate).length} lượt ghi đè · ${preview.filter((r) => r.error).length} dòng lỗi. Chưa có dữ liệu nào được lưu.`}
        >
          <Text as="p">
            Chỉ xác nhận khi file không còn dòng lỗi. Mục trùng được thay toàn
            bộ nghĩa và dạng từ, giữ ID và lựa chọn. Nếu file có nhiều dòng
            trùng, dòng sau ghi đè dòng trước. Các mục khác và lịch sử luyện giữ
            nguyên.
          </Text>
          <Table aria-label="Xem trước nhập">
            <TableHeader>
              <TableRow>
                <TableHead>Dòng</TableHead>
                <TableHead>Nghĩa tiếng Việt</TableHead>
                {parts.map((p) => (
                  <TableHead key={p}>{labels[p]}</TableHead>
                ))}
                <TableHead>Kiểm tra</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.slice(0, 100).map((row) => (
                <TableRow key={row.row}>
                  <TableCell>{row.row}</TableCell>
                  <TableCell>{row.data?.meaning_vi || "—"}</TableCell>
                  {parts.map((p) => (
                    <TableCell key={p}>
                      {row.data?.[p].join(" / ") || "—"}
                    </TableCell>
                  ))}
                  <TableCell>
                    {row.error ? (
                      <Text type="inherit">{row.error}</Text>
                    ) : (
                      <Badge
                        variant={
                          row.duplicate ? "warning-light" : "success-light"
                        }
                      >
                        {row.duplicate ? "Ghi đè" : "Hợp lệ"}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {preview.length > 100 && (
            <Text as="p">
              Hiển thị 100 dòng đầu; toàn bộ {preview.length} dòng đã được kiểm
              tra.
            </Text>
          )}
          <HStack className="flex" gap={2}>
            <Button
              type="button"
              size="sm"
              disabled={
                busy ||
                preview.some((r) => r.error) ||
                !preview.some((r) => r.data)
              }
              onClick={() =>
                void action(async () => {
                  const result = await importFamilies(
                    preview.flatMap((r) => (r.data ? [r.data] : [])),
                  );
                  setNotice(
                    `Đã thêm ${result.added} mục mới; ${result.updated} lượt ghi đè. Các mục khác được giữ nguyên.`,
                  );
                  setRows(undefined);
                })
              }
            >
              Xác nhận nhập
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setRows(undefined)}
            >
              Hủy nhập
            </Button>
          </HStack>
        </PracticePanel>
      )}
      <AlertDialog
        isOpen={!!deleting}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(undefined);
        }}
        title="Xóa word family?"
        description={`${deleting?.data.meaning_vi ?? ""}. Mục này sẽ rời thư viện và danh sách điểm yếu; lịch sử các phiên cũ vẫn giữ nguyên.`}
        actionLabel="Xác nhận xóa"
        cancelLabel="Hủy"
        isActionLoading={busy}
        onAction={() =>
          action(async () => {
            await deleteFamily(deleting!.id);
            setDeleting(undefined);
            setNotice("Đã xóa word family.");
          })
        }
      />
    </VStack>
  );
}
