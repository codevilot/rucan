import { execFile } from "node:child_process";
import { open, readlink } from "node:fs/promises";
import { basename } from "node:path";
import { promisify } from "node:util";
import { validSshDestination } from "../agent/ssh-destination.js";
import { sharedSshTarget } from "./ssh-sharing.js";
import type { ForegroundSsh } from "./working-directories.js";

const run = promisify(execFile);
const maxCommand = 8192;

async function ps(args: string[]): Promise<string> {
  return (
    await run("/bin/ps", args, { timeout: 1000, maxBuffer: maxCommand })
  ).stdout.trim();
}

async function foregroundGroup(pid: number): Promise<number | undefined> {
  const [uid, group] = (
    await ps(["-p", String(pid), "-o", "uid=", "-o", "tpgid="])
  ).split(/\s+/u);
  const id = Number(group);
  if (Number(uid) === process.getuid?.() && Number.isSafeInteger(id) && id > 0)
    return id;
  return undefined;
}

async function linuxArgs(pid: number): Promise<string[]> {
  const root = `/proc/${pid}`;
  const executable = basename(await readlink(`${root}/exe`));
  if (executable !== "ssh" && executable !== "node") return [];
  const file = await open(`${root}/cmdline`, "r");
  try {
    const buffer = Buffer.alloc(maxCommand + 1);
    const { bytesRead } = await file.read(buffer);
    if (bytesRead > maxCommand || buffer[bytesRead - 1] !== 0)
      return [executable];
    return [
      executable,
      ...buffer
        .subarray(0, bytesRead - 1)
        .toString("utf8")
        .split("\0"),
    ];
  } finally {
    await file.close();
  }
}

function displayTarget(args: readonly string[]): string | undefined {
  let index = 0;
  let account: string | undefined;
  while (index < args.length) {
    const arg = args[index];
    if (!arg) return undefined;
    if (arg === "--") {
      index++;
      break;
    }
    if (!arg.startsWith("-")) break;
    if (/^-[46qvCtTN]+$/u.test(arg)) {
      index++;
      continue;
    }
    const option = arg.slice(0, 2);
    if (option !== "-p" && option !== "-l" && option !== "-J") return undefined;
    const value = arg.slice(2) || args[++index];
    if (!value || value.startsWith("-")) return undefined;
    if (option === "-l" && account === undefined) account = value;
    index++;
  }
  const target = args[index];
  if (index !== args.length - 1 || !target) return undefined;
  if (!validSshDestination(target)) return undefined;
  const destination = account
    ? `${account}@${target.split("@").at(-1)}`
    : target;
  return validSshDestination(destination) ? destination : undefined;
}

/** Inspect the local foreground job when agent metadata lacks a usable destination. */
export async function localForegroundSsh(
  pid: number,
): Promise<ForegroundSsh | undefined> {
  try {
    const group = await foregroundGroup(pid);
    if (!group) return;
    const fields =
      process.platform === "darwin"
        ? (
            await ps([
              "-ww",
              "-p",
              String(group),
              "-o",
              "ucomm=",
              "-o",
              "args=",
            ])
          ).split(/\s+/u)
        : await linuxArgs(group);
    const [command, executable, ...args] = fields;
    if (
      command === "node" &&
      group === pid &&
      (await foregroundGroup(pid)) === group
    ) {
      const runner = args.findIndex((arg) =>
        /(?:^|\/)ssh-reconnect-runner\.[jt]s$/u.test(arg),
      );
      const target = runner >= 0 ? args[runner + 1] : undefined;
      if (target && validSshDestination(target))
        return {
          type: "destination",
          target,
          ...(args[runner + 2] === "--rucan-retry-shell"
            ? {}
            : { reconnect: true }),
        };
    }
    if (command !== "ssh" || (await foregroundGroup(pid)) !== group) return;
    const target =
      args.length === 1
        ? args[0]
        : args.length === 2 && args[0] === "--"
          ? args[1]
          : sharedSshTarget(args);
    if (!executable || basename(executable) !== "ssh")
      return { type: "unsupported" };
    if (target && validSshDestination(target))
      return { type: "destination", target };
    const label = displayTarget(args);
    return label
      ? { type: "unsupported", displayTarget: label }
      : { type: "unsupported" };
  } catch {
    // The session or foreground job may have ended during inspection.
    return undefined;
  }
}
