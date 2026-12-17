import { memo, useMemo } from "react";
import { theme } from "./theme";

export type JsonTokenKind = "key" | "literal" | "number" | "punctuation" | "string" | "text";

export interface JsonToken {
  kind: JsonTokenKind;
  /** Where the token starts in the text. */
  start: number;
  text: string;
}

/**
 * A string, a number, `true`/`false`/`null`, or a bracket, comma or colon. A
 * string that a colon follows is a key.
 */
const TOKEN =
  /(?<string>"(?:\\.|[^"\\\n])*"?)(?=(?<colon>\s*:)?)|(?<number>-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(?<literal>true|false|null)\b|(?<punctuation>[{}[\],:])/gu;

const kindOf = (groups: Record<string, string | undefined>): JsonTokenKind => {
  if (groups.string !== undefined) {
    return groups.colon === undefined ? "string" : "key";
  }
  if (groups.number !== undefined) {
    return "number";
  }
  return groups.literal === undefined ? "punctuation" : "literal";
};

/**
 * Splits text into coloured pieces, in order and with nothing left out:
 * joined, the pieces are the text. It does not need the text to be valid JSON:
 * a record's data is printed with placeholders for what JSON cannot hold.
 */
export const tokenizeJson = (text: string): JsonToken[] => {
  const tokens: JsonToken[] = [];
  let end = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > end) {
      tokens.push({ kind: "text", start: end, text: text.slice(end, match.index) });
    }
    tokens.push({ kind: kindOf(match.groups ?? {}), start: match.index, text: match[0] });
    end = match.index + match[0].length;
  }
  if (end < text.length) {
    tokens.push({ kind: "text", start: end, text: text.slice(end) });
  }
  return tokens;
};

/** The text with its JSON tokens coloured. Renders inline: wrap it in a `pre`. */
export const JsonHighlight = memo(({ text }: { text: string }) => {
  const tokens = useMemo(() => tokenizeJson(text), [text]);
  return (
    <>
      {tokens.map((token) =>
        token.kind === "text" ? (
          token.text
        ) : (
          <span key={token.start} style={{ color: theme.colors.json[token.kind] }}>
            {token.text}
          </span>
        )
      )}
    </>
  );
});
