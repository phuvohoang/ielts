import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Play, BookOpen } from "lucide-react";
import { recallScope } from "../../lib/word-families/vocabulary";
import { db } from "../../lib/db";
import { loadCollocations } from "../../lib/collocations/storage";
import { PracticePanel } from "../practice/PracticePanel";
import { Text } from "../astryx/typography";
import { Button } from "../ui/button";
export function LearningOverview() {
  const [data, setData] = useState<{
      completed: number;
      words: number;
      families: number;
      resume?: { href: string; label: string };
    }>(),
    [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    void Promise.all([
      db.practiceRuns.toArray(),
      db.practiceSessions.orderBy("updatedAt").reverse().toArray(),
      loadCollocations(),
      db.wordFamilies.count(),
      db.wordFamilyRuns.toArray(),
      db.wordContextRuns.toArray(),
    ])
      .then(
        ([skills, grammar, collocations, families, wordRuns, contextRuns]) => {
          const drafts = [
            ...skills
              .filter((r) => !r.result)
              .map((r) => ({
                updatedAt: r.updatedAt,
                href: `/${r.exercise.settings.skill}?id=${r.id}`,
                label: r.exercise.title,
              })),
            ...wordRuns
              .filter((r) => !r.completed && r.scope === recallScope)
              .map((r) => ({
                updatedAt: r.updatedAt,
                href: "/word-families?tab=practice",
                label: "Ôn Word Families",
              })),
            ...contextRuns
              .filter((r) => !r.completed)
              .map((r) => ({
                updatedAt: r.updatedAt,
                href: "/word-families?tab=practice",
                label: "Luyện từ trong ngữ cảnh",
              })),
            ...collocations.runs
              .filter((r) => !r.completed)
              .map((r) => ({
                updatedAt: r.updatedAt,
                href: "/collocations",
                label: "Ôn Collocations",
              })),
            ...(grammar[0] && grammar[0].status !== "completed"
              ? [
                  {
                    updatedAt: grammar[0].updatedAt,
                    href: "/grammar",
                    label: "Luyện ngữ pháp",
                  },
                ]
              : []),
          ].sort((a, b) => b.updatedAt - a.updatedAt);
          if (live)
            setData({
              completed:
                skills.filter((r) => !!r.result).length +
                grammar.filter((r) => r.status === "completed").length +
                collocations.runs.filter((r) => r.completed).length +
                wordRuns.filter((r) => r.completed).length +
                contextRuns.filter((r) => r.completed).length,
              words: collocations.items.length,
              families,
              resume: drafts[0],
            });
        },
      )
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <PracticePanel
      className="study-overview"
      title={data?.resume ? "Tiếp nối buổi học của bạn" : "Hướng tới IELTS 6.5"}
      description={
        data?.resume
          ? "Bài đang làm đã được lưu. Bạn có thể tiếp tục ngay từ vị trí cũ."
          : "Chọn một kỹ năng hoặc ôn thư viện từ vựng của bạn."
      }
    >
      <HStack gap={4} justify="between" wrap="wrap">
        {data?.resume && (
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              BÀI ĐANG LÀM
            </Text>
            <Text weight="semibold">{data.resume.label}</Text>
          </VStack>
        )}
        {!data && !error ? (
          <Button disabled>Đang đọc bài học…</Button>
        ) : (
          <Button asChild>
            <Link
              to={
                data?.resume?.href ??
                (data?.words ? "/collocations" : "/grammar")
              }
            >
              {data?.resume ? (
                <Play aria-hidden="true" />
              ) : (
                <BookOpen aria-hidden="true" />
              )}
              {data?.resume
                ? "Tiếp tục bài học"
                : data?.words
                  ? "Mở Collocations"
                  : "Bắt đầu luyện tập"}
            </Link>
          </Button>
        )}
      </HStack>
      <dl className="study-statistics" aria-label="Tổng quan học tập">
        <VStack>
          <dt>Lượt hoàn thành</dt>
          <dd>{data ? data.completed : error ? "—" : "…"}</dd>
        </VStack>
        <VStack>
          <dt>Collocations đã lưu</dt>
          <dd>{data ? data.words : error ? "—" : "…"}</dd>
        </VStack>
        <VStack>
          <dt>Nhóm từ đã lưu</dt>
          <dd>{data ? data.families : error ? "—" : "…"}</dd>
        </VStack>
      </dl>
      {error && (
        <Text color="secondary">
          Chưa đọc được thống kê. Bạn vẫn có thể mở từng mục để học.
        </Text>
      )}
    </PracticePanel>
  );
}
