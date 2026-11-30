import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "./astryx/typography";
import { Heading as UIHeading } from "./astryx/typography";
import type { Question } from "../lib/content";
export function QuestionPrompt({ question }: { question: Question }) {
  const prompt = question.tokens
    ? question.prompt.slice(0, question.prompt.indexOf(":") + 1)
    : question.prompt;
  return (
    <>
      <UIHeading level={2}>{<HighlightedText text={prompt} />}</UIHeading>
      {question.tokens && (
        <VStack className="token-list" aria-label="Sentence tokens">
          {question.tokens.map((token, i) => (
            <Text key={i} type="inherit">
              {token}
            </Text>
          ))}
        </VStack>
      )}
    </>
  );
}
export function HighlightedText({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\[\[.*?\]\])/g)
        .map((part, i) =>
          part.startsWith("[[") ? (
            <mark key={i}>{part.slice(2, -2)}</mark>
          ) : (
            part
          ),
        )}
    </>
  );
}
