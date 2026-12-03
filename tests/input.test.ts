import { expect, it } from "vitest";
import { InputRouter } from "../apps/cli/src/terminal/input.js";

it("leaves application control keys and arrows intact", () => {
  const router = new InputRouter();
  const bytes = Buffer.from("\x03\x07\t\x1b[A");
  expect([...router.route(bytes)]).toEqual([{ type: "bytes", bytes }]);
});

it("recognizes split paste delimiters without intercepting control keys inside a paste", () => {
  const router = new InputRouter();
  expect([...router.route(Buffer.from("\x1b"))]).toEqual([]);
  expect([...router.route(Buffer.from("[200~\x07\x1b[201"))]).toEqual([
    { type: "paste-start" },
    { type: "bytes", bytes: Buffer.of(7) },
  ]);
  expect([...router.route(Buffer.from("~"))]).toEqual([{ type: "paste-end" }]);
});

it("passes F12 through and opens the palette with split Alt+Space", () => {
  const router = new InputRouter();
  const bytes = Buffer.from("\x1b[24~");
  expect([...router.route(bytes)]).toEqual([{ type: "bytes", bytes }]);
  expect([...router.route(Buffer.from("\x1b"))]).toEqual([]);
  expect([...router.route(Buffer.from(" "))]).toEqual([{ type: "palette" }]);
});

it("parses split SGR mouse reports and allows lone Escape to be forwarded", () => {
  const router = new InputRouter();
  expect([...router.route(Buffer.from("\x1b[<0;10"))]).toEqual([]);
  expect([...router.route(Buffer.from(";5M"))]).toEqual([
    { type: "mouse", button: 0, col: 10, row: 5, release: false },
  ]);
  expect([...router.route(Buffer.of(27))]).toEqual([]);
  expect(router.takePending()).toEqual(Buffer.of(27));
});

it.each([3, 9])(
  "opens the palette for split CSI-u Space with modifier %i",
  (modifier) => {
    const router = new InputRouter();
    expect([...router.route(Buffer.from("\x1b[32;"))]).toEqual([]);
    expect([...router.route(Buffer.from(`${modifier}u`))]).toEqual([
      { type: "palette" },
    ]);
  },
);

it("preserves shortcut bytes inside paste and forwards other CSI-u keys", () => {
  const router = new InputRouter();
  const shortcut = Buffer.from("\x1b[32;9u");
  expect([
    ...router.route(
      Buffer.concat([
        Buffer.from("\x1b[200~"),
        shortcut,
        Buffer.from("\x1b[201~"),
      ]),
    ),
  ]).toEqual([
    { type: "paste-start" },
    { type: "bytes", bytes: shortcut },
    { type: "paste-end" },
  ]);
  const controlSpace = Buffer.from("\x1b[32;5u");
  expect([...router.route(controlSpace)]).toEqual([
    { type: "bytes", bytes: controlSpace },
  ]);
});

it("routes split and repeated workspace shortcuts without consuming paste bytes", () => {
  const router = new InputRouter();
  const up = Buffer.from("\x1b[1;3A");
  const down = Buffer.from("\x1b[1;9B");
  expect([...router.route(up.subarray(0, 5))]).toEqual([]);
  expect([...router.route(Buffer.concat([up.subarray(5), down]))]).toEqual([
    { type: "workspace-step", offset: -1, bytes: up },
    { type: "workspace-step", offset: 1, bytes: down },
  ]);
  expect([
    ...router.route(
      Buffer.concat([Buffer.from("\x1b[200~"), up, Buffer.from("\x1b[201~")]),
    ),
  ]).toEqual([
    { type: "paste-start" },
    { type: "bytes", bytes: up },
    { type: "paste-end" },
  ]);
});

it.each(["[", "O"])(
  "recognizes Escape-prefixed %s arrows while preserving plain arrows",
  (prefix) => {
    const router = new InputRouter();
    const plain = Buffer.from(`\x1b${prefix}A\x1b${prefix}B`);
    const up = Buffer.from(`\x1b\x1b${prefix}A`);
    const down = Buffer.from(`\x1b\x1b${prefix}B`);
    expect([...router.route(plain)]).toEqual([{ type: "bytes", bytes: plain }]);
    expect([...router.route(down.subarray(0, 2))]).toEqual([]);
    expect([...router.route(Buffer.concat([down.subarray(2), up]))]).toEqual([
      { type: "workspace-step", offset: 1, bytes: down },
      { type: "workspace-step", offset: -1, bytes: up },
    ]);
  },
);

it("recovers mouse framing after Escape or CSI was flushed", () => {
  for (const [prefix, suffix] of [
    ["\x1b", "[<"],
    ["\x1b[", "<"],
  ] as const) {
    const router = new InputRouter();
    expect([...router.route(Buffer.from(prefix))]).toEqual([]);
    expect(router.expirePending()).toEqual(Buffer.from(prefix));
    expect([...router.route(Buffer.from(`${suffix}35;48;36Mtyped`))]).toEqual([
      { type: "mouse", button: 35, col: 48, row: 36, release: false },
      { type: "bytes", bytes: Buffer.from("typed") },
    ]);
  }
});

it("drops broken mouse frames and keeps the next key or report", () => {
  const router = new InputRouter();
  expect([...router.route(Buffer.from("\x1b[<35;48;"))]).toEqual([]);
  expect(router.pendingMouseReport).toBe(true);
  expect([...router.route(Buffer.from("\x1b[<35;42;36Mtyped"))]).toEqual([
    { type: "mouse", button: 35, col: 42, row: 36, release: false },
    { type: "bytes", bytes: Buffer.from("typed") },
  ]);
  expect([...router.route(Buffer.from("\x1b[<1234;1;1Mtyped"))]).toEqual([
    { type: "bytes", bytes: Buffer.from("typed") },
  ]);
});

it("keeps trackpad mouse reports out of the pasted shell input", () => {
  const router = new InputRouter();
  expect([...router.route(Buffer.from("\x1b[200~first\x1b[<65;41;"))]).toEqual([
    { type: "paste-start" },
    { type: "bytes", bytes: Buffer.from("first") },
  ]);
  expect([
    ...router.route(Buffer.from("44M\x1b[<65;41;44Mlast\x1b[201~")),
  ]).toEqual([
    { type: "bytes", bytes: Buffer.from("last") },
    { type: "paste-end" },
  ]);
});
