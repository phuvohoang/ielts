import { Progress } from "./ui/progress";
import { Input } from "./ui/input";
import { NativeSelect } from "./ui/native-select";
import { Text } from "./astryx/typography";
import { Heading as UIHeading } from "./astryx/typography";
import { VStack } from "@astryxdesign/core/VStack";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import { families, shuffle } from "../lib/content";
import {
  blankAnswers,
  gradeRecall,
  recallResult,
  wordClasses,
  type RecallAnswers,
  type RecallFeedback,
  type RecallFamily,
} from "../lib/recall";
import { record } from "../lib/db";
import { useLearning } from "../lib/store";
type Round = {
  family: RecallFamily;
  feedback: RecallFeedback;
};
export function FamilyRecall() {
  const [params] = useSearchParams();
  const selected = families.find((f) => f.id === params.get("family"));
  const [topic, setTopic] = useState("all");
  const [size, setSize] = useState("10");
  const [allForms, setAllForms] = useState(true);
  const [queue, setQueue] = useState<RecallFamily[]>(
    selected ? [selected] : [],
  );
  const [started, setStarted] = useState(!!selected);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<RecallAnswers>(blankAnswers);
  const [feedback, setFeedback] = useState<RecallFeedback | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstInput = useRef<HTMLInputElement>(null);
  const { refresh } = useLearning();
  const family = queue[index];
  function start(
    pool = families.filter((f) => topic === "all" || f.topic === topic),
  ) {
    setQueue(shuffle(pool).slice(0, Number(size)));
    setIndex(0);
    setStarted(true);
    setAnswers(blankAnswers());
    setFeedback(null);
    setRounds([]);
    setHint(false);
    setError("");
  }
  async function submit() {
    if (busy || feedback || !family) return;
    setBusy(true);
    setError("");
    const graded = gradeRecall(family, answers, allForms);
    try {
      await record({
        questionId: `recall-${family.id}`,
        family: family.id,
        type: "Word Family Recall",
        answer:
          wordClasses.map((part) => `${part}: ${answers[part]}`).join("\n") +
          (hint ? "\nRoot hint used." : ""),
        result: recallResult(graded),
        date: Date.now(),
      });
      await refresh();
      setFeedback(graded);
      setRounds((old) => [
        ...old,
        {
          family,
          feedback: graded,
        },
      ]);
    } catch {
      setError("Your answers could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function next() {
    setIndex((i) => i + 1);
    setAnswers(blankAnswers());
    setFeedback(null);
    setHint(false);
    setError("");
    // The inputs remain mounted across cards, so restore keyboard focus explicitly.
    setTimeout(() => firstInput.current?.focus(), 0);
  }
  const missed = rounds.filter(
    (round) => recallResult(round.feedback) !== "correct",
  );
  return (
    <>
      <VStack className="heading">
        <VStack className="eyebrow">WORD FAMILIES · ACTIVE RECALL</VStack>
        <UIHeading level={1}>Build the whole family.</UIHeading>
        <Text as="p">
          Type the noun, adjective, adverb and verb from memory. No answer
          choices.
        </Text>
      </VStack>
      {!started ? (
        <section className="panel">
          <UIHeading level={2}>Recall before you reveal.</UIHeading>
          <Text as="p">
            You’ll see a Vietnamese meaning and a topic. Fill all four word
            classes. Use commas for multiple forms, and type <strong>—</strong>{" "}
            or <strong>none</strong> when no common form is taught.
          </Text>
          <VStack className="filter-grid">
            <VStack className="field">
              Topic
              <NativeSelect
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label={"Topic"}
              >
                <option value="all">All topics</option>
                {[...new Set(families.map((f) => f.topic))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </NativeSelect>
            </VStack>
            <VStack className="field">
              Families per session
              <NativeSelect
                value={size}
                onChange={(e) => setSize(e.target.value)}
                aria-label={"Families per session"}
              >
                {["5", "10", "25"].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </NativeSelect>
            </VStack>
            <VStack className="field">
              Recall goal
              <NativeSelect
                value={allForms ? "all" : "one"}
                onChange={(e) => setAllForms(e.target.value === "all")}
                aria-label={"Recall goal"}
              >
                <option value="all">All taught forms · harder</option>
                <option value="one">One valid form per class</option>
              </NativeSelect>
            </VStack>
          </VStack>
          <Button onClick={() => start()}>
            Start word-family recall <ArrowRight size={16} />
          </Button>
        </section>
      ) : family ? (
        <section className="panel recall-card">
          <VStack className="section-heading">
            <Text className="badge" type="inherit">
              {family.topic} · {family.cefr}
            </Text>
            <Text className="muted" type="inherit">
              Family {index + 1} / {queue.length}
            </Text>
          </VStack>
          <Progress value={index} max={queue.length} />
          <Text className="eyebrow recall-cue-label" as="p">
            VIETNAMESE MEANING
          </Text>
          <UIHeading lang="vi" level={2}>
            {family.meaning}
          </UIHeading>
          <Text className="muted" as="p">
            {allForms
              ? "Recall every form taught in the library."
              : "Recall at least one valid form per class."}{" "}
            Separate words with commas. Type “none” if no common form is taught.
          </Text>
          {!feedback && (
            <Button
              variant="ghost"
              onClick={() => setHint(true)}
              disabled={hint}
            >
              {hint ? `Root hint: ${family.root}` : "Show root hint"}
            </Button>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <VStack className="recall-grid">
              {wordClasses.map((part, i) => (
                <VStack
                  className={`recall-field ${feedback?.[part].result ?? ""}`}
                  key={part}
                >
                  <VStack className="field">
                    <Text className="recall-class" type="inherit">
                      {part === "adjective"
                        ? "Adjective (adj)"
                        : part === "adverb"
                          ? "Adverb (adv)"
                          : part[0].toUpperCase() + part.slice(1)}
                    </Text>
                    <Input
                      aria-label={part}
                      ref={i === 0 ? firstInput : undefined}
                      autoFocus={i === 0}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={answers[part]}
                      required
                      disabled={!!feedback || busy}
                      onChange={(e) =>
                        setAnswers((old) => ({
                          ...old,
                          [part]: e.target.value,
                        }))
                      }
                      placeholder="Recall from memory…"
                    />
                  </VStack>
                  {feedback && (
                    <VStack className="recall-answer" role="status">
                      <strong>
                        {feedback[part].result === "correct"
                          ? "✓ Recalled"
                          : feedback[part].result === "review"
                            ? "Check an unlisted form"
                            : "Keep practising"}
                      </strong>
                      <Text as="p">
                        Study forms:{" "}
                        <Text type="inherit">
                          {feedback[part].expected.join(", ") ||
                            "No common form taught"}
                        </Text>
                      </Text>
                      {allForms && feedback[part].missing.length > 0 && (
                        <Text as="p">
                          Missing: {feedback[part].missing.join(", ")}
                        </Text>
                      )}
                      {feedback[part].result === "review" && (
                        <Text as="p">
                          This word is outside the study list. Verify it before
                          marking it correct in your Error Bank.
                        </Text>
                      )}
                    </VStack>
                  )}
                </VStack>
              ))}
            </VStack>
            {!feedback && (
              <Button
                type="submit"
                disabled={
                  busy || wordClasses.some((part) => !answers[part].trim())
                }
              >
                {busy ? "Saving…" : "Check all four forms"}
              </Button>
            )}
          </form>
          {error && (
            <Text role="alert" as="p">
              {error}
            </Text>
          )}
          {feedback && (
            <VStack className="feedback">
              <UIHeading level={3}>
                {family.root} ·{" "}
                {
                  wordClasses.filter(
                    (part) => feedback[part].result === "correct",
                  ).length
                }{" "}
                / 4 word classes recalled
              </UIHeading>
              <Text as="p">{family.examples[0]}</Text>
              {family.mistakes.slice(1).map((note) => (
                <Text key={note} as="p">
                  {note}
                </Text>
              ))}
              <Button onClick={next}>
                {index === queue.length - 1
                  ? "View recall summary"
                  : "Next family"}{" "}
                <ArrowRight size={16} />
              </Button>
            </VStack>
          )}
          <Button
            variant="ghost"
            className="end-session"
            onClick={() => setIndex(queue.length)}
          >
            End recall session
          </Button>
        </section>
      ) : (
        <section className="panel">
          <UIHeading level={2}>Recall session complete.</UIHeading>
          <Text as="p">
            {rounds.length} families attempted · {rounds.length - missed.length}{" "}
            fully recalled · {missed.length} to revisit
          </Text>
          <VStack className="actions">
            <Button
              disabled={!missed.length}
              onClick={() => start(missed.map((round) => round.family))}
            >
              <RotateCcw size={16} /> Retry missed families
            </Button>
            <Button variant="outline" onClick={() => setStarted(false)}>
              New recall session
            </Button>
            <Link className="button button-outline" to="/errors">
              Open Error Bank
            </Link>
          </VStack>
        </section>
      )}
      <Link className="button button-ghost" to="/families">
        Back to word-family library
      </Link>
    </>
  );
}
