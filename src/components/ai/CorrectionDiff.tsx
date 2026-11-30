import { Text } from "../astryx/typography";
import { diffWordsWithSpace } from "diff";
export function CorrectionDiff({
  answer,
  correction,
}: {
  answer: string;
  correction: string;
}) {
  return (
    <Text className="answer-diff" aria-label="Answer correction" as="p">
      {diffWordsWithSpace(answer, correction).map((part, i) =>
        part.removed ? (
          <del key={i}>
            <Text className="sr-only" type="inherit">
              Removed:{" "}
            </Text>
            {part.value}
          </del>
        ) : part.added ? (
          <ins key={i}>
            <Text className="sr-only" type="inherit">
              Added:{" "}
            </Text>
            {part.value}
          </ins>
        ) : (
          <Text key={i} type="inherit">
            {part.value}
          </Text>
        ),
      )}
    </Text>
  );
}
