import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "../astryx/typography";
import { Heading as UIHeading } from "../astryx/typography";
// Clock reads below are for due-date/expiry decisions and persisted review timestamps.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { db } from "../../lib/db";
import { getReviewExercise, gradeReview } from "../../lib/writing/client";
import { mergePatterns } from "../../lib/writing/persistence";
import type {
  Assessment,
  Pattern,
  ReviewExercise,
  ReviewGrade,
  ReviewOutcome,
} from "../../lib/writing/schema";
import { categoryLabels } from "./AssessmentReport";
import { PracticePanel, PracticeLoading } from "../practice/PracticePanel";
import { Button } from "../ui/button";
import { NativeSelect } from "../ui/native-select";
import { Textarea } from "../ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { Badge } from "../astryx/feedback";
import { Alert, AlertDescription } from "../astryx/feedback";
const views = {
  daily: "Daily Review",
  mistakes: "My Mistakes",
  collocations: "Collocation Bank",
  mastered: "Mastered",
  progress: "Progress",
};
const levels = [
  "1 — Sửa lỗi",
  "2 — Dịch Việt → Anh",
  "3 — Chuyển sang ngữ cảnh mới",
  "4 — Viết tự do, không gợi ý",
];
export function WritingReview() {
  const [params, setParams] = useSearchParams();
  const view =
    (params.get("view") ?? "") in views ? params.get("view")! : "daily";
  const [patterns, setPatterns] = useState<Pattern[]>([]),
    [assessments, setAssessments] = useState<Assessment[]>([]),
    [outcomes, setOutcomes] = useState<ReviewOutcome[]>([]),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [exercise, setExercise] = useState<ReviewExercise>(),
    [result, setResult] = useState<ReviewGrade>();
  const lock = useRef(false);
  const selectedLevels = useRef<Record<string, number>>({});
  async function load() {
    setError("");
    try {
      const [p, a, o] = await Promise.all([
        db.writingPatterns.toArray(),
        db.writingAssessments.orderBy("createdAt").reverse().toArray(),
        db.writingOutcomes.toArray(),
      ]);
      setPatterns(p.filter((v) => v.status !== "merged"));
      setAssessments(a);
      setOutcomes(o);
      const id = params.get("exercise");
      if (id) {
        const cached = await db.writingExercises.get(id);
        if (!cached) throw Error("Không tìm thấy bài luyện đã lưu.");
        setExercise(cached);
        setResult(o.find((v) => v.exerciseId === id)?.result);
      }
      setLoaded(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Không đọc được ngân hàng lỗi.",
      );
    }
  }
  useEffect(() => {
    void load();
  }, [params]);
  async function start(pattern: Pattern, level: number) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const e = await getReviewExercise(pattern, level);
      setExercise(e);
      setResult(undefined);
      setParams({
        view,
        exercise: e.id,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa tạo được bài ôn.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function back() {
    setExercise(undefined);
    setResult(undefined);
    setParams({
      view,
    });
  }
  const due = patterns.filter((p) => p.dueAt <= Date.now());
  const reviewable = patterns.filter((p) => p.status !== "mastered");
  const rows =
    view === "daily"
      ? due
      : view === "collocations"
        ? patterns.filter((p) => p.category === "collocation")
        : view === "mastered"
          ? patterns.filter((p) => p.status === "mastered")
          : reviewable;
  return (
    <VStack className="writing-stack">
      <VStack className="heading">
        <UIHeading level={1}>Writing Review</UIHeading>
        <Text as="p">
          Ôn lại từ lỗi đã duyệt. Viết trong ngữ cảnh mới để ghi nhớ lâu dài.
        </Text>
      </VStack>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error}
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void load()}
            >
              Thử tải lại
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {!loaded && !error && <PracticeLoading title="Đang đọc lịch ôn…" />}
      {busy && (
        <PracticeLoading title="Đang tạo bài ôn cá nhân…">
          Bài tập sẽ mở ngay tại đây.
        </PracticeLoading>
      )}
      {loaded && exercise ? (
        <ReviewWork
          key={exercise.id}
          exercise={exercise}
          result={result}
          onResult={async (value) => {
            setResult(value);
            await load();
          }}
          onBack={back}
        />
      ) : (
        loaded && (
          <>
            <VStack className="writing-review-summary">
              <Text type="inherit">{due.length} mẫu đến hạn</Text>
              <Text type="inherit">
                {patterns.filter((p) => p.status === "mastered").length}{" "}
                mastered
              </Text>
              <Text type="inherit">{outcomes.length} lượt ôn đã lưu</Text>
            </VStack>
            <Tabs
              value={view}
              onValueChange={(v) =>
                setParams({
                  view: v,
                })
              }
            >
              <VStack className="writing-tabs-scroll">
                <TabsList aria-label="Writing Review sections">
                  {Object.entries(views).map(([id, label]) => (
                    <TabsTrigger key={id} value={id}>
                      {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </VStack>
              {Object.keys(views).map((id) => (
                <TabsContent key={id} value={id}>
                  {id === "progress" ? (
                    <PracticePanel title="Review progress">
                      <dl className="workspace-metrics">
                        <VStack>
                          <dt>Mẫu đang học</dt>
                          <dd>{reviewable.length}</dd>
                        </VStack>
                        <VStack>
                          <dt>Mastered</dt>
                          <dd>
                            {
                              patterns.filter((p) => p.status === "mastered")
                                .length
                            }
                          </dd>
                        </VStack>
                        <VStack>
                          <dt>Lượt đúng</dt>
                          <dd>
                            {
                              outcomes.filter(
                                (o) => o.result.status === "correct",
                              ).length
                            }
                          </dd>
                        </VStack>
                        <VStack>
                          <dt>Cần kiểm tra thêm</dt>
                          <dd>
                            {
                              outcomes.filter(
                                (o) => o.result.status === "needs_review",
                              ).length
                            }
                          </dd>
                        </VStack>
                      </dl>
                      <Text as="p">
                        Mastery cần ít nhất 3 ngữ cảnh độc lập ở Level 3–4,
                        trong ít nhất 2 ngày UTC khác nhau, có một bài Level 4
                        đạt yêu cầu. Câu nhớ máy móc chưa đủ.
                      </Text>
                      <Text as="p">
                        Lịch ôn theo chuỗi 1, 3, 7, 14, 30, 60 ngày. Trả lời sai
                        quay lại 1 ngày; phản hồi chưa chắc chắn không thay đổi
                        mức học. Luyện trước hạn được lưu nhưng không tăng lịch
                        ôn hay mastery.
                      </Text>
                    </PracticePanel>
                  ) : (
                    <VStack className="writing-stack">
                      {!rows.length && (
                        <PracticePanel
                          title={
                            id === "daily"
                              ? "Hôm nay chưa có mẫu đến hạn"
                              : "Chưa có mẫu trong mục này"
                          }
                        >
                          <Text as="p">
                            {patterns.length
                              ? "Các mẫu chưa đến hạn vẫn có trong My Mistakes. Bạn có thể chủ động luyện thêm."
                              : "Chấm một bài viết và duyệt lỗi để bắt đầu lịch ôn cá nhân."}
                          </Text>
                          <Button asChild>
                            <Link to="/writing-assessment">Chấm bài viết</Link>
                          </Button>
                        </PracticePanel>
                      )}
                      {rows
                        .sort((a, b) => a.dueAt - b.dueAt)
                        .map((pattern) => (
                          <PatternCard
                            key={pattern.id}
                            pattern={pattern}
                            all={patterns}
                            busy={busy}
                            selectedLevel={selectedLevels.current[pattern.id]}
                            onLevelChange={(level) => {
                              selectedLevels.current[pattern.id] = level;
                            }}
                            onStart={start}
                            onRefresh={load}
                          />
                        ))}
                    </VStack>
                  )}
                </TabsContent>
              ))}
            </Tabs>
            <PracticePanel title="Bài viết đã chấm">
              <Button asChild variant="outline">
                <Link to="/writing-assessment">Chấm bài viết mới</Link>
              </Button>
              {assessments.length ? (
                <VStack className="practice-history-list">
                  {assessments.map((a) => (
                    <Link key={a.id} to={`/writing-assessment?id=${a.id}`}>
                      <Text type="inherit">
                        {a.task === "task1" ? "Task 1" : "Task 2"} ·{" "}
                        {a.bandEstimate === null
                          ? "Chưa chắc chắn"
                          : `Band ${a.bandEstimate.toFixed(1)}`}{" "}
                        · {new Date(a.createdAt).toLocaleDateString("vi-VN")}
                      </Text>
                      <small>
                        {
                          a.issues.filter(
                            (i) => i.status === "pending" && i.kind === "error",
                          ).length
                        }{" "}
                        lỗi chờ duyệt
                      </small>
                    </Link>
                  ))}
                </VStack>
              ) : (
                <Text as="p">Chưa có assessment nào được lưu.</Text>
              )}
            </PracticePanel>
          </>
        )
      )}
    </VStack>
  );
}
function PatternCard({
  pattern,
  all,
  busy,
  onStart,
  onRefresh,
  selectedLevel,
  onLevelChange,
}: {
  pattern: Pattern;
  all: Pattern[];
  busy: boolean;
  selectedLevel?: number;
  onLevelChange: (level: number) => void;
  onStart: (p: Pattern, level: number) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [level, setLevel] = useState(
      selectedLevel ?? Math.min(pattern.streak + 1, 4),
    ),
    [merge, setMerge] = useState(""),
    [error, setError] = useState("");
  return (
    <PracticePanel
      title={pattern.targetPattern}
      accessory={
        <Badge
          variant={pattern.status === "mastered" ? "success-light" : "outline"}
        >
          {pattern.status}
        </Badge>
      }
    >
      <VStack className="writing-row">
        <Badge variant="outline">{categoryLabels[pattern.category]}</Badge>
        <Text className="muted" type="inherit">
          Ôn tiếp: {new Date(pattern.dueAt).toLocaleString("vi-VN")}
        </Text>
      </VStack>
      <Text as="p">{pattern.explanationVi}</Text>
      <details>
        <summary>
          {pattern.evidenceIds.length} ví dụ gốc · {pattern.essayIds.length} bài
          viết
        </summary>
        {pattern.originalExamples.map((original, i) => (
          <blockquote className="essay-text" key={i}>
            {original}
          </blockquote>
        ))}
        <Text as="p">Bản sửa tham khảo: {pattern.correction}</Text>
        <Text as="p">Cách khác: {pattern.alternatives.join(" / ")}</Text>
        {pattern.essayIds.map((id) => (
          <Text key={id} as="p">
            <Link to={`/writing-assessment?id=${id}`}>Mở bài viết nguồn</Link>
          </Text>
        ))}
      </details>
      <VStack>
        Cấp độ bài ôn
        <NativeSelect
          aria-label={`Cấp độ ${pattern.id}`}
          value={level}
          disabled={busy}
          onChange={(e) => {
            const next = Number(e.target.value);
            setLevel(next);
            onLevelChange(next);
          }}
        >
          {levels.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </VStack>
      <Button
        type="button"
        disabled={busy}
        onClick={() => void onStart(pattern, level)}
      >
        Luyện mẫu này
      </Button>
      {all.length > 1 && (
        <details>
          <summary>Gộp với mẫu cùng quy tắc</summary>
          <Text as="p">
            Chọn khi hai mục thực sự là cùng mẫu học. Giữ mọi ví dụ nguồn; đánh
            giá mastery sẽ bắt đầu lại.
          </Text>
          <NativeSelect
            aria-label={`Gộp ${pattern.id}`}
            value={merge}
            disabled={busy}
            onChange={(e) => setMerge(e.target.value)}
          >
            <option value="">Chọn mẫu đích</option>
            {all
              .filter((p) => p.id !== pattern.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.targetPattern}
                </option>
              ))}
          </NativeSelect>
          <Button
            type="button"
            variant="outline"
            disabled={!merge || busy}
            onClick={() => {
              void mergePatterns(pattern.id, merge)
                .then(onRefresh)
                .catch((e) => setError(e.message));
            }}
          >
            Gộp mẫu
          </Button>
          {error && (
            <Text role="alert" as="p">
              {error}
            </Text>
          )}
        </details>
      )}
    </PracticePanel>
  );
}
function ReviewWork({
  exercise,
  result,
  onResult,
  onBack,
}: {
  exercise: ReviewExercise;
  result?: ReviewGrade;
  onResult: (r: ReviewGrade) => Promise<void>;
  onBack: () => void;
}) {
  const [answer, setAnswer] = useState(exercise.draftAnswer ?? ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const lock = useRef(false);
  const expired = exercise.expiresAt <= Date.now();
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await queue.current;
      const grade = await gradeReview(exercise, answer);
      await onResult(grade);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa chấm được bài ôn.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <PracticePanel
      title={
        exercise.level === 4
          ? "Viết tự do — Level 4"
          : `Bài ôn cá nhân — Level ${exercise.level}`
      }
    >
      <Text as="p">{exercise.promptVi}</Text>
      {exercise.promptEn && <Text as="p">{exercise.promptEn}</Text>}
      <Text as="p">{exercise.context}</Text>
      <VStack>
        Câu trả lời tiếng Anh
        <Textarea
          aria-label="Câu trả lời ôn viết"
          className="field-sizing-fixed"
          rows={exercise.level === 4 ? 8 : 4}
          maxLength={8000}
          value={answer}
          disabled={busy || !!result}
          onChange={(e) => {
            const value = e.target.value;
            setAnswer(value);
            queue.current = queue.current
              .catch(() => undefined)
              .then(() =>
                db.writingExercises.update(exercise.id, {
                  draftAnswer: value,
                }),
              )
              .catch(() => setError("Chưa lưu được bản nháp."));
          }}
        />
      </VStack>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!result && (
        <Button
          type="button"
          disabled={busy || expired || !answer.trim()}
          onClick={() => void submit()}
        >
          {busy ? "AI đang chấm…" : "Chấm câu trả lời"}
        </Button>
      )}
      {busy && (
        <Text role="status" as="p">
          Đang đối chiếu ngữ nghĩa và ngữ pháp; bài làm đã được giữ.
        </Text>
      )}
      {expired && !result && (
        <Text role="alert" as="p">
          Bài này đã hết thời hạn chấm. Quay lại ngân hàng để tạo bài ôn mới.
        </Text>
      )}
      {result && (
        <section className="writing-stack" role="status">
          <UIHeading level={3}>
            {result.status === "correct"
              ? "Đúng"
              : result.status === "incorrect"
                ? "Cần sửa"
                : "Cần xem lại — chưa tính sai"}
          </UIHeading>
          <Text as="p">{result.feedbackVi}</Text>
          <Text as="p">
            <strong>Bài gốc:</strong> {result.answer}
          </Text>
          <Text as="p">
            <strong>Bản sửa / cách viết hợp lệ:</strong> {result.correction}
          </Text>
          <Text as="p">Các cách khác: {result.alternatives.join(" / ")}</Text>
          <details>
            <summary>Ví dụ tham khảo sau khi nộp</summary>
            {result.referenceAnswers.map((r, i) => (
              <Text key={i} as="p">
                {r}
              </Text>
            ))}
          </details>
          <Text as="p">
            {result.contextualEvidence && exercise.level >= 3
              ? "Bài này có bằng chứng dùng mẫu trong ngữ cảnh mới; mastery chỉ tăng ở lượt ôn đến hạn."
              : "Chưa có đủ bằng chứng chuyển mẫu sang ngữ cảnh mới để xét mastery."}
          </Text>
        </section>
      )}
      <Button type="button" variant="outline" disabled={busy} onClick={onBack}>
        Về Writing Review
      </Button>
    </PracticePanel>
  );
}
