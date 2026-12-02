import { Writable } from "node:stream";
import { expect, it } from "vitest";
import { geometry, Screen } from "../apps/cli/src/terminal/screen.js";

it("keeps outer mouse tracking stable until a text drag ends", () => {
  const chunks: string[] = [];
  const output = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      chunks.push(chunk.toString("utf8"));
      callback();
    },
  });
  const screen = new Screen(output);
  const model = {
    layout: geometry(24, 100),
    header: "Rucan",
    footer: "",
    sidebarLines: [],
    snapshot: undefined,
    showCursor: false,
  };

  screen.draw({ ...model, sidebarDragEnabled: true });
  expect(chunks.splice(0).join("")).toContain("\x1b[?1003h");
  screen.draw({ ...model, selectingText: true });
  expect(chunks.splice(0).join("")).not.toContain("\x1b[?1003l");
  screen.draw(model);
  expect(chunks.join("")).toContain("\x1b[?1003l");
  output.destroy();
});
