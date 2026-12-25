import { expect, it } from "vitest";
import { toPlainText } from "./plain-text";

it.each([
  ["links", "See [Parfetts](/work/parfetts) or [email him](mailto:hello@ryankwan.dev).", "See Parfetts or email him."],
  ["bold, italics and code", "He uses **Next.js**, *Motion* and `zod`.", "He uses Next.js, Motion and zod."],
  ["lists", "He has:\n\n- React\n- Vue\n\nAsk for more.", "He has: React Vue Ask for more."],
  ["names with underscores", "Set snake_case_names and 2 * 3 * 4.", "Set snake_case_names and 2 * 3 * 4."],
])("reads %s as plain words", (_name, markdown, expected) => {
  expect(toPlainText(markdown)).toBe(expected);
});
