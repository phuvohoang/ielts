import { Progress } from "../ui/progress";
import { Textarea } from "../ui/textarea";
import { Input } from "../ui/input";
import { Text } from "../astryx/typography";
import { Heading as UIHeading } from "../astryx/typography";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef, useState } from "react";
import { CorrectionDiff } from "./CorrectionDiff";
import { b2Exercises, mixedB2Exercises } from "../../lib/ai/content";
import { gradeExercise } from "../../lib/ai/client";
import {
  summary,
  type GradeResult,
  type AIExerciseAttempt,
} from "../../lib/ai/schema";
import { db } from "../../lib/db";
import { Button } from "../ui/button";
const labels = {
  correct: "Correct",
  partially_correct: "Partially correct",
  incorrect: "Incorrect",
  needs_review: "Needs review",
};
export function LegacyGrammarExercise() {
  const [history, setHistory] = useState<AIExerciseAttempt[]>([]),
    [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0),
    [answer, setAnswer] = useState(""),
    [result, setResult] = useState<GradeResult>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [learned, setLearned] = useState(false),
    [done, setDone] = useState(false),
    [retryIds, setRetryIds] = useState<string[]>();
  const lock = useRef(false);
  const [sessionId, setSessionId] = useState("");
  const [mixed, setMixed] = useState(false);
  const pool = retryIds
    ? b2Exercises.filter((q) => retryIds.includes(q.id))
    : mixed
      ? mixedB2Exercises
      : b2Exercises;
  const q = pool[index];
  useEffect(() => {
    let active = true;
    db.aiAttempts
      .orderBy("date")
      .toArray()
      .then((rows) => {
        if (!active) return;
        const legacy = rows.filter((row) =>
          b2Exercises.some((q) => q.id === row.exerciseId),
        );
        setHistory(legacy);
        setSessionId(legacy.at(-1)?.sessionId ?? crypto.randomUUID());
        setLoaded(true);
      })
      .catch(() => setError("Không đọc được tiến độ. Hãy tải lại trang."));
    return () => {
      active = false;
    };
  }, []);
  const current = history.filter((a) => a.sessionId === sessionId);
  const latest = new Map<string, AIExerciseAttempt>();
  for (const a of current) latest.set(a.exerciseId, a);
  const totals = summary([...latest.values()].map((a) => a.result));
  async function submit() {
    if (lock.current || !answer.trim() || !q) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const report = await gradeExercise(q, answer.trim());
      const attempt: AIExerciseAttempt = {
        id: crypto.randomUUID(),
        sessionId,
        exerciseId: q.id,
        version: q.version,
        userAnswer: answer.trim(),
        date: Date.now(),
        result: report,
      };
      await db.aiAttempts.add(attempt);
      setHistory((old) => [...old, attempt]);
      setResult(report);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Không kết nối được AI. Bài này chưa được chấm điểm.",
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function select(i: number) {
    setIndex(i);
    const old = latest.get(pool[i].id);
    setAnswer(old?.userAnswer ?? "");
    setResult(old?.result);
    setError("");
  }
  const weak = [
    ...new Set(
      current
        .filter((a) => a.result.status !== "correct")
        .flatMap(
          (a) =>
            b2Exercises.find((q) => q.id === a.exerciseId)?.grammarRules ?? [],
        ),
    ),
  ];
  return (
    <>
      <VStack className="heading">
        <VStack className="eyebrow">ADVANCED · GRAMMAR FOUNDATION 01.2</VStack>
        <UIHeading level={1}>Word Formation B2</UIHeading>
        <Text as="p">
          25 câu · Word Families → Context → Sentence Transformation
        </Text>
      </VStack>
      <section className="panel">
        <UIHeading level={2}>Learn before you practise</UIHeading>
        <Text as="p">
          Bài nâng cao tự chọn. Bài này không mở khóa các quy tắc trong Learning
          Path.
        </Text>
        <Text as="p">
          <strong>Word Families:</strong> economic nói về nền kinh tế;
          economical = tiết kiệm. considerable = đáng kể; considerate = chu đáo.
          historic = có tầm quan trọng lịch sử; historical = thuộc về lịch sử.
          sensible = hợp lý; sensitive = nhạy cảm. Hai nghĩa có thể chồng lấn:
          luôn xét ngữ cảnh.
        </Text>
        <Text as="p">
          <strong>Sentence Transformation:</strong> Giữ Subject, ý nghĩa, thời
          và mức độ. “gave a very careful reply” → “replied very carefully”; bỏ
          very làm giảm mức độ. “find + Object + Adjective” → “found the room
          warm”. Có thể dùng mệnh đề “found that the room was warm”.
        </Text>
        <Text as="p">
          <strong>Word Formation:</strong> Adjective bổ nghĩa Noun hoặc làm
          Complement sau be; Adverb bổ nghĩa Verb hoặc Adjective: “statistically
          significant”. Noun professionalism chỉ tác phong; effective mô tả tác
          dụng. Prefix un-/im- có thể đổi nghĩa phủ định: unclear, impractical.
          Không có một suffix đúng cho mọi ngữ cảnh.
        </Text>
        <Input
          type="checkbox"
          checked={learned}
          onChange={(e) => setLearned(e.target.checked)}
          aria-label={
            "T\xF4i \u0111\xE3 \u0111\u1ECDc ph\u1EA7n l\xFD thuy\u1EBFt v\xE0 mu\u1ED1n luy\u1EC7n t\u1EADp n\xE2ng cao."
          }
          showLabel
        />
      </section>
      {!loaded ? (
        <Text role="status" as="p">
          Loading saved progress…
        </Text>
      ) : (
        learned && (
          <>
            <section className="panel">
              <UIHeading level={2}>Session progress</UIHeading>
              <Input
                type="checkbox"
                checked={mixed}
                disabled={busy}
                onChange={(e) => {
                  setMixed(e.target.checked);
                  setRetryIds(undefined);
                  setIndex(0);
                  setAnswer("");
                  setResult(undefined);
                  setDone(false);
                }}
                aria-label={"Mixed Grammar Practice \xB7 mix all parts"}
                showLabel
              />
              <Text as="p">
                {latest.size}/25 answered · Score {totals.score}/
                {totals.maxScore} graded · Correct {totals.correct} · Partially
                correct {totals.partial} · Incorrect {totals.incorrect} ·
                Pending review {totals.pending}
              </Text>
              <Text as="p">
                Previous attempts: {history.length}. All attempts are kept.
                Pending answers are excluded from the score.
              </Text>
              {weak.length > 0 && (
                <Text as="p">Suggested review topics: {weak.join(" · ")}</Text>
              )}
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const next = pool.findIndex((q) => !latest.has(q.id));
                  select(next < 0 ? 0 : next);
                  setDone(false);
                }}
              >
                Resume unfinished questions
              </Button>{" "}
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setSessionId(crypto.randomUUID());
                  setRetryIds(undefined);
                  setIndex(0);
                  setAnswer("");
                  setResult(undefined);
                  setDone(false);
                }}
              >
                New session
              </Button>
            </section>
            {done ? (
              <section className="panel">
                <UIHeading level={2}>Session summary</UIHeading>
                <Text as="p">
                  {totals.correct} correct · {totals.partial} partially correct
                  · {totals.incorrect} incorrect · {totals.pending} pending
                  review
                </Text>
                <Text as="p">
                  Score: {totals.score}/{totals.maxScore} graded.{" "}
                  {25 - latest.size} unanswered.
                </Text>
                <Button
                  onClick={() => {
                    const ids = [...latest.values()]
                      .filter((a) => a.result.status !== "correct")
                      .map((a) => a.exerciseId);
                    if (!ids.length) return;
                    setRetryIds(ids);
                    setIndex(0);
                    setAnswer("");
                    setResult(undefined);
                    setDone(false);
                  }}
                  disabled={
                    ![...latest.values()].some(
                      (a) => a.result.status !== "correct",
                    )
                  }
                >
                  Retry incorrect / pending questions
                </Button>
              </section>
            ) : (
              q && (
                <section className="panel ai-card" data-exercise-id={q.id}>
                  <Text className="eyebrow" as="p">
                    Part {q.part} · {q.difficulty} · Question {index + 1}/
                    {pool.length}
                  </Text>
                  <Progress
                    aria-label="Question progress"
                    value={index + 1}
                    max={pool.length}
                  />
                  <UIHeading level={2}>{q.instruction}</UIHeading>
                  <Text className="ai-question" as="p">
                    {q.question}
                  </Text>
                  {q.rootWord && (
                    <Text as="p">
                      Root word: <strong>{q.rootWord}</strong>
                    </Text>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submit();
                    }}
                  >
                    <label htmlFor="ai-answer">Your answer</label>
                    {q.type === "word_formation" || q.type === "fill_blank" ? (
                      <Input
                        id="ai-answer"
                        aria-label="Your answer"
                        value={answer}
                        maxLength={3000}
                        onChange={(e) => setAnswer(e.target.value)}
                        disabled={busy || !!result}
                      />
                    ) : (
                      <Textarea
                        id="ai-answer"
                        aria-label="Your answer"
                        value={answer}
                        maxLength={3000}
                        rows={3}
                        onChange={(e) => setAnswer(e.target.value)}
                        disabled={busy || !!result}
                      />
                    )}
                    {!result && (
                      <Button type="submit" disabled={busy || !answer.trim()}>
                        {busy
                          ? "Grading…"
                          : error
                            ? "Retry grading"
                            : "Submit answer"}
                      </Button>
                    )}
                  </form>
                  {busy && (
                    <Text role="status" as="p">
                      AI đang kiểm tra ngữ pháp, ý nghĩa, thời và mức độ…
                    </Text>
                  )}
                  {error && (
                    <Text role="alert" as="p">
                      {error} Câu trả lời vẫn được giữ trên màn hình.
                    </Text>
                  )}
                  {result && (
                    <VStack className="ai-feedback" role="status">
                      <UIHeading level={3}>
                        {labels[result.status]}
                        {result.score !== null
                          ? ` · ${result.score}/1`
                          : " · Unscored"}
                      </UIHeading>
                      <Text as="p">
                        <strong>Your original answer:</strong>{" "}
                        {result.userAnswer}
                      </Text>
                      <Text as="p">{result.feedbackVi}</Text>
                      {result.status !== "correct" &&
                        result.correctedAnswer && (
                          <CorrectionDiff
                            answer={result.userAnswer}
                            correction={result.correctedAnswer}
                          />
                        )}
                      <UIHeading level={3}>Grammar explanation</UIHeading>
                      <Text as="p">{result.grammarRule}</Text>
                      <Text as="p">{result.explanationVi}</Text>
                      {result.explanationVi !== q.explanation && (
                        <>
                          <UIHeading level={3}>
                            Reviewed lesson explanation
                          </UIHeading>
                          <Text as="p">{q.explanation}</Text>
                        </>
                      )}
                      <UIHeading level={3}>Reference answer</UIHeading>
                      <Text as="p">{q.referenceAnswers[0]}</Text>
                      {result.alternativeAnswers.length > 0 && (
                        <>
                          <UIHeading level={3}>
                            Alternative acceptable answers
                          </UIHeading>
                          <ul>
                            {result.alternativeAnswers.map((a, i) => (
                              <li key={i}>{a}</li>
                            ))}
                          </ul>
                        </>
                      )}
                      {result.needsReview && (
                        <Text as="p">
                          AI chưa chắc chắn. Kết quả này chưa được tính điểm.
                          Bạn có thể thử chấm lại hoặc hỏi giáo viên.
                        </Text>
                      )}
                      <Button
                        variant="outline"
                        onClick={() => {
                          setResult(undefined);
                          setError("");
                        }}
                      >
                        Retry exercise
                      </Button>{" "}
                      <Button
                        onClick={() => {
                          if (index === pool.length - 1) setDone(true);
                          else select(index + 1);
                        }}
                      >
                        Next question
                      </Button>
                    </VStack>
                  )}
                  <Text as="p">
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setDone(true)}
                    >
                      End session & summary
                    </Button>
                  </Text>
                </section>
              )
            )}
          </>
        )
      )}
      {error && !loaded && (
        <Text role="alert" as="p">
          {error}
        </Text>
      )}
    </>
  );
}
