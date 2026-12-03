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
): { event?: MouseEvent; length: number } | "incomplete" | undefined {
  if (!bytes.subarray(0, mouseStart.length).equals(mouseStart)) return;
  let end = mouseStart.length;
  // A mouse frame is bounded to the prefix, three numeric fields and a final byte.
  while (end < Math.min(bytes.length, 32)) {
    const byte = bytes[end];
    if (byte === 0x4d || byte === 0x6d) {
      const report = bytes.subarray(mouseStart.length, end).toString("latin1");
      const match = /^(\d{1,3});(\d{1,5});(\d{1,5})$/u.exec(report);
      const length = end + 1;
      if (!match) return { length };
      const [, button, col, row] = match;
      return {
        event: {
          button: Number(button),
          col: Number(col),
          row: Number(row),
          release: byte === 0x6d,
        },
        length,
      };
    }
    if (byte !== 0x3b && (byte === undefined || byte < 0x30 || byte > 0x39))
      return { length: end };
    end++;
  }
  return end < 32 ? "incomplete" : { length: end };
}

/** Recognize workspace shortcuts, the palette shortcut, bracketed paste, and the outer terminal's SGR mouse reports. */
export class InputRouter {
  #paste = false;
  #tail = Buffer.alloc(0);
  #expiredMousePrefix: Buffer = Buffer.alloc(0);

  get pasting(): boolean {
    return this.#paste;
  }

  get hasPending(): boolean {
    return !this.#paste && this.#tail.length > 0;
  }

  get pendingMouseReport(): boolean {
    return this.#tail.subarray(0, mouseStart.length).equals(mouseStart);
  }

  takePending(): Buffer {
    const result = this.#tail;
    this.#tail = Buffer.alloc(0);
    return result;
  }

  expirePending(): Buffer {
    const bytes = this.takePending();
    if (
      bytes.length > 0 &&
      bytes.length < mouseStart.length &&
      mouseStart.subarray(0, bytes.length).equals(bytes)
    )
      this.#expiredMousePrefix = bytes;
    return bytes;
  }

  *route(chunk: Buffer): Generator<TerminalInput> {
    let tail = this.takePending();
    const expired = this.#expiredMousePrefix;
    this.#expiredMousePrefix = Buffer.alloc(0);
    const suffix = mouseStart.subarray(expired.length);
    if (expired.length && chunk.subarray(0, suffix.length).equals(suffix))
      tail = expired;
    const input = tail.length > 0 ? Buffer.concat([tail, chunk]) : chunk;
    let start = 0;
    for (let index = 0; index < input.length; index++) {
      const byte = input[index];
      let event: TerminalInput | undefined;
      let length = 1;
      let incomplete = false;
      let discard = false;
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
        } else {
          const mouse = mouseReport(remainder);
          if (mouse === "incomplete") incomplete = true;
          else if (mouse) {
            if (mouse.event && !this.#paste)
              event = { type: "mouse", ...mouse.event };
            else discard = true;
            length = mouse.length;
          }
        }
      }
      if (!event && !incomplete && !discard) continue;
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
