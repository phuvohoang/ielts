import { Progress } from "../ui/progress";
import { Heading as UIHeading } from "../astryx/typography";
import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "../astryx/typography";
import { Badge } from "../astryx/feedback";
import { PracticePanel } from "../practice/PracticePanel";
import { CorrectionDiff } from "./CorrectionDiff";
import { Button } from "../ui/button";
import { practiceReport, retryQuestionIds } from "../../lib/ai/dynamic/results";
import type { PracticeSession } from "../../lib/ai/dynamic/schema";
interface Props {
  session: PracticeSession;
  onReturn: () => void;
  onReview: () => void;
  onRetry: () => void;
  onGenerate: () => void;
  onConfigure: () => void;
}
export function PracticeResults({
  session,
  onReturn,
  onReview,
  onRetry,
  onGenerate,
  onConfigure,
}: Props) {
  const report = practiceReport(session),
    retry = retryQuestionIds(session);
  const mistakes = report.questions.filter((q) =>
    ["incorrect", "partially_correct"].includes(session.results[q.id]?.status),
  );
  const renderBreakdown = (rows: typeof report.categories) => (
    <ul className="result-breakdown">
      {rows.map((r) => (
        <li key={r.id}>
          <VStack className="breakdown-heading">
            <strong>{r.label}</strong>
            <Text className="tabular-nums" type="inherit">
              {r.score}/{r.maxScore} điểm
            </Text>
          </VStack>
          <Progress
            aria-label={`${r.label}: điểm đã chấm`}
            value={r.score}
            max={r.maxScore || 1}
          />
          <VStack className="breakdown-detail">
            <Text type="inherit">{r.correct} đúng</Text>
            <Text type="inherit">{r.incorrect} sai</Text>
            <Text type="inherit">{r.partial} đúng một phần</Text>
            <Text type="inherit">{r.pending} cần xem lại</Text>
            <Text type="inherit">{r.unanswered} chưa trả lời</Text>
          </VStack>
        </li>
      ))}
    </ul>
  );
  return (
    <PracticePanel
      className="practice-results"
      title="Practice Results"
      titleId="results-title"
      accessory={<Badge variant="outline">{session.settings.difficulty}</Badge>}
      aria-labelledby="results-title"
    >
      <VStack className="results-overview">
        <VStack>
          <Text as="p">
            Score {report.score}/{report.maxScore} graded.
          </Text>
          <Text className="results-score" as="p">
            {report.score}/{report.maxScore} điểm ·{" "}
            {report.percentage === null
              ? "Chưa có câu được chấm"
              : `${report.percentage}%`}
          </Text>
          <Text as="p">
            {report.correct} đúng · {report.partial} đúng một phần ·{" "}
            {report.incorrect} sai · {report.unanswered} chưa trả lời ·{" "}
            {report.pending} cần xem lại
          </Text>
        </VStack>
        <dl className="result-metrics">
          <VStack>
            <dt>Đã chấm</dt>
            <dd>
              {report.correct + report.partial + report.incorrect}/
              {report.questions.length}
            </dd>
          </VStack>
          <VStack>
            <dt>Chưa trả lời</dt>
            <dd>{report.unanswered}</dd>
          </VStack>
          <VStack>
            <dt>Cần xem lại</dt>
            <dd>{report.pending}</dd>
          </VStack>
        </dl>
      </VStack>
      {report.ungraded > 0 && (
        <Text as="p">
          {report.ungraded} câu đã nhập nhưng chưa nộp chấm. Điểm chưa tính các
          câu chưa chấm/cần xem lại.
        </Text>
      )}
      <VStack className="results-actions">
        <Button type="button" variant="outline" onClick={onReturn}>
          Tiếp tục làm bài
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onReview}
          disabled={!mistakes.length}
        >
          Review Mistakes
        </Button>
        <Button
          type="button"
          onClick={onRetry}
          disabled={
            !retry.length ||
            (session.settings.feedbackMode === "exam" &&
              !session.examSubmitted &&
              !session.retryIds)
          }
        >
          Retry Incorrect Questions ({retry.length})
        </Button>
        <Button type="button" variant="outline" onClick={onGenerate}>
          Generate Another Practice
        </Button>
        <Button type="button" variant="ghost" onClick={onConfigure}>
          Back to Configuration
        </Button>
      </VStack>
      <VStack className="results-breakdown-grid">
        <section>
          <UIHeading level={3}>Performance by grammar category</UIHeading>
          {renderBreakdown(report.categories)}
        </section>
        <section>
          <UIHeading level={3}>Performance by exercise format</UIHeading>
          {renderBreakdown(report.formats)}
        </section>
      </VStack>
      <UIHeading level={3}>Gợi ý ôn tập</UIHeading>
      <ul className="review-suggestions">
        {report.categories
          .filter((r) => r.incorrect || r.partial || r.unanswered)
          .slice(0, 5)
          .map((r) => (
            <li key={r.id}>
              {r.label} — {r.incorrect + r.partial} câu cần luyện thêm;{" "}
              {r.unanswered} câu chưa trả lời.
            </li>
          ))}
      </ul>
      {!report.categories.some(
        (r) => r.incorrect || r.partial || r.unanswered,
      ) && (
        <Text as="p">
          Không có câu sai hoặc chưa trả lời. Bạn có thể xem lại phản hồi từng
          câu bên dưới.
        </Text>
      )}
      <UIHeading level={3}>Chi tiết bài làm</UIHeading>
      {report.questions.map((q) => {
        const result = session.results[q.id],
          reveal = session.reveals[q.id];
        return (
          <details key={q.id} className="result-question">
            <summary>
              Câu {q.ordinal + 1} ·{" "}
              {result?.status ??
                (session.answers[q.id]?.trim() ? "Chưa chấm" : "Chưa trả lời")}
            </summary>
            <Text as="p">{q.instruction}</Text>
            <Text as="p">{q.questionText}</Text>
            <Text as="p">
              Bài làm: {session.answers[q.id] || "Chưa trả lời"}
            </Text>
            {result && (
              <>
                <Text as="p">{result.feedbackVi}</Text>
                <CorrectionDiff
                  answer={result.userAnswer}
                  correction={result.correctedAnswer}
                />
                <Text as="p">Sửa: {result.correctedAnswer}</Text>
                <Text as="p">{result.explanationVi}</Text>
              </>
            )}
            {reveal && (
              <Text as="p">
                Reference answer: {reveal.referenceAnswers.join(" / ")}
              </Text>
            )}
          </details>
        );
      })}
      {!!session.previousRounds?.length && (
        <details>
          <summary>
            Các lượt làm trước ({session.previousRounds.length})
          </summary>
          {session.previousRounds.map((round, i) => (
            <Text key={i} as="p">
              {new Date(round.date).toLocaleString()} ·{" "}
              {Object.keys(round.results).length} kết quả đã lưu
            </Text>
          ))}
        </details>
      )}
    </PracticePanel>
  );
}
