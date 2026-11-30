import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Heading as UIHeading } from "../astryx/typography";
import { VStack } from "@astryxdesign/core/VStack";
import { Input } from "../ui/input";
import { Text } from "../astryx/typography";
import { NativeSelect } from "../ui/native-select";
import { Badge } from "../astryx/feedback";
import { PracticePanel } from "../practice/PracticePanel";
import { Button } from "../ui/button";
import {
  topics,
  levels,
  formats,
  formatLabels,
  ieltsTopics,
  subtopicsForLevel,
} from "../../lib/ai/dynamic/topics";
import type { Settings } from "../../lib/ai/dynamic/schema";
interface Props {
  settings: Settings;
  setSettings: (value: Settings) => void;
  loaded: boolean;
  creating: boolean;
  generating: boolean;
  grading: boolean;
  hasSession: boolean;
  onGenerate: () => void;
  onNewSession: () => void;
}
export function SessionBuilder({
  settings,
  setSettings,
  loaded,
  creating,
  generating,
  grading,
  hasSession,
  onGenerate,
  onNewSession,
}: Props) {
  const all = settings.topics.includes("all");
  const selected = topics.filter(
    (t) => all || settings.topics.includes(t.topicId),
  );
  const selectTopics = (ids: string[]) =>
    setSettings({
      ...settings,
      topics: ids.length ? ids : ["all"],
      subtopics: {},
      exerciseType: "mixed",
    });
  const summary = `${all ? "All Grammar Types" : selected.map((t) => t.displayName).join(", ")} · ${ieltsTopics.find((t) => t.id === settings.ieltsTopic)?.label ?? "All Topics"} · ${settings.difficulty} · ${settings.questionCount} questions · ${formatLabels[settings.exerciseType]}`;
  return (
    <PracticePanel
      className="session-builder"
      title="Configure Practice"
      titleId="builder-title"
      description="Chọn kỹ năng cần luyện, AI tạo đề và chấm bài."
      accessory={<Badge variant="outline">Grammar · A2–C1</Badge>}
      aria-labelledby="builder-title"
    >
      <VStack className="builder-layout">
        <VStack className="builder-topic-section">
          <fieldset disabled={creating}>
            <legend>Grammar Types</legend>
            <Text className="configuration-summary" as="p">
              All includes grammar appropriate for {settings.difficulty}.
              Advanced categories become available at B1/B2.
            </Text>
            <Input
              type="checkbox"
              checked={all}
              onChange={(e) =>
                e.target.checked
                  ? selectTopics(["all"])
                  : setSettings({
                      ...settings,
                      topics: [],
                      subtopics: {},
                      exerciseType: "mixed",
                    })
              }
              aria-label={"All Grammar Types"}
              showLabel
            />
            <VStack className="grammar-type-grid">
              {topics.map((topic) => (
                <Input
                  type="checkbox"
                  disabled={
                    !topic.supportedLevels.includes(settings.difficulty)
                  }
                  checked={!all && settings.topics.includes(topic.topicId)}
                  onChange={(e) =>
                    selectTopics(
                      e.target.checked
                        ? [...(all ? [] : settings.topics), topic.topicId]
                        : settings.topics.filter((id) => id !== topic.topicId),
                    )
                  }
                  aria-label={topic.displayName}
                  showLabel
                  key={topic.topicId}
                />
              ))}
            </VStack>
          </fieldset>
          <VStack className="grammar-chips" aria-label="Selected grammar types">
            {all ? (
              <Text type="inherit">All Grammar Types</Text>
            ) : (
              selected.map((t) => (
                <Button
                  type="button"
                  key={t.topicId}
                  aria-label={`Remove ${t.displayName}`}
                  disabled={creating}
                  onClick={() =>
                    selectTopics(
                      settings.topics.filter((id) => id !== t.topicId),
                    )
                  }
                >
                  {t.displayName} ×
                </Button>
              ))
            )}
          </VStack>
        </VStack>
        <VStack className="builder-options">
          <VStack className="builder-section-heading">
            <Text className="eyebrow" type="inherit">
              TUỲ CHỈNH BÀI LUYỆN
            </Text>
            <UIHeading level={3}>Luyện theo cách của bạn</UIHeading>
          </VStack>
          {!all && (
            <VStack className="builder-controls">
              {selected
                .filter((t) => t.subtopics?.length)
                .map((t) => (
                  <VStack key={t.topicId}>
                    {t.displayName} — Subtopic
                    <NativeSelect
                      aria-label={`${t.displayName} subtopic`}
                      disabled={creating}
                      value={settings.subtopics?.[t.topicId] ?? ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          subtopics: {
                            ...settings.subtopics,
                            [t.topicId]: e.target.value,
                          },
                        })
                      }
                    >
                      <option value="">All subtopics</option>
                      {subtopicsForLevel(t, settings.difficulty).map((sub) => (
                        <option key={sub}>{sub}</option>
                      ))}
                    </NativeSelect>
                  </VStack>
                ))}
            </VStack>
          )}
          <VStack className="builder-controls">
            <VStack>
              IELTS Topic
              <NativeSelect
                aria-label="IELTS Topic"
                disabled={creating}
                value={settings.ieltsTopic ?? "all"}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ieltsTopic: e.target.value,
                  })
                }
              >
                <option value="all">All Topics</option>
                {ieltsTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </NativeSelect>
            </VStack>
            <VStack>
              Difficulty
              <NativeSelect
                aria-label="Difficulty"
                value={settings.difficulty}
                disabled={creating}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    subtopics: {},
                    topics: all
                      ? ["all"]
                      : settings.topics.filter((id) =>
                            topics
                              .find((t) => t.topicId === id)
                              ?.supportedLevels.includes(
                                e.target.value as Settings["difficulty"],
                              ),
                          ).length
                        ? settings.topics.filter((id) =>
                            topics
                              .find((t) => t.topicId === id)
                              ?.supportedLevels.includes(
                                e.target.value as Settings["difficulty"],
                              ),
                          )
                        : ["all"],
                    difficulty: e.target.value as Settings["difficulty"],
                  })
                }
              >
                {levels
                  .filter((l) => l !== "A1")
                  .map((l) => (
                    <option key={l} value={l}>
                      {l} —{" "}
                      {
                        (
                          {
                            A2: "Elementary",
                            B1: "Intermediate",
                            B2: "Upper Intermediate",
                            C1: "Advanced",
                          } as Record<string, string>
                        )[l]
                      }
                    </option>
                  ))}
              </NativeSelect>
            </VStack>
            <VStack>
              Exercise Format
              <NativeSelect
                aria-label="Exercise type"
                value={settings.exerciseType}
                disabled={creating}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    exerciseType: e.target.value as Settings["exerciseType"],
                  })
                }
              >
                {(["mixed", ...formats] as const)
                  .filter(
                    (f) =>
                      f === "mixed" ||
                      (all
                        ? topics.some((t) =>
                            t.supportedExerciseTypes.includes(f),
                          )
                        : selected.every((t) =>
                            t.supportedExerciseTypes.includes(f),
                          )),
                  )
                  .map((f) => (
                    <option key={f} value={f}>
                      {formatLabels[f]}
                    </option>
                  ))}
              </NativeSelect>
            </VStack>
            <VStack>
              Feedback mode
              <NativeSelect
                aria-label="Feedback mode"
                disabled={creating}
                value={settings.feedbackMode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    feedbackMode: e.target.value as Settings["feedbackMode"],
                  })
                }
              >
                <option value="instant">Instant Feedback</option>
                <option value="exam">Exam Mode</option>
              </NativeSelect>
            </VStack>
          </VStack>
          <RadioList
            label="Number of Questions"
            orientation="horizontal"
            value={String(settings.questionCount)}
            isDisabled={creating}
            onChange={(value) =>
              setSettings({
                ...settings,
                questionCount: Number(value) as 10 | 20 | 50,
              })
            }
          >
            {([10, 20, 50] as const).map((n) => (
              <RadioListItem
                key={n}
                value={String(n)}
                label={String(n)}
                aria-label={`${n} questions`}
              />
            ))}
          </RadioList>
        </VStack>
      </VStack>
      <VStack className="builder-footer">
        <VStack className="builder-summary">
          <Text className="eyebrow" type="inherit">
            BÀI LUYỆN CỦA BẠN
          </Text>
          <Text
            className="configuration-summary"
            aria-label="Configuration summary"
            as="p"
          >
            {summary}
          </Text>
          <small>Đáp án chỉ mở sau khi nộp chấm.</small>
        </VStack>
        <Button
          type="button"
          onClick={onGenerate}
          disabled={
            !loaded ||
            !settings.topics.length ||
            creating ||
            generating ||
            grading
          }
        >
          {creating ? "Creating session…" : "Generate Practice"}
        </Button>
        {hasSession && (
          <Button type="button" variant="ghost" onClick={onNewSession}>
            New Session
          </Button>
        )}
      </VStack>
    </PracticePanel>
  );
}
