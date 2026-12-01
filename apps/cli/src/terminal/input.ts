const pasteStart = Buffer.from("\x1b[200~");
const pasteEnd = Buffer.from("\x1b[201~");
const shortcuts = [
  { bytes: Buffer.from("\x1b "), event: { type: "palette" } as const },
  ...[3, 9].flatMap((modifier) => [
    {
      bytes: Buffer.from(`\x1b[32;${modifier}u`),
      event: { type: "palette" } as const,
    },
    {
      bytes: Buffer.from(`\x1b[1;${modifier}A`),
      event: { type: "workspace-step", offset: -1 } as const,
    },
    {
      bytes: Buffer.from(`\x1b[1;${modifier}B`),
      event: { type: "workspace-step", offset: 1 } as const,
    },
  ]),
  ...["[", "O"].flatMap((arrowPrefix) => [
    {
      bytes: Buffer.from(`\x1b\x1b${arrowPrefix}A`),
      event: { type: "workspace-step", offset: -1 } as const,
    },
    {
      bytes: Buffer.from(`\x1b\x1b${arrowPrefix}B`),
      event: { type: "workspace-step", offset: 1 } as const,
    },
  ]),
];
const mouseStart = Buffer.from("\x1b[<");

export interface MouseEvent {
  button: number;
  col: number;
  row: number;
  release: boolean;
}

export type TerminalInput =
  | { type: "bytes"; bytes: Buffer }
  | { type: "palette" }
  | { type: "workspace-step"; offset: -1 | 1; bytes: Buffer }
  | { type: "paste-start" | "paste-end" }
  | ({ type: "mouse" } & MouseEvent);

function mouseReport(
  bytes: Buffer,
): { event: MouseEvent; length: number } | "incomplete" | undefined {
  const prefix = bytes.subarray(0, mouseStart.length);
  if (!mouseStart.subarray(0, prefix.length).equals(prefix)) return undefined;
  const text = bytes.subarray(0, 32).toString("latin1");
  const match = /^\x1b\[<(\d{1,3});(\d{1,5});(\d{1,5})([Mm])/u.exec(text);
  if (match) {
    const [, button, col, row, action] = match;
    return {
      event: {
        button: Number(button),
        col: Number(col),
        row: Number(row),
        release: action === "m",
      },
      length: match[0].length,
    };
  }
  return bytes.length < 32 && /^(?:\x1b|\x1b\[|\x1b\[<[\d;]*)$/u.test(text)
    ? "incomplete"
    : undefined;
}

/** Recognize workspace shortcuts, the palette shortcut, bracketed paste, and the outer terminal's SGR mouse reports. */
export class InputRouter {
  #paste = false;
  #tail = Buffer.alloc(0);

  get pasting(): boolean {
    return this.#paste;
  }

  get hasPending(): boolean {
    return !this.#paste && this.#tail.length > 0;
  }

  takePending(): Buffer {
    const result = this.#tail;
    this.#tail = Buffer.alloc(0);
    return result;
  }

  *route(chunk: Buffer): Generator<TerminalInput> {
    const tail = this.takePending();
    const input = tail.length > 0 ? Buffer.concat([tail, chunk]) : chunk;
    let start = 0;
    for (let index = 0; index < input.length; index++) {
      const byte = input[index];
      let event: TerminalInput | undefined;
      let length = 1;
      let incomplete = false;
      if (byte === 0x1b) {
        const remainder = input.subarray(index);
        const shortcut = this.#paste
          ? undefined
          : shortcuts.find(({ bytes }) =>
              bytes
                .subarray(0, remainder.length)
                .equals(remainder.subarray(0, bytes.length)),
            );
        const marker = this.#paste ? pasteEnd : pasteStart;
        const candidate = remainder.subarray(0, marker.length);
        if (shortcut) {
          if (remainder.length < shortcut.bytes.length) incomplete = true;
          else {
            event =
              shortcut.event.type === "workspace-step"
                ? { ...shortcut.event, bytes: shortcut.bytes }
                : shortcut.event;
            length = shortcut.bytes.length;
          }
        } else if (marker.subarray(0, candidate.length).equals(candidate)) {
          if (candidate.length < marker.length) {
            incomplete = true;
          } else {
            this.#paste = !this.#paste;
            event = { type: this.#paste ? "paste-start" : "paste-end" };
            length = marker.length;
          }
        } else if (!this.#paste) {
          const mouse = mouseReport(remainder);
          if (mouse === "incomplete") incomplete = true;
          else if (mouse) {
            event = { type: "mouse", ...mouse.event };
            length = mouse.length;
          }
        }
      }
      if (!event && !incomplete) continue;
      if (index > start)
        yield { type: "bytes", bytes: input.subarray(start, index) };
      if (incomplete) {
        this.#tail = Buffer.from(input.subarray(index));
        return;
      }
      if (event) yield event;
      index += length - 1;
      start = index + 1;
    }
    if (start < input.length)
      yield { type: "bytes", bytes: input.subarray(start) };
  }
}
