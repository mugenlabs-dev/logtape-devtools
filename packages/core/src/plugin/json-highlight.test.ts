import { safeStringify } from "../safe-json";
import { tokenizeJson } from "./json-highlight";

/** The coloured pieces only, as `kind text`. */
const coloured = (text: string): string[] =>
  tokenizeJson(text)
    .filter((token) => token.kind !== "text")
    .map((token) => `${token.kind} ${token.text}`);

describe("tokenizeJson", () => {
  it("tells keys from string values", () => {
    expect(coloured('{"reason": "card_declined"}')).toStrictEqual([
      "punctuation {",
      'key "reason"',
      "punctuation :",
      'string "card_declined"',
      "punctuation }",
    ]);
  });

  it("colours numbers, with a sign, a fraction or an exponent", () => {
    expect(
      coloured("[7, -2.5, 1e9, 6.02E+23]").filter((piece) => piece.startsWith("number"))
    ).toStrictEqual(["number 7", "number -2.5", "number 1e9", "number 6.02E+23"]);
  });

  it("colours true, false and null, and not words that contain them", () => {
    expect(
      coloured("[true, false, null, nullable, untrue]").filter((piece) =>
        piece.startsWith("literal")
      )
    ).toStrictEqual(["literal true", "literal false", "literal null"]);
  });

  it("keeps what is inside a string as part of the string", () => {
    expect(coloured('"a: {1, true} \\" b"')).toStrictEqual(['string "a: {1, true} \\" b"']);
  });

  it("leaves nothing out of a record's data as the panel prints it", () => {
    const text = safeStringify(
      { amount: 1899, nested: { list: [1, "two", null, true] }, reason: "card_declined" },
      2
    );

    expect(
      tokenizeJson(text)
        .map((token) => token.text)
        .join("")
    ).toBe(text);
  });
});
