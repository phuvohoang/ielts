import { BulkImport } from "./BulkImport";
import { useEffect, useRef, useState, useDeferredValue } from "react";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Text, Heading } from "../astryx/typography";
import { Alert, AlertDescription } from "../astryx/feedback";
import { PracticePanel, PracticeLoading } from "../practice/PracticePanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { NativeSelect } from "../ui/native-select";
import { Progress } from "../ui/progress";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "../ui/table";
import { db } from "../../lib/db";
import {
  createRun,
  isCorrect,
  normalize,
  score,
  type Collocation,
  type CollocationRun,
} from "../../lib/collocations/model";
import {
  loadCollocations,
  saveCollocation,
  saveCollocationRun,
} from "../../lib/collocations/storage";

type Data = Awaited<ReturnType<typeof loadCollocations>>;
export function Collocations() {
  const [data, setData] = useState<Data>();
  const [tab, setTab] = useState("library"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [meaning, setMeaning] = useState(""),
    [english, setEnglish] = useState(""),
    [editing, setEditing] = useState<string>();
  const [search, setSearch] = useState(""),
    [deleting, setDeleting] = useState<Collocation>();
  const [count, setCount] = useState("10"),
    [source, setSource] = useState("all"),
    [run, setRun] = useState<CollocationRun>();
  const singleEntry = useRef<HTMLDetailsElement>(null);
  const deferredSearch = useDeferredValue(search);
  const [saving, setSaving] = useState(0);
  const queue = useRef(Promise.resolve()),
    editor = useRef<HTMLInputElement>(null);
  async function reload() {
    const next = await loadCollocations();
    setData(next);
    return next;
  }
  useEffect(() => {
    let live = true;
    void loadCollocations()
      .then((next) => {
        if (!live) return;
        setData(next);
        const draft = next.runs.find((r) => !r.completed);
        if (draft) {
          setRun(draft);
          setTab("practice");
        }
      })
      .catch(() => {
        if (live)
          setError(
            "Chưa đọc được thư viện. Hãy tải lại trang; dữ liệu chưa bị xóa.",
          );
      });
    return () => {
      live = false;
    };
  }, []);
  async function action(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa lưu được. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }
  function persist(next: CollocationRun) {
    setRun(next);
    setSaving((n) => n + 1);
    queue.current = queue.current
      .then(async () => {
        await saveCollocationRun(next);
        await reload();
        setError("");
      })
      .catch(() =>
        setError("Chưa lưu được tiến độ. Giữ trang này mở và bấm Thử lưu lại."),
      )
      .finally(() => setSaving((n) => n - 1));
  }
  function edit(item: Collocation) {
    if (singleEntry.current) singleEntry.current.open = true;
    setEditing(item.id);
    setMeaning(item.meaning_vi);
    setEnglish(item.english.join(" | "));
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      editor.current?.focus({ preventScroll: true });
    });
  }
  const wrong = new Set<string>();
  const seen = new Set<string>();
  for (const previous of data?.runs ?? [])
    for (const [i, item] of previous.items.entries())
      if (previous.checked[i] && !seen.has(item.id)) {
        seen.add(item.id);
        if (!isCorrect(previous.answers[i], item.english)) wrong.add(item.id);
      }
  const available = (data?.items ?? []).filter(
    (item) => source === "all" || wrong.has(item.id),
  );
  const filtered = (data?.items ?? []).filter((item) =>
    normalize(`${item.meaning_vi} ${item.english.join(" ")}`).includes(
      normalize(deferredSearch),
    ),
  );
  const current = run?.items[run.index],
    checked = run?.checked[run.index] ?? false;
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>Collocations</Heading>
        <Text as="p" color="secondary">
          Lưu cụm từ Việt–Anh của bạn. Nhìn nghĩa tiếng Việt và tự nhớ cụm tiếng
          Anh.
        </Text>
      </VStack>
      {error && (
        <Alert role="alert" variant="destructive">
          <AlertDescription>
            {error}
            {run && (
              <Button
                type="button"
                variant="outline"
                disabled={saving > 0}
                onClick={() => persist(run)}
              >
                Thử lưu lại
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      {!!data?.ignoredHeaders && (
        <Text role="status">
          Đã bỏ qua dòng tiêu đề cột trong dữ liệu cũ. Dòng này không còn xuất
          hiện trong thư viện và bài luyện.
        </Text>
      )}
      {!data ? (
        <PracticeLoading title="Đang đọc Collocations">
          Khôi phục thư viện trên thiết bị…
        </PracticeLoading>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Collocations">
            <TabsTrigger value="library">Thư viện</TabsTrigger>
            <TabsTrigger value="practice">Luyện tập</TabsTrigger>
          </TabsList>
          <TabsContent value="library" forceMount>
            <details className="entry-disclosure">
              <summary>Nhập nhiều collocations</summary>
              <BulkImport items={data.items} reload={reload} />
            </details>
            <details ref={singleEntry} className="entry-disclosure">
              <summary>
                {editing ? "Đang sửa collocation" : "Thêm một collocation"}
              </summary>
              <PracticePanel
                title={editing ? "Sửa collocation" : "Thêm collocation"}
                description="Có thể lưu nhiều đáp án tiếng Anh, ngăn cách bằng dấu |. Chỉ các đáp án đã lưu được chấp nhận."
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const answers = english
                      .split("|")
                      .map((v) => v.trim())
                      .filter(Boolean);
                    if (!meaning.trim() || !answers.length) {
                      setError(
                        "Hãy nhập cả nghĩa tiếng Việt và cụm tiếng Anh.",
                      );
                      return;
                    }
                    void action(async () => {
                      await saveCollocation(
                        { meaning_vi: meaning, english: answers },
                        editing,
                      );
                      setMeaning("");
                      setEnglish("");
                      setEditing(undefined);
                      await reload();
                    });
                  }}
                >
                  <VStack gap={3}>
                    <VStack gap={1}>
                      <Text>Cụm tiếng Anh</Text>
                      <Input
                        aria-label="Cụm tiếng Anh"
                        value={english}
                        maxLength={10000}
                        required
                        disabled={busy}
                        placeholder="Ví dụ: make a decision"
                        onChange={(e) => setEnglish(e.target.value)}
                      />
                    </VStack>
                    <VStack gap={1}>
                      <Text>Nghĩa tiếng Việt</Text>
                      <Input
                        ref={editor}
                        aria-label="Nghĩa tiếng Việt"
                        value={meaning}
                        maxLength={500}
                        required
                        disabled={busy}
                        onChange={(e) => setMeaning(e.target.value)}
                      />
                    </VStack>
                    <HStack gap={2} wrap="wrap">
                      <Button type="submit" disabled={busy}>
                        {editing ? "Lưu thay đổi" : "Thêm vào thư viện"}
                      </Button>
                      {editing && (
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => {
                            setEditing(undefined);
                            setMeaning("");
                            setEnglish("");
                          }}
                        >
                          Hủy sửa
                        </Button>
                      )}
                    </HStack>
                  </VStack>
                </form>
              </PracticePanel>
            </details>
            <PracticePanel
              title={`Thư viện · ${data.items.length} collocations`}
            >
              <Input
                aria-label="Tìm collocation"
                placeholder="Tìm theo tiếng Việt hoặc tiếng Anh"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {!filtered.length ? (
                <Text>
                  {data.items.length
                    ? "Không có kết quả phù hợp."
                    : "Chưa có collocation. Thêm cặp Việt–Anh đầu tiên ở trên."}
                </Text>
              ) : (
                <VStack className="overflow-x-auto">
                  <Table aria-label="Thư viện Collocations">
                    <TableHeader>
                      <TableRow>
                        <TableHead>English</TableHead>
                        <TableHead>Tiếng Việt</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell lang="en">
                            {item.english.join(" / ")}
                          </TableCell>
                          <TableCell>{item.meaning_vi}</TableCell>
                          <TableCell>
                            <HStack gap={2}>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                aria-label={`Sửa ${item.meaning_vi}`}
                                onClick={() => edit(item)}
                              >
                                Sửa
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={busy}
                                aria-label={`Xóa ${item.meaning_vi}`}
                                onClick={() => setDeleting(item)}
                              >
                                Xóa
                              </Button>
                            </HStack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </VStack>
              )}
            </PracticePanel>
          </TabsContent>
          <TabsContent value="practice" forceMount>
            {!run ? (
              <PracticePanel
                title="Thiết lập luyện tập"
                description="Câu hỏi lấy từ thư viện của bạn, xáo trộn và không lặp trong cùng phiên."
              >
                <VStack gap={1}>
                  <Text>Nguồn luyện</Text>
                  <NativeSelect
                    aria-label="Nguồn collocations"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  >
                    <option value="all">Tất cả ({data.items.length})</option>
                    <option value="incorrect">
                      Đã trả lời sai (
                      {data.items.filter((i) => wrong.has(i.id)).length})
                    </option>
                  </NativeSelect>
                </VStack>
                <VStack gap={1}>
                  <Text>Số câu</Text>
                  <NativeSelect
                    aria-label="Số câu collocations"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                  >
                    {["10", "20", "30", "50", "all"].map((n) => (
                      <option key={n} value={n}>
                        {n === "all" ? "Tất cả" : n}
                      </option>
                    ))}
                  </NativeSelect>
                </VStack>
                {!available.length ? (
                  <Text>
                    Chưa có cụm từ phù hợp. Thêm vào thư viện hoặc chọn nguồn
                    khác để luyện.
                  </Text>
                ) : (
                  count !== "all" &&
                  +count > available.length && (
                    <Text>
                      Bạn chọn {count} câu nhưng chỉ có {available.length} cụm
                      từ. Phiên này sẽ dùng toàn bộ {available.length} mục.
                    </Text>
                  )
                )}
                <Button
                  type="button"
                  disabled={!available.length || busy}
                  onClick={() =>
                    void action(async () => {
                      const next = createRun(
                        available,
                        count === "all" ? available.length : +count,
                      );
                      await saveCollocationRun(next);
                      setRun(next);
                      await reload();
                    })
                  }
                >
                  Bắt đầu luyện collocations
                </Button>
              </PracticePanel>
            ) : run.completed ? (
              <PracticePanel title="Kết quả Collocations">
                <Text weight="semibold">
                  {score(run)}/{run.items.length} điểm · Độ chính xác{" "}
                  {Math.round((score(run) / run.items.length) * 100)}%
                </Text>
                {run.items.map((item, i) => (
                  <VStack key={item.id} gap={1}>
                    <Text weight="semibold">{item.meaning_vi}</Text>
                    <Text
                      data-status={
                        isCorrect(run.answers[i], item.english)
                          ? "success"
                          : "error"
                      }
                      className="feedback-status"
                    >
                      {isCorrect(run.answers[i], item.english)
                        ? "Đúng"
                        : "Chưa đúng"}{" "}
                      · Bạn nhập: {run.answers[i] || "(bỏ trống)"}
                    </Text>
                    <Text lang="en">Đáp án: {item.english.join(" / ")}</Text>
                  </VStack>
                ))}
                <Button
                  type="button"
                  disabled={saving > 0}
                  onClick={() => setRun(undefined)}
                >
                  Luyện tiếp
                </Button>
              </PracticePanel>
            ) : (
              <PracticePanel title={`Câu ${run.index + 1}/${run.items.length}`}>
                <Progress
                  value={
                    (run.checked.filter(Boolean).length / run.items.length) *
                    100
                  }
                  aria-label="Tiến độ Collocations"
                />
                <Heading level={2}>{current!.meaning_vi}</Heading>
                <Text color="secondary">
                  Nhập cụm tiếng Anh tương ứng. Đáp án chỉ hiện sau khi kiểm
                  tra.
                </Text>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!checked && !saving)
                      persist({
                        ...run,
                        checked: run.checked.map((v, i) =>
                          i === run.index ? true : v,
                        ),
                        updatedAt: Date.now(),
                      });
                  }}
                >
                  <VStack gap={3}>
                    <Input
                      key={`${run.id}-${run.index}`}
                      autoFocus
                      aria-label="Câu trả lời tiếng Anh"
                      value={run.answers[run.index]}
                      maxLength={500}
                      readOnly={checked}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(e) =>
                        persist({
                          ...run,
                          answers: run.answers.map((v, i) =>
                            i === run.index ? e.target.value : v,
                          ),
                          updatedAt: Date.now(),
                        })
                      }
                    />
                    {!checked && (
                      <Button type="submit" disabled={saving > 0}>
                        Kiểm tra đáp án
                      </Button>
                    )}
                  </VStack>
                </form>
                {checked && (
                  <VStack gap={3} aria-live="polite">
                    <Text
                      className="feedback-status"
                      data-status={
                        isCorrect(run.answers[run.index], current!.english)
                          ? "success"
                          : "error"
                      }
                    >
                      {isCorrect(run.answers[run.index], current!.english)
                        ? "Đúng"
                        : "Chưa đúng"}
                    </Text>
                    <Text lang="en">
                      Đáp án: {current!.english.join(" / ")}
                    </Text>
                    <Button
                      type="button"
                      disabled={saving > 0}
                      onClick={() =>
                        persist({
                          ...run,
                          index: Math.min(run.index + 1, run.items.length - 1),
                          completed: run.index === run.items.length - 1,
                          updatedAt: Date.now(),
                        })
                      }
                    >
                      {run.index === run.items.length - 1
                        ? "Xem kết quả"
                        : "Câu tiếp theo"}
                    </Button>
                  </VStack>
                )}
                <Text type="supporting" color="secondary">
                  {saving ? "Đang lưu…" : "Tiến độ đã lưu trên thiết bị."}
                </Text>
              </PracticePanel>
            )}
            {!run && data.runs.some((r) => r.completed) && (
              <PracticePanel title="Lịch sử Collocations">
                {data.runs
                  .filter((r) => r.completed)
                  .slice(0, 20)
                  .map((previous) => (
                    <HStack key={previous.id} gap={3} wrap="wrap">
                      <Text>
                        {new Date(previous.updatedAt).toLocaleString("vi-VN")} ·{" "}
                        {score(previous)}/{previous.items.length} điểm
                      </Text>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRun(previous)}
                      >
                        Xem lại
                      </Button>
                    </HStack>
                  ))}
              </PracticePanel>
            )}
          </TabsContent>
        </Tabs>
      )}
      <AlertDialog
        isOpen={!!deleting}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(undefined);
        }}
        title="Xóa collocation?"
        description={
          deleting
            ? `Xóa “${deleting.meaning_vi}” khỏi thư viện? Lịch sử và phiên luyện đã tạo vẫn được giữ.`
            : ""
        }
        actionLabel="Xóa collocation"
        isActionLoading={busy}
        cancelLabel="Hủy"
        onAction={() =>
          action(async () => {
            await db.collocations.delete(deleting!.id);
            if (editing === deleting!.id) {
              setEditing(undefined);
              setMeaning("");
              setEnglish("");
            }
            setDeleting(undefined);
            await reload();
          })
        }
      />
    </VStack>
  );
}
