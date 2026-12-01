import { expect, it } from "vitest";
import {
  TextSelection,
  type SelectionArea,
} from "../apps/cli/src/terminal/text-selection.js";

function area(line: string): SelectionArea {
  return {
    x: 1,
    y: 2,
    width: 100,
    height: 1,
    grid: {
      rows: 1,
      cols: 100,
      lines: [[[100, line, [0, -1, -1]]]],
      cursorHidden: false,
      applicationCursor: false,
      applicationKeypad: false,
      bracketedPaste: true,
      mouse: "none",
      mouseEncoding: "default",
    },
  };
}

it("excludes prose immediately after a parenthesized URL from the click target", () => {
  const url = "https://github.com/example/project/pull/53";
  const viewport = area(`(${url})을 올렸습니다.`);
  expect(
    new TextSelection(viewport, { row: 2, col: 10 }).webAddressAtStart(),
  ).toBe(url);
  expect(
    new TextSelection(viewport, {
      row: 2,
      col: url.length + 2,
    }).webAddressAtStart(),
  ).toBeUndefined();
});

it("keeps balanced parentheses and IPv6 brackets inside a URL", () => {
  const url = "https://[2001:db8::1]/wiki/Example_(topic)";
  const viewport = area(`[${url}]에서`);
  expect(
    new TextSelection(viewport, { row: 2, col: 10 }).webAddressAtStart(),
  ).toBe(url);
});

it("keeps copied text highlighted across redraws until its cells change", () => {
  const selection = new TextSelection(
    area("copied text"),
    { row: 2, col: 1 },
    { row: 2, col: 6 },
  );
  const rows = selection.rows();
  expect(selection.stillVisible(area("copied again"), rows)).toBe(true);
  expect(selection.stillVisible(area("edited text"), rows)).toBe(false);
});
