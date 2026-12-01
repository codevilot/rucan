import { createHash, randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { mkdir, open, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { localSocketPath } from "../agent/local.js";
import { configPath } from "../config/load.js";
import type { NativeWorkspace } from "./workspaces.js";

const maxWorkspaces = 128;
const maxBytes = 2 + maxWorkspaces * 39;
const workspaceId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;

export class WorkspaceOrder {
  readonly #directory = join(dirname(configPath()), "workspace-order");
  readonly #file: string;
  #saved: string | undefined;

  constructor(host: string | undefined) {
    const scope = host ? `ssh:${host}` : `socket:${localSocketPath()}`;
    const key = createHash("sha256").update(scope).digest("hex");
    this.#file = join(this.#directory, `${key}.json`);
  }

  async restore(
    workspaces: readonly NativeWorkspace[],
  ): Promise<NativeWorkspace[]> {
    const ids = await this.#read();
    this.#saved = ids && JSON.stringify(ids);
    const remaining = new Map(
      workspaces.map((workspace) => [workspace.id, workspace]),
    );
    const result: NativeWorkspace[] = [];
    for (const id of ids ?? []) {
      const workspace = remaining.get(id);
      if (workspace) {
        result.push(workspace);
        remaining.delete(id);
      }
    }
    return [...result, ...remaining.values()];
  }

  async save(workspaces: readonly NativeWorkspace[]): Promise<void> {
    if (workspaces.length > maxWorkspaces) return;
    const encoded = JSON.stringify(workspaces.map(({ id }) => id));
    if (encoded === this.#saved) return;
    const temporary = join(this.#directory, randomUUID());
    try {
      await mkdir(this.#directory, { mode: 0o700, recursive: true });
      await writeFile(temporary, encoded, { mode: 0o600, flag: "wx" });
      await rename(temporary, this.#file);
      this.#saved = encoded;
    } catch {
      // A read-only or unavailable state directory must not block the UI.
    } finally {
      await unlink(temporary).catch(() => {});
    }
  }

  async #read(): Promise<string[] | undefined> {
    try {
      const file = await open(
        this.#file,
        constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
      );
      try {
        if (!(await file.stat()).isFile()) return;
        const buffer = Buffer.alloc(maxBytes + 1);
        const { bytesRead } = await file.read(buffer);
        if (bytesRead > maxBytes) return;
        const parsed: unknown = JSON.parse(
          buffer.toString("utf8", 0, bytesRead),
        );
        if (!Array.isArray(parsed) || parsed.length > maxWorkspaces) return;
        if (
          parsed.every(
            (id): id is string =>
              typeof id === "string" && workspaceId.test(id),
          )
        )
          return parsed;
      } finally {
        await file.close();
      }
    } catch {
      // Sessions remain available even if their saved order cannot be read.
    }
    return undefined;
  }
}
