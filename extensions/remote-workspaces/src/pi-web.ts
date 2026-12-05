import { posix } from "node:path";
import type { ExtensionContext, ExtensionUIContext } from "@earendil-works/pi-coding-agent";
import type { PersistedSessionState } from "./config.js";
import type { DirectoryEntry, RemoteClient, TextOutput } from "./remote.js";

export const PI_WEB_SESSION_LIVENESS_KEY = "@agegr/pi-web/session-liveness/v1";

export const PI_WEB_COMMAND_STATUS_KEYS = [
  "command:/remote",
  "command:/remote files",
  "command:/remote git",
  "command:/remote test",
  "command:/remote unbind",
] as const;

export interface PiWebLivenessProvider {
  name: string;
  sessionId: string;
  sessionFile?: string;
  isActive(): boolean;
}

export interface PiWebLivenessRegistry {
  version: 1;
  register(provider: PiWebLivenessProvider): () => void;
}

function getPiWebLivenessRegistry(): PiWebLivenessRegistry | undefined {
  const candidate = (globalThis as Record<PropertyKey, unknown>)[Symbol.for(PI_WEB_SESSION_LIVENESS_KEY)];
  if (!candidate || typeof candidate !== "object") return undefined;
  const reg = candidate as Partial<PiWebLivenessRegistry>;
  if (reg.version === 1 && typeof reg.register === "function") {
    return reg as PiWebLivenessRegistry;
  }
  return undefined;
}

/**
 * True when running inside `@agegr/pi-web` (which initializes its global
 * session-liveness v1 registry at server startup) or when explicitly forced.
 */
export function isPiWebHost(): boolean {
  if (process.env.PI_REMOTE_FORCE_PI_WEB_UI === "1") return true;
  if (process.env.PI_REMOTE_FORCE_PI_WEB_UI === "0") return false;
  return Boolean(getPiWebLivenessRegistry());
}

/**
 * Manages a session-scoped liveness lease in `pi-web` so active background
 * dashboards or interactive SSH dialogs prevent 10-minute idle eviction.
 */
export class PiWebLivenessLease {
  private currentKey = "";
  private releaseFn: (() => void) | undefined;

  constructor(
    private readonly name: string,
    private readonly isActive: () => boolean,
  ) {}

  sync(ctx: Pick<ExtensionContext, "sessionManager">): void {
    const registry = getPiWebLivenessRegistry();
    if (!registry) return;
    let sessionId = "";
    let sessionFile = "";
    try {
      sessionId = ctx.sessionManager?.getSessionId?.()?.trim() ?? "";
      sessionFile = ctx.sessionManager?.getSessionFile?.()?.trim() ?? "";
    } catch {
      return;
    }
    if (!sessionId) return;
    const nextKey = `${sessionId}\0${sessionFile}`;
    if (this.currentKey === nextKey && this.releaseFn) return;
    this.dispose();
    try {
      this.releaseFn = registry.register({
        name: this.name,
        sessionId,
        ...(sessionFile ? { sessionFile } : {}),
        isActive: () => Boolean(this.isActive()),
      });
      this.currentKey = nextKey;
    } catch {
      // Never block extension startup if host liveness contract changes.
      this.releaseFn = undefined;
      this.currentKey = "";
    }
  }

  dispose(): void {
    const release = this.releaseFn;
    this.releaseFn = undefined;
    this.currentKey = "";
    try {
      release?.();
    } catch { /* Ignore release errors on shutdown. */ }
  }
}

export function compactRemotePath(root: string, home?: string): string {
  const cleanHome = home?.replace(/\/+$/, "") ?? "";
  let display = root;
  if (cleanHome && root === cleanHome) {
    display = "~";
  } else if (cleanHome && root.startsWith(`${cleanHome}/`)) {
    display = `~${root.slice(cleanHome.length)}`;
  }
  if (display.length > 36) {
    return `…${display.slice(-35)}`;
  }
  return display;
}

function compactSingleLine(text: string, maxChars = 32): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= maxChars) return flat;
  return `${flat.slice(0, maxChars - 1)}…`;
}

export interface PiWebStatusSnapshot {
  statuses: Record<string, string | undefined>;
  widget: string[] | undefined;
}

export function buildPiWebStatusSnapshot(state: PersistedSessionState): PiWebStatusSnapshot {
  const statuses: Record<string, string | undefined> = {
    "pi-remote": undefined,
    "command:/remote": undefined,
    "command:/remote files": undefined,
    "command:/remote git": undefined,
    "command:/remote test": undefined,
    "command:/remote unbind": undefined,
  };

  if (state.mode === "local") {
    statuses["command:/remote"] = "SSH: local";
    return { statuses, widget: undefined };
  }

  if (state.mode === "blocked") {
    statuses["command:/remote"] = `⚠ SSH unavailable · ${compactSingleLine(state.error, 28)}`;
    statuses["command:/remote unbind"] = "Back to local";
    return {
      statuses,
      // 4 lines (> DEFAULT_EXPANDED_WIDGET_LINES=3 in pi-web) keeps the widget
      // collapsed as a compact shelf trigger until the user clicks to expand.
      widget: [
        "\x1b[31m⚠ SSH Remote workspace unavailable\x1b[0m",
        `Reason: ${state.error}`,
        "Protection: tools were blocked from falling back to the local folder",
        "Recover: click “Back to local” or click the status bar to switch workspace",
      ],
    };
  }

  const { workspace, probe } = state.binding;
  statuses["command:/remote"] = `● SSH ${workspace.host} · ${compactRemotePath(probe.root, probe.home)}`;
  statuses["command:/remote files"] = "Remote files";
  if (probe.git) statuses["command:/remote git"] = "Git Status";
  statuses["command:/remote test"] = "Probe connection";
  statuses["command:/remote unbind"] = "Back to local";

  return {
    statuses,
    widget: [
      `\x1b[32m●\x1b[0m \x1b[1m${workspace.name}\x1b[0m [${workspace.id}]`,
      `Host: \x1b[36m${workspace.host}\x1b[0m (${probe.hostname})`,
      `Folder: \x1b[33m${probe.root}\x1b[0m`,
      `Environment: Python ${probe.python} · git ${probe.git ? "\x1b[32m✓\x1b[0m" : "\x1b[90m×\x1b[0m"} · rg ${probe.ripgrep ? "\x1b[32m✓\x1b[0m" : "\x1b[90m×\x1b[0m"}`,
    ],
  };
}

export function applyStatusPresentation(
  ui: Pick<ExtensionUIContext, "setStatus" | "setWidget">,
  state: PersistedSessionState,
  options: { nativeMode: boolean; piWeb?: boolean },
): void {
  const piWeb = options.piWeb ?? (options.nativeMode && isPiWebHost());
  if (options.nativeMode && piWeb) {
    const snapshot = buildPiWebStatusSnapshot(state);
    for (const [key, value] of Object.entries(snapshot.statuses)) {
      ui.setStatus(key, value);
    }
    ui.setWidget("pi-remote", snapshot.widget);
    return;
  }

  for (const key of PI_WEB_COMMAND_STATUS_KEYS) {
    ui.setStatus(key, undefined);
  }
  const text = state.mode === "remote"
    ? `SSH ${state.binding.workspace.host} · ${state.binding.probe.root}`
    : state.mode === "blocked"
      ? `SSH blocked: ${state.error}`
      : undefined;
  ui.setStatus("pi-remote", text);
  if (options.nativeMode) {
    ui.setWidget("pi-remote", text ? [text, "/remote — Switch workspace / remote files / Git / settings"] : undefined);
  }
}

export function normalizeWorkspaceRelPath(input: string, root?: string): string {
  const trimmed = input.trim().replace(/\\/g, "/");
  if (!trimmed || trimmed === "." || trimmed === "/") return ".";
  let candidate = trimmed;
  if (root) {
    const cleanRoot = root.replace(/\/+$/, "");
    if (candidate === cleanRoot) return ".";
    if (candidate.startsWith(`${cleanRoot}/`)) {
      candidate = candidate.slice(cleanRoot.length + 1);
    }
  }
  const normalized = posix.normalize(candidate).replace(/^\/+/, "");
  if (!normalized || normalized === ".") return ".";
  if (normalized === ".." || normalized.startsWith("../")) {
    throw new Error(`Path must stay inside the remote workspace root:${input}`);
  }
  return normalized;
}

const MAX_INLINE_EDITOR_BYTES = 512 * 1024;
const PREVIEW_HEAD_BYTES = 32 * 1024;

export function parseGrepOutputLine(line: string): { path: string; lineNumber: number; snippet: string } | null {
  const match = /^(.+?):(\d+):(?:\s|$)(.*)$/.exec(line);
  if (!match) return null;
  return { path: match[1]!, lineNumber: Number(match[2]), snippet: match[3] ?? "" };
}

export async function openRemoteFileEditor(
  client: RemoteClient,
  relPath: string,
  ui: Pick<ExtensionUIContext, "editor" | "confirm" | "notify">,
): Promise<{ saved: boolean }> {
  const file = await client.read(relPath, undefined, { maxEditableBytes: MAX_INLINE_EDITOR_BYTES, previewBytes: PREVIEW_HEAD_BYTES });
  const raw = Buffer.from(file.data, "base64");
  if (raw.subarray(0, 8192).includes(0)) {
    ui.notify(`Binary file (${file.totalBytes ?? raw.length} bytes), cannot be opened in the text editor:${relPath}`, "warning");
    return { saved: false };
  }
  if (file.preview || raw.length > MAX_INLINE_EDITOR_BYTES) {
    const totalBytes = file.totalBytes ?? raw.length;
    const preview = new TextDecoder("utf-8", { fatal: false }).decode(raw.subarray(0, PREVIEW_HEAD_BYTES));
    await ui.editor(
      `${client.workspace.host}:${relPath}(large file ${(totalBytes / 1024).toFixed(1)} KiB · read-only preview of first 32 KiB)`,
      preview,
    );
    return { saved: false };
  }
  const hasBom = raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
  let body: string;
  try {
    body = new TextDecoder("utf-8", { fatal: true }).decode(hasBom ? raw.subarray(3) : raw);
  } catch {
    ui.notify(`Not a UTF-8 file, cannot be safely edited in the text editor:${relPath}`, "warning");
    return { saved: false };
  }
  const crlf = body.includes("\r\n") && !body.replaceAll("\r\n", "").includes("\n");
  const normalizedOriginal = crlf ? body.replaceAll("\r\n", "\n") : body;

  const edited = await ui.editor(`${client.workspace.host}:${relPath}(save writes to the remote; cancel discards)`, normalizedOriginal);
  if (edited === undefined) return { saved: false };
  const normalizedEdited = edited.replaceAll("\r\n", "\n");
  if (normalizedEdited === normalizedOriginal) {
    ui.notify(`File unchanged: ${relPath}`, "info");
    return { saved: false };
  }
  const payload = `${hasBom ? "\uFEFF" : ""}${crlf ? normalizedEdited.replaceAll("\n", "\r\n") : normalizedEdited}`;
  try {
    await client.write(relPath, payload, file.etag);
    ui.notify(`Saved remote file: ${relPath}`, "info");
    return { saved: true };
  } catch (error) {
    const message = (error as Error).message;
    if (/changed remotely|conflict/i.test(message)) {
      const overwrite = await ui.confirm("Remote file conflict", `Remote file ${relPath} was modified while you were editing. Overwrite it anyway?`);
      if (overwrite) {
        await client.write(relPath, payload);
        ui.notify(`Overwrote remote file: ${relPath}`, "info");
        return { saved: true };
      }
      ui.notify(`Overwrite cancelled: ${relPath}`, "warning");
      return { saved: false };
    }
    throw error;
  }
}

export async function browseRemoteFiles(
  client: RemoteClient,
  root: string,
  _hasRipgrep: boolean,
  ui: Pick<ExtensionUIContext, "select" | "input" | "editor" | "confirm" | "notify">,
  initialPath = ".",
): Promise<void> {
  let currentDir = normalizeWorkspaceRelPath(initialPath, root);
  if (currentDir !== ".") {
    const stat = await client.rpc<{ exists: boolean; directory: boolean }>("stat", { path: currentDir });
    if (!stat.exists) throw new Error(`Remote path does not exist: ${currentDir}`);
    if (!stat.directory) {
      await openRemoteFileEditor(client, currentDir, ui);
      return;
    }
  }

  while (true) {
    const entries = await client.list(currentDir);
    const upItem = currentDir !== "." ? "⬆ Up to parent folder (..)" : undefined;
    const findItem = "🔍 Search by file name (find)";
    const grepItem = "🔎 Search by content (grep)";
    const createItem = "➕ New file in current folder";
    const mkdirItem = "📁 New folder in current folder";
    const manageItem = entries.length > 0 ? "⚙ Rename / delete an entry in this folder" : undefined;

    const entryLabels = entries.map((entry: DirectoryEntry) => {
      if (entry.escaped) return `⚠ ${entry.name} (out-of-bounds symlink · blocked)`;
      if (entry.directory) return `📁 ${entry.name}/${entry.symlink ? " (symlink)" : ""}`;
      return `📄 ${entry.name}${entry.symlink ? " (symlink)" : ""}`;
    });

    const topActions = [upItem, findItem, grepItem, createItem, mkdirItem, manageItem].filter((v): v is string => Boolean(v));
    const displayDir = currentDir === "." ? root : `${root.replace(/\/+$/, "")}/${currentDir}`;
    const choice = await ui.select(
      `Remote files · ${client.workspace.host}:${displayDir}`,
      [...topActions, ...entryLabels],
    );
    if (!choice) return;

    if (choice === upItem) {
      const parent = posix.dirname(currentDir);
      currentDir = !parent || parent === "." ? "." : parent;
      continue;
    }

    if (choice === createItem) {
      const rawName = await ui.input("New remote file (relative to current folder)", "e.g. notes.md or sub/new.ts");
      const trimmed = rawName?.trim();
      if (!trimmed) continue;
      const targetRel = normalizeWorkspaceRelPath(currentDir === "." ? trimmed : `${currentDir}/${trimmed}`, root);
      const initialContent = await ui.editor(`New remote file · ${client.workspace.host}:${targetRel}`, "");
      if (initialContent === undefined) continue;
      await client.write(targetRel, initialContent, null);
      ui.notify(`Created remote file: ${targetRel}`, "info");
      continue;
    }

    if (choice === mkdirItem) {
      const rawName = await ui.input("New remote folder (relative to current folder)", "e.g. src/components");
      const trimmed = rawName?.trim();
      if (!trimmed) continue;
      const targetRel = normalizeWorkspaceRelPath(currentDir === "." ? trimmed : `${currentDir}/${trimmed}`, root);
      await client.mkdir(targetRel);
      ui.notify(`Created remote folder: ${targetRel}`, "info");
      continue;
    }

    if (choice === manageItem) {
      const selectable = entries.filter(e => !e.escaped);
      if (!selectable.length) {
        ui.notify("No manageable entries in this folder", "info");
        continue;
      }
      const labels = selectable.map(e => `${e.directory ? "📁" : "📄"} ${e.name}${e.directory ? "/" : ""}`);
      const targetLabel = await ui.select("Select a remote entry to rename or delete", labels);
      if (!targetLabel) continue;
      const item = selectable[labels.indexOf(targetLabel)]!;
      const sourceRel = normalizeWorkspaceRelPath(currentDir === "." ? item.name : `${currentDir}/${item.name}`, root);
      const renameOpt = "✏️ Rename / move path";
      const deleteOpt = "🗑 Delete this entry";
      const op = await ui.select(`Manage · ${sourceRel}`, [renameOpt, deleteOpt]);
      if (op === renameOpt) {
        const nextInput = (await ui.input("Enter new path relative to the workspace", sourceRel))?.trim();
        if (!nextInput || nextInput === sourceRel) continue;
        const nextRel = normalizeWorkspaceRelPath(nextInput, root);
        await client.rename(sourceRel, nextRel);
        ui.notify(`Renamed: ${sourceRel} -> ${nextRel}`, "info");
      } else if (op === deleteOpt) {
        const confirmed = await ui.confirm(
          "Confirm delete remote file",
          `Permanently delete remote ${item.directory ? "folder and all its contents" : "file"} “${sourceRel}”? This cannot be undone.`,
        );
        if (confirmed) {
          await client.remove(sourceRel, { recursive: item.directory });
          ui.notify(`Deleted remote entry: ${sourceRel}`, "info");
        }
      }
      continue;
    }

    if (choice === findItem) {
      const pattern = (await ui.input("Search remote file names (find)", "e.g. *.ts or package.json"))?.trim();
      if (!pattern) continue;
      const output = await client.rpc<TextOutput>("find", { path: currentDir, pattern, limit: 80 });
      const hits = output.text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line && !line.startsWith("["));
      if (!hits.length) {
        ui.notify(`No files matching “${pattern}”`, "info");
        continue;
      }
      const picked = await ui.select(`File name search results (${hits.length}) · ${pattern}`, hits);
      if (!picked) continue;
      const targetRel = normalizeWorkspaceRelPath(currentDir === "." ? picked : `${currentDir}/${picked}`, root);
      const stat = await client.rpc<{ exists: boolean; directory: boolean }>("stat", { path: targetRel });
      if (stat.directory) currentDir = targetRel;
      else if (stat.exists) await openRemoteFileEditor(client, targetRel, ui);
      continue;
    }

    if (choice === grepItem) {
      const pattern = (await ui.input("Search remote file contents (grep)", "Enter a keyword or regular expression"))?.trim();
      if (!pattern) continue;
      const output = await client.rpc<TextOutput>("grep", { path: currentDir, pattern, limit: 80 });
      const lines = output.text
        .split(/\r?\n/)
        .filter(line => line.trim().length > 0 && !line.startsWith("["));
      if (!lines.length) {
        ui.notify(`No content matching “${pattern}”`, "info");
        continue;
      }
      const picked = await ui.select(`Content search results · ${pattern} (select to open the file)`, lines);
      if (!picked) continue;
      const parsedHit = parseGrepOutputLine(picked);
      const filePart = parsedHit ? parsedHit.path : picked.trim();
      const targetRel = normalizeWorkspaceRelPath(currentDir === "." ? filePart : `${currentDir}/${filePart}`, root);
      await openRemoteFileEditor(client, targetRel, ui);
      continue;
    }

    const idx = entryLabels.indexOf(choice);
    if (idx < 0) continue;
    const entry = entries[idx]!;
    if (entry.escaped) {
      ui.notify(`Symlink ${entry.name} points outside the workspace and was blocked by the safety policy`, "warning");
      continue;
    }
    const nextRel = normalizeWorkspaceRelPath(currentDir === "." ? entry.name : `${currentDir}/${entry.name}`, root);
    if (entry.directory) {
      currentDir = nextRel;
    } else {
      await openRemoteFileEditor(client, nextRel, ui);
    }
  }
}

export interface GitStatusChange {
  code: string;
  path: string;
  raw: string;
}

export interface ParsedGitStatus {
  branch: string;
  changes: GitStatusChange[];
}

export function parseGitShortStatus(text: string): ParsedGitStatus {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  let branch = "HEAD";
  const changes: GitStatusChange[] = [];
  for (const line of lines) {
    if (line.startsWith("## ")) {
      branch = line.slice(3).trim() || "HEAD";
      continue;
    }
    const code = line.slice(0, 2).trim() || "?";
    const rest = line.slice(3).trim();
    const arrowIdx = rest.indexOf(" -> ");
    const filePath = arrowIdx >= 0 ? rest.slice(arrowIdx + 4).trim() : rest;
    if (filePath) changes.push({ code, path: filePath, raw: line });
  }
  return { branch, changes };
}

export async function inspectRemoteGit(
  client: RemoteClient,
  root: string,
  ui: Pick<ExtensionUIContext, "select" | "editor" | "confirm" | "notify">,
): Promise<void> {
  while (true) {
    const statusOut = await client.rpc<TextOutput>("git", { action: "status" });
    const parsed = parseGitShortStatus(statusOut.text);
    const diffAllItem = "📄 View all unstaged Diff (git diff)";
    const stagedAllItem = "📦 View all staged Diff (git diff --cached)";
    const refreshItem = "🔄 Refresh Git status";

    const changeLabels = parsed.changes.map(c => `📝 [${c.code}] ${c.path}`);
    const cleanNotice = parsed.changes.length === 0 ? ["✓ Working tree clean (no uncommitted changes)"] : [];
    const choice = await ui.select(
      `Remote Git · ${client.workspace.host} (${parsed.branch})`,
      [...cleanNotice, ...changeLabels, diffAllItem, stagedAllItem, refreshItem],
    );
    if (!choice || choice === cleanNotice[0]) return;
    if (choice === refreshItem) continue;

    if (choice === diffAllItem || choice === stagedAllItem) {
      const action = choice === stagedAllItem ? "staged" : "diff";
      const diffOut = await client.rpc<TextOutput>("git", { action });
      const content = diffOut.text.trim();
      if (!content) {
        ui.notify(action === "staged" ? "No staged diff changes" : "No unstaged diff changes", "info");
        continue;
      }
      await ui.editor(
        `${client.workspace.host} · git ${action === "staged" ? "diff --cached" : "diff"}(read-only preview, Cancel to go back)`,
        content,
      );
      continue;
    }

    const idx = changeLabels.indexOf(choice);
    if (idx < 0) continue;
    const target = parsed.changes[idx]!;
    const relPath = normalizeWorkspaceRelPath(target.path, root);
    const viewDiff = `📄 View file Diff (${relPath})`;
    const editFile = !target.code.includes("D") ? `✏️ Open/edit remote file (${relPath})` : undefined;
    const backItem = "⬅ Back to Git status list";
    const subChoice = await ui.select(
      `Git changes · [${target.code}] ${relPath}`,
      [viewDiff, ...(editFile ? [editFile] : []), backItem],
    );
    if (!subChoice || subChoice === backItem) continue;
    if (subChoice === editFile) {
      await openRemoteFileEditor(client, relPath, ui);
      continue;
    }
    if (subChoice === viewDiff) {
      const [unstaged, staged] = await Promise.all([
        client.rpc<TextOutput>("git", { action: "diff", path: relPath }),
        client.rpc<TextOutput>("git", { action: "staged", path: relPath }),
      ]);
      const combined = [
        unstaged.text.trim() ? `# Unstaged diff (${relPath})\n${unstaged.text.trim()}` : "",
        staged.text.trim() ? `# Staged diff (${relPath})\n${staged.text.trim()}` : "",
      ].filter(Boolean).join("\n\n");
      if (!combined) {
        if (target.code === "??") {
          await openRemoteFileEditor(client, relPath, ui);
        } else {
          ui.notify(`${relPath} No text Diff`, "info");
        }
        continue;
      }
      await ui.editor(`Diff · ${client.workspace.host}:${relPath}(read-only preview, Cancel to go back)`, combined);
    }
  }
}
