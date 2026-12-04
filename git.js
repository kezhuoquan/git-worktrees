/**
 * Git worktree operations shared by the workspace menu and the agent tool.
 * Checkouts live at <home>/worktree/<commit-hash>/<branch-directory-name>. A new
 * name creates a branch from HEAD. The directory always comes from the branch;
 * an optional workspace name changes only the workspace display title. Existing
 * local or remote branches can be checked out instead. Removal drops the checkout
 * and, when asked, the branch too.
 */

import { execFile, spawn } from "node:child_process";
import {
  access,
  mkdir,
  open,
  realpath,
  rm,
  rmdir,
  stat,
} from "node:fs/promises";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";

const exec = promisify(execFile);

/** Upper bound for one Git command, matching a large checkout on a slow disk. */
const GIT_TIMEOUT_MS = 5 * 60 * 1000;
/** Captured Git output kept for the error the user or model sees. */
const OUTPUT_CAP = 16 * 1024;

/**
 * @param {string | undefined} configured - DSH_HOME when the host provides it.
 * @returns {string} Harness home used as the parent of the worktree pool.
 */
export function harnessHome(configured = process.env.DSH_HOME) {
  if (typeof configured === "string" && configured !== "") return configured;
  return path.join(os.homedir(), ".dsh");
}

/** Expected refusal or Git failure. `code` is stable for the client locale. */
export class WorktreeError extends Error {
  /**
   * @param {string} code - stable refusal code.
   * @param {string} message - human-readable detail, often Git's own text.
   */
  constructor(code, message) {
    super(message);
    this.name = "WorktreeError";
    this.code = code;
  }
}

/**
 * @param {string} cwd - existing directory.
 * @param {readonly string[]} args - Git arguments, never a shell string.
 * @param {{ signal?: AbortSignal, env?: NodeJS.ProcessEnv, okCodes?: readonly number[] }} [options]
 * @returns {Promise<{ stdout: string, stderr: string, code: number | null }>}
 */
export function runGit(cwd, args, options = {}) {
  const okCodes = options.okCodes ?? [0];
  return new Promise((resolve, reject) => {
    const child = spawn("git", args, {
      cwd,
      env: { ...process.env, GIT_NO_LAZY_FETCH: "1", ...options.env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const take = (current, chunk) => {
      const next = current + chunk.toString("utf8");
      return next.length > OUTPUT_CAP ? next.slice(0, OUTPUT_CAP) : next;
    };
    child.stdout.on("data", (chunk) => {
      stdout = take(stdout, chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr = take(stderr, chunk);
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
    }, GIT_TIMEOUT_MS);
    const onAbort = () => {
      child.kill("SIGTERM");
    };
    options.signal?.addEventListener("abort", onAbort, { once: true });
    const finish = () => {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
    };
    child.on("error", (error) => {
      finish();
      const missing = error && error.code === "ENOENT";
      reject(
        new WorktreeError(
          "git-missing",
          missing ? "git is not installed" : error.message,
        ),
      );
    });
    child.on("close", (code) => {
      finish();
      if (options.signal?.aborted) {
        reject(new WorktreeError("aborted", "cancelled"));
        return;
      }
      if (!okCodes.includes(code)) {
        const detail = (
          stderr ||
          stdout ||
          `git exited ${String(code)}`
        ).trim();
        reject(new WorktreeError("git-failed", detail));
        return;
      }
      resolve({ stdout, stderr, code });
    });
  });
}

/**
 * @param {string} parent
 * @param {string} child
 * @returns {boolean} true when child is strictly inside parent.
 */
function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return (
    relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative)
  );
}

/**
 * Porcelain quotes paths that contain spaces. Git's quoting matches JSON for those paths.
 * @param {string} file
 * @returns {string}
 */
function unquoteStatusPath(file) {
  if (file.length < 2 || !file.startsWith('"') || !file.endsWith('"'))
    return file;
  try {
    const parsed = JSON.parse(file);
    return typeof parsed === "string" ? parsed : file;
  } catch {
    return file.slice(1, -1);
  }
}

/**
 * Paths from `git status --porcelain`. Renames keep the destination path.
 * @param {string} text
 * @returns {string[]}
 */
export function parseStatusPorcelain(text) {
  /** @type {string[]} */
  const files = [];
  for (const line of text.split("\n")) {
    if (line.length < 4) continue;
    const body = line.slice(3);
    const arrow = body.lastIndexOf(" -> ");
    const file = unquoteStatusPath(arrow === -1 ? body : body.slice(arrow + 4));
    if (file !== "") files.push(file);
  }
  return files;
}

/**
 * @param {string[]} files
 * @returns {WorktreeError}
 */
function dirtyError(files) {
  const sample = files.slice(0, 8).join(", ");
  const error = new WorktreeError(
    "dirty",
    `the worktree has uncommitted files that would also be deleted: ${sample}`,
  );
  error.files = files.slice(0, 12);
  error.count = files.length;
  return error;
}

/**
 * @param {unknown} error
 * @returns {boolean}
 */
function needsForce(error) {
  return (
    error instanceof WorktreeError &&
    /use --force|modified or untracked/i.test(error.message)
  );
}

/**
 * Git unregistered the worktree, then failed while deleting its directory.
 * @param {unknown} error
 * @returns {boolean}
 */
function failedToDeleteDirectory(error) {
  return (
    error instanceof WorktreeError &&
    /failed to delete|unable to remove|directory not empty|resource busy/i.test(
      error.message,
    )
  );
}

/**
 * @param {string} text - `git worktree list --porcelain` output.
 * @returns {{ path: string, branch: string | null, detached: boolean, prunable: boolean, locked: boolean }[]}
 */
export function parseWorktreeList(text) {
  /** @type {{ path: string, branch: string | null, detached: boolean, prunable: boolean, locked: boolean }[]} */
  const items = [];
  let current;
  const flush = () => {
    if (current?.path) items.push(current);
    current = undefined;
  };
  for (const line of text.split("\n")) {
    if (line === "") {
      flush();
      continue;
    }
    if (line.startsWith("worktree ")) {
      flush();
      current = {
        path: line.slice("worktree ".length),
        branch: null,
        detached: false,
        prunable: false,
        locked: false,
      };
      continue;
    }
    if (current === undefined) continue;
    if (line.startsWith("branch ")) {
      const ref = line.slice("branch ".length);
      current.branch = ref.startsWith("refs/heads/")
        ? ref.slice("refs/heads/".length)
        : ref;
    } else if (line === "detached") {
      current.detached = true;
    } else if (line === "locked" || line.startsWith("locked ")) {
      current.locked = true;
    } else if (line === "prunable" || line.startsWith("prunable ")) {
      current.prunable = true;
    }
  }
  flush();
  return items;
}

/**
 * A missing directory is prunable and does not keep the branch. Git still lists
 * it until prune. A locked record stays occupied even when the directory is gone.
 * @param {{ branch: string | null, prunable?: boolean, locked?: boolean }} item
 * @returns {boolean}
 */
function holdsBranch(item) {
  return (
    item.branch != null && !(item.prunable === true && item.locked !== true)
  );
}

/**
 * @param {string} name
 * @returns {string | undefined} a refusal reason before asking Git.
 */
function rejectLocalName(name) {
  if (typeof name !== "string" || name.trim() === "" || name !== name.trim())
    return "invalid-name";
  if (name.length > 100) return "invalid-name";
  if (name === "." || name === ".." || path.basename(name) !== name)
    return "invalid-name";
  if (name.includes("/") || name.includes("\\") || name.includes("\0"))
    return "invalid-name";
  return undefined;
}

/** First reflog line: `<old> <new> name <email> <unix> <tz>\t<message>`. */
const REFLOG_STAMP = / (\d{9,11}) [+-]\d{4}\t/;

/**
 * Directory name for checking out `branch`. A single path segment is kept.
 * Slashes become hyphens so the checkout stays one level under the commit pool.
 * @param {string} branch
 * @returns {string | undefined}
 */
export function directoryNameForBranch(branch) {
  if (rejectLocalName(branch) === undefined) return branch;
  const sanitized = branch
    .replace(/[\\/]+/g, "-")
    .replace(/^\.+/, "")
    .replace(/-+$/, "");
  const trimmed =
    sanitized.length > 100
      ? sanitized.slice(0, 100).replace(/[.-]+$/, "")
      : sanitized;
  return rejectLocalName(trimmed) === undefined ? trimmed : undefined;
}

/**
 * @param {string} base
 * @param {number} n
 * @returns {string | undefined}
 */
function numberedDirectoryName(base, n) {
  const suffix = `-${n}`;
  const room = 100 - suffix.length;
  if (room < 1) return undefined;
  const stem =
    base.length > room ? base.slice(0, room).replace(/[.-]+$/, "") : base;
  if (stem === "") return undefined;
  return `${stem}${suffix}`;
}

/**
 * Reject option-like or path-like branch arguments before they reach Git.
 * @param {string} branch
 */
function assertBranchArg(branch) {
  if (typeof branch !== "string" || branch === "" || branch !== branch.trim()) {
    throw new WorktreeError("invalid-name", "branch name is required");
  }
  if (
    branch.length > 250 ||
    branch.startsWith("-") ||
    branch.includes("\0") ||
    branch.includes("\n") ||
    branch.includes("\\")
  ) {
    throw new WorktreeError("invalid-name", "branch name is not valid");
  }
  if (
    branch
      .split("/")
      .some((part) => part === "" || part === "." || part === "..")
  ) {
    throw new WorktreeError("invalid-name", "branch name is not valid");
  }
}

/**
 * @param {string} logsRoot
 * @param {string} branch
 * @returns {string | undefined}
 */
function reflogFile(logsRoot, branch) {
  const parts = branch.split("/");
  if (parts.some((part) => part === "" || part === "." || part === ".."))
    return undefined;
  const logPath = path.resolve(logsRoot, ...parts);
  return isInside(logsRoot, logPath) ? logPath : undefined;
}

/**
 * Unix seconds when this clone created the branch. Only a reflog that still
 * starts at the zero old-sha is creation; expiry leaves a later line, and
 * that is not a creation time. Missing logs return undefined.
 * @param {string} logsRoot
 * @param {string} branch
 * @returns {Promise<number | undefined>}
 */
export async function branchCreationTime(logsRoot, branch) {
  const logPath = reflogFile(logsRoot, branch);
  if (logPath === undefined) return undefined;
  /** @type {import('node:fs/promises').FileHandle | undefined} */
  let handle;
  try {
    handle = await open(logPath, "r");
    const buffer = Buffer.alloc(512);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const line = buffer.toString("utf8", 0, bytesRead).split("\n", 1)[0] ?? "";
    if (!line.startsWith("0000000000000000000000000000000000000000 "))
      return undefined;
    const match = REFLOG_STAMP.exec(line);
    if (match === null) return undefined;
    const unix = Number(match[1]);
    return Number.isFinite(unix) ? unix : undefined;
  } catch {
    return undefined;
  } finally {
    await handle?.close();
  }
}

/**
 * @param {object} options
 * @param {string} [options.home]
 * @param {typeof runGit} [options.runGit]
 * @param {{ create: (dir: string, title?: string) => Promise<{ id: string, path: string }>, resolveByPath: (dir: string) => Promise<{ id: string } | undefined>, delete: (id: string) => Promise<unknown> }} [options.registry]
 */
export function createWorktreeService(options = {}) {
  const git = options.runGit ?? runGit;
  const home = options.home ?? harnessHome();
  const poolRoot = path.join(home, "worktree");
  /** @type {Map<string, Promise<unknown>>} */
  const tails = new Map();

  /**
   * @template T
   * @param {string} key
   * @param {() => Promise<T>} fn
   * @returns {Promise<T>}
   */
  function exclusive(key, fn) {
    const previous = tails.get(key) ?? Promise.resolve();
    const run = previous.then(fn, fn);
    tails.set(
      key,
      run.then(
        () => {},
        () => {},
      ),
    );
    return run;
  }

  /**
   * @param {string} cwd
   * @returns {Promise<NodeJS.ProcessEnv>}
   */
  async function filterEnv(cwd) {
    const configured = await git(
      cwd,
      ["config", "--null", "--name-only", "--get-regexp", "^filter\\."],
      { okCodes: [0, 1] },
    );
    const drivers = new Set();
    for (const key of configured.stdout.split("\0")) {
      const separator = key.lastIndexOf(".");
      if (
        separator > "filter.".length &&
        ["clean", "smudge", "process", "required"].includes(
          key.slice(separator + 1),
        )
      ) {
        drivers.add(key.slice("filter.".length, separator));
      }
    }
    /** @type {NodeJS.ProcessEnv} */
    const env = {};
    let index = 0;
    for (const driver of drivers) {
      for (const attribute of ["clean", "smudge", "process", "required"]) {
        env[`GIT_CONFIG_KEY_${index}`] = `filter.${driver}.${attribute}`;
        env[`GIT_CONFIG_VALUE_${index}`] =
          attribute === "required" ? "false" : "";
        index += 1;
      }
    }
    if (index > 0) env.GIT_CONFIG_COUNT = String(index);
    return env;
  }

  /**
   * @param {string} start
   */
  async function repository(start) {
    let inside;
    try {
      inside = await git(start, ["rev-parse", "--is-inside-work-tree"]);
    } catch (error) {
      if (
        error instanceof WorktreeError &&
        /not a git repository/i.test(error.message)
      )
        return undefined;
      throw error;
    }
    if (inside.stdout.trim() !== "true") return undefined;
    const listed = parseWorktreeList(
      (await git(start, ["worktree", "list", "--porcelain"])).stdout,
    );
    const main = listed[0];
    if (main === undefined)
      throw new WorktreeError("not-git", "git did not report a main worktree");
    const projectName = path.basename(main.path);
    if (rejectLocalName(projectName) !== undefined) {
      throw new WorktreeError(
        "invalid-project",
        `repository folder name cannot be used as a directory: ${projectName}`,
      );
    }
    return { mainPath: main.path, projectName, listed };
  }

  /**
   * Worktrees that live in the managed pool. `listed` comes from
   * `git worktree list --porcelain` and already belongs to this repository.
   * @param {{ path: string, branch: string | null }[]} listed
   */
  async function managed(listed) {
    let pool;
    try {
      pool = await realpath(poolRoot);
    } catch {
      return [];
    }
    /** @type {{ name: string, path: string, branch: string }[]} */
    const items = [];
    for (const entry of listed) {
      if (entry.branch == null) continue;
      let resolved;
      try {
        resolved = await realpath(entry.path);
      } catch {
        continue;
      }
      const relative = path.relative(pool, resolved);
      if (
        relative === "" ||
        relative.startsWith("..") ||
        path.isAbsolute(relative)
      )
        continue;
      const parts = relative.split(path.sep);
      if (parts.length !== 2) continue;
      items.push({
        name: parts[1],
        path: resolved,
        gitPath: entry.path,
        branch: entry.branch,
      });
    }
    return items;
  }

  /**
   * @param {string} cwd
   * @param {string} ref
   * @param {AbortSignal | undefined} signal
   * @returns {Promise<string>}
   */
  async function resolveCommit(cwd, ref, signal) {
    const result = await git(cwd, ["rev-parse", ref], { signal });
    const sha = result.stdout.trim();
    if (!/^[0-9a-f]{40}$/i.test(sha)) {
      throw new WorktreeError(
        "git-failed",
        `git rev-parse returned an unexpected commit id: ${sha}`,
      );
    }
    return sha;
  }

  /**
   * @param {string} commitHash
   * @param {string} baseName - already a single directory segment.
   * @returns {Promise<string>}
   */
  async function allocateDirectoryName(commitHash, baseName) {
    if (rejectLocalName(baseName) !== undefined) {
      throw new WorktreeError(
        "invalid-name",
        "worktree directory name is not valid",
      );
    }
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const candidate =
        attempt === 0 ? baseName : numberedDirectoryName(baseName, attempt + 1);
      if (candidate === undefined || rejectLocalName(candidate) !== undefined)
        continue;
      if (!(await exists(path.join(poolRoot, commitHash, candidate))))
        return candidate;
    }
    throw new WorktreeError(
      "path-exists",
      "could not allocate a free worktree directory",
    );
  }

  /**
   * The checkout directory comes only from the branch, never from the workspace
   * display title. Slashes are flattened and a numeric suffix avoids collisions.
   * @param {string} commitHash
   * @param {string} branch
   * @returns {Promise<string>}
   */
  async function chooseDirectoryName(commitHash, branch) {
    const base = directoryNameForBranch(branch);
    if (base === undefined)
      throw new WorktreeError(
        "invalid-name",
        "cannot derive a worktree directory name",
      );
    return allocateDirectoryName(commitHash, base);
  }

  /**
   * @param {string | undefined} workspaceName
   * @param {string} branch
   * @returns {string}
   */
  function workspaceTitle(workspaceName, branch) {
    const title = workspaceName?.trim();
    return title === undefined || title === "" ? branch : title;
  }

  /**
   * @param {{ mainPath: string, projectName: string }} repo
   * @param {string} destination
   * @param {readonly string[]} args
   * @param {AbortSignal | undefined} signal
   * @param {string} title
   */
  async function addCheckout(repo, destination, args, signal, title) {
    if (await exists(destination))
      throw new WorktreeError(
        "path-exists",
        `directory already exists: ${destination}`,
      );
    await mkdir(path.dirname(destination), { recursive: true });
    const parent = await realpath(path.dirname(destination));
    const pool = await realpath(poolRoot);
    if (!isInside(pool, parent))
      throw new WorktreeError(
        "path-exists",
        "worktree pool escaped its directory",
      );
    const env = await filterEnv(repo.mainPath);
    try {
      await git(repo.mainPath, args, { signal, env });
    } catch (error) {
      if (
        error instanceof WorktreeError &&
        /already checked out/i.test(error.message)
      ) {
        throw new WorktreeError("branch-checked-out", error.message);
      }
      if (await exists(destination)) {
        throw new WorktreeError(
          "git-failed",
          `${error instanceof Error ? error.message : "git worktree add failed"} The directory was left in place and was not registered as a workspace.`,
        );
      }
      throw error;
    }
    const createdPath = await realpath(destination);
    if (!isInside(parent, createdPath))
      throw new WorktreeError(
        "git-failed",
        "created checkout is outside the worktree pool",
      );
    let workspaceId;
    if (options.registry !== undefined) {
      try {
        const workspace = await options.registry.create(createdPath, title);
        workspaceId = workspace.id;
      } catch {
        // The checkout exists. The caller can still register that directory.
      }
    }
    return {
      path: createdPath,
      ...(workspaceId === undefined ? {} : { workspaceId }),
    };
  }

  /**
   * @param {string} cwd
   * @param {AbortSignal | undefined} signal
   * @returns {Promise<string[]>}
   */
  async function uncommittedFiles(cwd, signal) {
    const status = await git(
      cwd,
      ["status", "--porcelain", "--untracked-files=all"],
      { signal },
    );
    return parseStatusPorcelain(status.stdout);
  }

  /**
   * @param {string} mainPath
   * @param {string} gitPath
   * @param {boolean} force
   * @param {AbortSignal | undefined} signal
   */
  async function unregister(mainPath, gitPath, force, signal) {
    const args = ["worktree", "remove"];
    if (force) args.push("--force");
    args.push(gitPath);
    await git(mainPath, args, { signal });
  }

  /**
   * Delete a managed checkout and every empty parent left under the pool.
   * `git worktree remove` deletes the leaf and exits 0 while the commit-hash
   * directory remains. A busy leaf can also lose its files and keep the directory.
   * Both leftovers are removed here. The pool root itself is kept.
   * @param {string} directory
   * @param {AbortSignal | undefined} signal
   */
  async function removePoolDirectory(directory, signal) {
    let pool;
    try {
      pool = await realpath(poolRoot);
    } catch {
      return;
    }
    /** @type {string | undefined} */
    let parent;
    if (await exists(directory)) {
      const resolved = await realpath(directory);
      if (!isInside(pool, resolved)) {
        throw new WorktreeError(
          "not-managed",
          "refusing to delete a directory outside the worktree pool",
        );
      }
      const parts = path.relative(pool, resolved).split(path.sep);
      if (parts.length < 2) {
        throw new WorktreeError(
          "not-managed",
          "refusing to delete a directory outside the worktree pool",
        );
      }
      await removeTree(resolved, signal);
      parent = path.dirname(resolved);
    } else {
      parent = await existingAncestor(
        path.dirname(path.resolve(directory)),
        pool,
      );
    }
    if (parent !== undefined) await removeEmptyAncestors(parent, pool);
  }

  /**
   * @param {string} start
   * @param {string} pool
   * @returns {Promise<string | undefined>}
   */
  async function existingAncestor(start, pool) {
    let current = start;
    while (current !== path.dirname(current)) {
      if (!(await exists(current))) {
        current = path.dirname(current);
        continue;
      }
      let resolved;
      try {
        resolved = await realpath(current);
      } catch {
        return undefined;
      }
      if (resolved === pool || !isInside(pool, resolved)) return undefined;
      return resolved;
    }
    return undefined;
  }

  /**
   * @param {string} target
   * @param {AbortSignal | undefined} signal
   */
  async function removeTree(target, signal) {
    await rm(target, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 50,
    }).catch(() => {});
    if (!(await exists(target))) return;
    await rmdir(target).catch(() => {});
    if (!(await exists(target))) return;
    await exec("rm", ["-rf", "--", target], { cwd: os.tmpdir(), signal }).catch(
      () => {},
    );
    if (await exists(target)) {
      throw new WorktreeError(
        "git-failed",
        `could not remove directory: ${target}`,
      );
    }
  }

  /**
   * @param {string} start
   * @param {string} pool
   */
  async function removeEmptyAncestors(start, pool) {
    let current = start;
    while (current !== pool && isInside(pool, current)) {
      try {
        await rmdir(current);
      } catch {
        break;
      }
      current = path.dirname(current);
    }
  }

  /**
   * Drop registrations whose directories are already gone. Default prune keeps a
   * just-deleted checkout, and that leftover still blocks the branch.
   * @param {string} cwd
   * @param {AbortSignal | undefined} signal
   */
  async function releaseMissing(cwd, signal) {
    await git(cwd, ["worktree", "prune", "--expire", "now"], { signal });
  }

  /**
   * A previous removal can unregister the worktree and still leave the directory.
   * Unregister before deleting the directory; a missing path cannot be removed and
   * would leave the branch checked out. With commit-hash grouping the directory
   * is found by scanning the worktree list for a pool entry whose last segment
   * matches `name`.
   * @param {string} mainPath
   * @param {string} name
   * @param {AbortSignal | undefined} signal
   * @returns {Promise<string>}
   */
  async function removeOrphan(mainPath, name, signal) {
    if (rejectLocalName(name) !== undefined) {
      throw new WorktreeError(
        "not-managed",
        "that worktree is not in ~/.dsh/worktree for this repository",
      );
    }
    let pool;
    try {
      pool = await realpath(poolRoot);
    } catch {
      throw new WorktreeError(
        "not-managed",
        "that worktree is not in ~/.dsh/worktree for this repository",
      );
    }
    const listed = parseWorktreeList(
      (await git(mainPath, ["worktree", "list", "--porcelain"], { signal }))
        .stdout,
    );
    /** @type {{ path: string, resolved: string }[]} */
    const matches = [];
    for (const entry of listed) {
      if (entry.branch == null) continue;
      let resolved;
      try {
        resolved = await realpath(entry.path);
      } catch {
        continue;
      }
      const relative = path.relative(pool, resolved);
      if (
        relative === "" ||
        relative.startsWith("..") ||
        path.isAbsolute(relative)
      )
        continue;
      const parts = relative.split(path.sep);
      if (parts.length === 2 && parts[1] === name)
        matches.push({ path: entry.path, resolved });
    }
    if (matches.length === 0) {
      throw new WorktreeError(
        "not-managed",
        "that worktree is not in ~/.dsh/worktree for this repository",
      );
    }
    const target = matches[0];
    if (
      !(await exists(target.resolved)) ||
      !(await exists(path.join(target.resolved, ".git")))
    ) {
      throw new WorktreeError(
        "not-managed",
        "that worktree is not in ~/.dsh/worktree for this repository",
      );
    }
    await git(mainPath, ["worktree", "remove", "--force", target.resolved], {
      signal,
    }).catch(() => {});
    await removePoolDirectory(target.resolved, signal);
    await releaseMissing(mainPath, signal).catch(() => {});
    return target.resolved;
  }

  return {
    poolRoot,

    /**
     * @param {string} workspacePath
     * @param {AbortSignal} [signal]
     */
    async inspect(workspacePath, signal) {
      await assertDirectory(workspacePath);
      const repo = await repository(workspacePath);
      if (repo === undefined)
        return { git: false, projectName: null, items: [] };
      void signal;
      const items = await managed(repo.listed);
      let startReal;
      try {
        startReal = await realpath(workspacePath);
      } catch {
        startReal = undefined;
      }
      let headCommit;
      try {
        headCommit = await resolveCommit(workspacePath, "HEAD", signal);
      } catch {
        headCommit = undefined;
      }
      return {
        git: true,
        projectName: repo.projectName,
        repositoryRoot: repo.mainPath,
        ...(headCommit === undefined ? {} : { headCommit }),
        items: items.map((item) => ({
          ...item,
          current: startReal !== undefined && item.path === startReal,
        })),
      };
    },

    /**
     * @param {string} workspacePath
     * @param {string} name - new branch name.
     * @param {AbortSignal} [signal]
     * @param {string} [workspaceName] - display title only; never the directory name.
     */
    async create(workspacePath, name, signal, workspaceName) {
      await assertDirectory(workspacePath);
      assertBranchArg(name);
      const repo = await repository(workspacePath);
      if (repo === undefined)
        throw new WorktreeError(
          "not-git",
          "this workspace is not a Git repository",
        );
      return exclusive(repo.mainPath, async () => {
        const format = await git(
          repo.mainPath,
          ["check-ref-format", `refs/heads/${name}`],
          { okCodes: [0, 1], signal },
        );
        if (format.code !== 0)
          throw new WorktreeError(
            "invalid-name",
            "worktree name is not a valid branch name",
          );
        const branch = await git(
          repo.mainPath,
          ["show-ref", "--verify", "--quiet", `refs/heads/${name}`],
          { okCodes: [0, 1], signal },
        );
        if (branch.code === 0)
          throw new WorktreeError(
            "branch-exists",
            `branch ${name} already exists`,
          );
        const commitHash = await resolveCommit(workspacePath, "HEAD", signal);
        const finalName = await chooseDirectoryName(commitHash, name);
        const title = workspaceTitle(workspaceName, name);
        const destination = path.join(poolRoot, commitHash, finalName);
        const added = await addCheckout(
          repo,
          destination,
          ["worktree", "add", "-b", name, destination, commitHash],
          signal,
          title,
        );
        return {
          path: added.path,
          name: finalName,
          branch: name,
          workspaceName: title,
          projectName: repo.projectName,
          ...(added.workspaceId === undefined
            ? {}
            : { workspaceId: added.workspaceId }),
        };
      });
    },

    /**
     * Local and remote branches. Rows with a real creation record come first,
     * newest first. Rows without one follow, ordered by tip committer date, and are
     * marked `commit` so they are not labeled as creation time.
     * @param {string} workspacePath
     * @param {AbortSignal} [signal]
     */
    async listBranches(workspacePath, signal) {
      await assertDirectory(workspacePath);
      const repo = await repository(workspacePath);
      if (repo === undefined) return { git: false, branches: [] };
      await releaseMissing(repo.mainPath, signal).catch(() => {});
      const occupied = parseWorktreeList(
        (
          await git(repo.mainPath, ["worktree", "list", "--porcelain"], {
            signal,
          })
        ).stdout,
      );
      const locals = await git(
        workspacePath,
        [
          "for-each-ref",
          "--format=%(objectname) %(committerdate:unix) %(refname:short)",
          "refs/heads",
        ],
        { signal },
      );
      const remotes = await git(
        workspacePath,
        [
          "for-each-ref",
          "--format=%(objectname) %(committerdate:unix) %(refname)",
          "refs/remotes",
        ],
        { signal },
      );
      const commonRaw = (
        await git(workspacePath, ["rev-parse", "--git-common-dir"], { signal })
      ).stdout.trim();
      const logsRoot = path.resolve(
        workspacePath,
        commonRaw,
        "logs",
        "refs",
        "heads",
      );
      const checkedOut = new Set(
        occupied.flatMap((item) => (holdsBranch(item) ? [item.branch] : [])),
      );
      /** @type {{ name: string, short?: string, remote?: string, commit?: string, createdAt: number, source: 'reflog' | 'commit', checkedOut: boolean, kind: 'local' | 'remote', directoryName?: string }[]} */
      const branches = [];
      const seenLocals = new Set();
      for (const record of locals.stdout.split("\n")) {
        if (record === "") continue;
        const match = /^([0-9a-f]{40}) (\d*) (.*)$/i.exec(record);
        if (match === null || match[3] === "") continue;
        const commit = match[1];
        const stamp = match[2];
        const name = match[3];
        seenLocals.add(name);
        const committerAt =
          stamp === "" || stamp === undefined ? 0 : Number(stamp);
        const created = await branchCreationTime(logsRoot, name);
        const inUse = checkedOut.has(name);
        /** @type {string | undefined} */
        let directoryName;
        if (!inUse) {
          const base = directoryNameForBranch(name);
          if (base !== undefined) {
            try {
              directoryName = await allocateDirectoryName(commit, base);
            } catch {
              directoryName = undefined;
            }
          }
        }
        branches.push({
          name,
          commit,
          createdAt:
            created ?? (Number.isFinite(committerAt) ? committerAt : 0),
          source: created === undefined ? "commit" : "reflog",
          checkedOut: inUse,
          kind: "local",
          ...(directoryName === undefined ? {} : { directoryName }),
        });
      }
      for (const record of remotes.stdout.split("\n")) {
        if (record === "") continue;
        const match = /^([0-9a-f]{40}) (\d*) (refs\/remotes\/.*)$/i.exec(
          record,
        );
        if (match === null || match[3].endsWith("/HEAD")) continue;
        const commit = match[1];
        const stamp = match[2];
        const refname = match[3];
        const name = refname.slice("refs/remotes/".length);
        const slash = name.indexOf("/");
        if (slash <= 0 || slash === name.length - 1) continue;
        const remote = name.slice(0, slash);
        const short = name.slice(slash + 1);
        if (short === "HEAD" || short.endsWith("/HEAD")) continue;
        const localExists = seenLocals.has(short);
        const inUse = localExists && checkedOut.has(short);
        /** @type {string | undefined} */
        let directoryName;
        if (!inUse) {
          const base = directoryNameForBranch(short);
          if (base !== undefined) {
            try {
              directoryName = await allocateDirectoryName(commit, base);
            } catch {
              directoryName = undefined;
            }
          }
        }
        const committerAt =
          stamp === "" || stamp === undefined ? 0 : Number(stamp);
        branches.push({
          name,
          short,
          remote,
          commit,
          createdAt: Number.isFinite(committerAt) ? committerAt : 0,
          source: "commit",
          checkedOut: inUse,
          kind: "remote",
          ...(directoryName === undefined ? {} : { directoryName }),
        });
      }
      branches.sort((left, right) => {
        const rank = (source) => (source === "reflog" ? 1 : 0);
        return (
          rank(right.source) - rank(left.source) ||
          right.createdAt - left.createdAt ||
          left.name.localeCompare(right.name)
        );
      });
      return { git: true, branches };
    },

    /**
     * Check out an existing local or remote branch into the managed pool. Does not
     * create a new branch unless the selected branch is remote and its implied local
     * name does not yet exist.
     * @param {string} workspacePath
     * @param {string} branch
     * @param {AbortSignal} [signal]
     * @param {string} [workspaceName] - display title only; never the directory name.
     */
    async checkout(workspacePath, branch, signal, workspaceName) {
      await assertDirectory(workspacePath);
      assertBranchArg(branch);
      const repo = await repository(workspacePath);
      if (repo === undefined)
        throw new WorktreeError(
          "not-git",
          "this workspace is not a Git repository",
        );
      return exclusive(repo.mainPath, async () => {
        if (branch === "HEAD" || branch.endsWith("/HEAD")) {
          throw new WorktreeError(
            "invalid-name",
            "remote HEAD is not a branch",
          );
        }
        const localRef = await git(
          repo.mainPath,
          ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`],
          { okCodes: [0, 1], signal },
        );
        const remoteRef = await git(
          repo.mainPath,
          ["show-ref", "--verify", "--quiet", `refs/remotes/${branch}`],
          { okCodes: [0, 1], signal },
        );
        let isRemote = false;
        let localBranch = branch;
        let commitHash;
        let useExistingLocal = false;
        if (localRef.code === 0) {
          commitHash = await resolveCommit(
            repo.mainPath,
            `refs/heads/${branch}`,
            signal,
          );
        } else if (remoteRef.code === 0) {
          isRemote = true;
          const slash = branch.indexOf("/");
          if (slash <= 0 || slash === branch.length - 1) {
            throw new WorktreeError(
              "invalid-name",
              "remote branch must be remote/branch",
            );
          }
          localBranch = branch.slice(slash + 1);
          if (localBranch === "HEAD" || localBranch.endsWith("/HEAD")) {
            throw new WorktreeError(
              "invalid-name",
              "remote HEAD is not a branch",
            );
          }
          const localExists = await git(
            repo.mainPath,
            ["show-ref", "--verify", "--quiet", `refs/heads/${localBranch}`],
            { okCodes: [0, 1], signal },
          );
          useExistingLocal = localExists.code === 0;
          const startRef = useExistingLocal
            ? `refs/heads/${localBranch}`
            : `refs/remotes/${branch}`;
          commitHash = await resolveCommit(repo.mainPath, startRef, signal);
        } else {
          throw new WorktreeError(
            "branch-missing",
            `branch ${branch} does not exist`,
          );
        }
        await releaseMissing(repo.mainPath, signal);
        const fresh = parseWorktreeList(
          (
            await git(repo.mainPath, ["worktree", "list", "--porcelain"], {
              signal,
            })
          ).stdout,
        );
        if (
          fresh.some((item) => holdsBranch(item) && item.branch === localBranch)
        ) {
          throw new WorktreeError(
            "branch-checked-out",
            `branch ${localBranch} is already checked out`,
          );
        }
        if (isRemote && useExistingLocal) {
          const remoteCommit = await resolveCommit(
            repo.mainPath,
            `refs/remotes/${branch}`,
            signal,
          );
          if (remoteCommit !== commitHash) {
            throw new WorktreeError(
              "branch-diverged",
              `local branch ${localBranch} differs from ${branch}`,
            );
          }
        }
        const finalName = await chooseDirectoryName(
          commitHash,
          isRemote ? localBranch : branch,
        );
        const title = workspaceTitle(workspaceName, localBranch);
        const destination = path.join(poolRoot, commitHash, finalName);
        /** @type {readonly string[]} */
        const gitArgs = isRemote
          ? useExistingLocal
            ? ["worktree", "add", "--", destination, localBranch]
            : [
                "worktree",
                "add",
                "--track",
                "-b",
                localBranch,
                destination,
                branch,
              ]
          : ["worktree", "add", "--", destination, branch];
        const added = await addCheckout(
          repo,
          destination,
          gitArgs,
          signal,
          title,
        );
        return {
          path: added.path,
          name: finalName,
          branch: localBranch,
          workspaceName: title,
          projectName: repo.projectName,
          ...(added.workspaceId === undefined
            ? {}
            : { workspaceId: added.workspaceId }),
        };
      });
    },

    /**
     * Uncommitted files in a managed worktree. Ignored files are not listed;
     * deleting the directory still removes them.
     * @param {string} workspacePath
     * @param {string} name
     * @param {AbortSignal} [signal]
     */
    async changes(workspacePath, name, signal) {
      await assertDirectory(workspacePath);
      const repo = await repository(workspacePath);
      if (repo === undefined)
        throw new WorktreeError(
          "not-git",
          "this workspace is not a Git repository",
        );
      const items = await managed(repo.listed);
      const target = items.find(
        (item) => item.name === name || item.branch === name,
      );
      if (target === undefined)
        throw new WorktreeError(
          "not-managed",
          "that worktree is not in ~/.dsh/worktree for this repository",
        );
      const files = await uncommittedFiles(target.path, signal);
      return {
        dirty: files.length > 0,
        files: files.slice(0, 12),
        count: files.length,
        branch: target.branch,
      };
    },

    /**
     * Remove the checkout directory. Uncommitted files block removal until
     * discardChanges is set, because they are deleted too. When deleteBranch is set,
     * the branch is deleted after the worktree is removed, unless it is still
     * checked out somewhere else.
     * @param {string} workspacePath - any checkout of the repository, including the worktree itself.
     * @param {string} name
     * @param {AbortSignal} [signal]
     * @param {boolean} [discardChanges]
     * @param {boolean} [deleteBranch]
     */
    async remove(
      workspacePath,
      name,
      signal,
      discardChanges = false,
      deleteBranch = false,
    ) {
      await assertDirectory(workspacePath);
      const repo = await repository(workspacePath);
      if (repo === undefined)
        throw new WorktreeError(
          "not-git",
          "this workspace is not a Git repository",
        );
      return exclusive(repo.mainPath, async () => {
        const current = await repository(workspacePath);
        if (current === undefined)
          throw new WorktreeError(
            "not-git",
            "this workspace is not a Git repository",
          );
        const items = await managed(current.listed);
        const target =
          items.find((item) => item.name === name) ??
          items.find((item) => item.branch === name);
        if (target === undefined) {
          const orphan = await removeOrphan(current.mainPath, name, signal);
          return {
            path: orphan,
            branch: name,
            removed: true,
            discarded: false,
            branchDeleted: false,
          };
        }
        const files = await uncommittedFiles(target.path, signal);
        if (files.length > 0 && discardChanges !== true)
          throw dirtyError(files);
        const registered =
          options.registry === undefined
            ? undefined
            : await options.registry
                .resolveByPath(target.path)
                .catch(() => undefined);
        const gitPath = target.gitPath || target.path;
        const detach = async (force) => {
          try {
            await unregister(current.mainPath, gitPath, force, signal);
          } catch (error) {
            if (!force && needsForce(error)) {
              await detach(true);
              return;
            }
            if (!failedToDeleteDirectory(error)) throw error;
          }
        };
        await detach(files.length > 0);
        await removePoolDirectory(target.path, signal);
        await releaseMissing(current.mainPath, signal).catch(() => {});
        let branchDeleted = false;
        if (deleteBranch && target.branch != null && target.branch !== "") {
          const occupied = parseWorktreeList(
            (
              await git(current.mainPath, ["worktree", "list", "--porcelain"], {
                signal,
              })
            ).stdout,
          );
          if (
            occupied.some(
              (item) => holdsBranch(item) && item.branch === target.branch,
            )
          ) {
            throw new WorktreeError(
              "branch-still-checked-out",
              `directory was removed, but branch ${target.branch} is still checked out`,
            );
          }
          await git(current.mainPath, ["branch", "-D", target.branch], {
            signal,
          });
          branchDeleted = true;
        }
        if (registered !== undefined && options.registry !== undefined) {
          try {
            await options.registry.delete(registered.id);
          } catch {
            // The checkout is already gone. A leftover sidebar row can be removed separately.
          }
        }
        return {
          path: target.path,
          branch: target.branch,
          removed: true,
          discarded: files.length > 0,
          branchDeleted,
        };
      });
    },
  };
}

/**
 * @param {string} directory
 * @returns {Promise<void>}
 */
async function assertDirectory(directory) {
  if (typeof directory !== "string" || !path.isAbsolute(directory)) {
    throw new WorktreeError("invalid-path", "workspace path must be absolute");
  }
  let resolved;
  try {
    resolved = await realpath(directory);
  } catch {
    throw new WorktreeError("invalid-path", "workspace path does not exist");
  }
  const info = await stat(resolved);
  if (!info.isDirectory())
    throw new WorktreeError(
      "invalid-path",
      "workspace path is not a directory",
    );
}

/**
 * @param {string} directory
 * @returns {Promise<boolean>}
 */
async function exists(directory) {
  try {
    await access(directory);
    return true;
  } catch {
    return false;
  }
}
