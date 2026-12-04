import { execFile } from "node:child_process";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  createWorktreeService,
  directoryNameForBranch,
  parseWorktreeList,
  runGit,
  WorktreeError,
} from "./git.js";

const exec = promisify(execFile);

async function git(cwd, args) {
  await exec("git", args, { cwd });
}

async function setReflogStamp(repo, branch, unix) {
  const gitPath = (
    await exec(
      "git",
      ["rev-parse", "--git-path", `logs/refs/heads/${branch}`],
      { cwd: repo },
    )
  ).stdout.trim();
  const logPath = path.isAbsolute(gitPath) ? gitPath : path.join(repo, gitPath);
  const text = await readFile(logPath, "utf8");
  const updated = text.replace(
    / (\d{9,11}) ([+-]\d{4})\t/,
    ` ${String(unix)} $2\t`,
  );
  if (updated === text)
    throw new Error(`reflog stamp not rewritten for ${branch}`);
  await writeFile(logPath, updated);
  return logPath;
}

async function expireReflog(repo, branch) {
  const gitPath = (
    await exec(
      "git",
      ["rev-parse", "--git-path", `logs/refs/heads/${branch}`],
      { cwd: repo },
    )
  ).stdout.trim();
  const logPath = path.isAbsolute(gitPath) ? gitPath : path.join(repo, gitPath);
  const text = await readFile(logPath, "utf8");
  const updated = text.replace(/^0{40} /, `${"1".repeat(40)} `);
  if (updated === text) throw new Error(`reflog not expired for ${branch}`);
  await writeFile(logPath, updated);
}

async function head(repo) {
  return (
    await exec("git", ["rev-parse", "HEAD"], { cwd: repo })
  ).stdout.trim();
}

async function main() {
  const root = await mkdtemp(path.join(tmpdir(), "gwt-"));
  const home = path.join(root, "dsh");
  const repo = path.join(root, "sample-app");
  const plain = path.join(root, "plain");
  const failures = [];
  const check = (name, ok, detail = "") => {
    if (!ok) failures.push(`${name}${detail === "" ? "" : `: ${detail}`}`);
    else console.log(`ok ${name}`);
  };
  try {
    await exec("git", ["init", "-b", "main", repo]);
    await git(repo, ["config", "user.email", "worktree@example.com"]);
    await git(repo, ["config", "user.name", "Worktree Test"]);
    await writeFile(path.join(repo, "README.md"), "hello\n");
    await git(repo, ["add", "README.md"]);
    await git(repo, ["commit", "-m", "init"]);
    await exec("mkdir", [plain]);

    const service = createWorktreeService({ home });
    const missing = await service.inspect(plain);
    check(
      "not a git repo",
      missing.git === false && missing.items.length === 0,
    );

    let rejected = false;
    try {
      await service.create(repo, "../escape");
    } catch (error) {
      rejected =
        error instanceof WorktreeError && error.code === "invalid-name";
    }
    check("reject path name", rejected);

    const created = await service.create(repo, "feature-a");
    const createdCommit = await head(repo);
    const expected = await realpath(
      path.join(home, "worktree", createdCommit, "feature-a"),
    );
    const pool = await realpath(path.join(home, "worktree"));
    check("create path", created.path === expected, created.path);
    check("create branch", created.branch === "feature-a");
    const listed = await service.inspect(repo);
    check(
      "list includes created",
      listed.items.some(
        (item) => item.name === "feature-a" && item.path === expected,
      ),
    );
    check(
      "list hides main checkout",
      listed.items.every((item) => item.path.startsWith(pool + path.sep)),
    );

    let duplicate = false;
    try {
      await service.create(repo, "feature-a");
    } catch (error) {
      duplicate =
        error instanceof WorktreeError &&
        (error.code === "branch-exists" || error.code === "path-exists");
    }
    check("refuse existing", duplicate);

    const nested = await service.create(expected, "feature-b");
    check(
      "create from worktree keeps commit folder",
      nested.path ===
        (await realpath(
          path.join(home, "worktree", createdCommit, "feature-b"),
        )),
      nested.path,
    );
    await service.remove(repo, "feature-b");
    let parentKept = true;
    try {
      await access(path.join(home, "worktree", createdCommit));
    } catch {
      parentKept = false;
    }
    check("parent kept while a sibling remains", parentKept);
    let featureBGone = false;
    try {
      await access(nested.path);
    } catch {
      featureBGone = true;
    }
    check("clean directory removed", featureBGone);

    await writeFile(path.join(expected, "dirty.txt"), "changed\n");
    await writeFile(path.join(expected, "Dirty Code.java"), "class Dirty {}\n");
    let dirty = false;
    let dirtyFiles = [];
    try {
      await service.remove(repo, "feature-a");
    } catch (error) {
      dirty = error instanceof WorktreeError && error.code === "dirty";
      dirtyFiles =
        error instanceof WorktreeError && Array.isArray(error.files)
          ? error.files
          : [];
    }
    check("refuse dirty delete", dirty);
    check(
      "dirty lists files",
      dirtyFiles.includes("dirty.txt") &&
        dirtyFiles.includes("Dirty Code.java"),
      dirtyFiles.join(","),
    );
    const pending = await service.changes(repo, "feature-a");
    check(
      "changes reports dirty files",
      pending.dirty === true &&
        pending.count === 2 &&
        pending.files.includes("Dirty Code.java"),
    );
    const stillThere = await service.inspect(repo);
    check(
      "dirty checkout remains",
      stillThere.items.some((item) => item.name === "feature-a"),
    );
    let stillOnDisk = true;
    try {
      await access(expected);
    } catch {
      stillOnDisk = false;
    }
    check("dirty directory remains", stillOnDisk);

    const removed = await service.remove(repo, "feature-a", undefined, true);
    check(
      "discard removes checkout",
      removed.removed === true &&
        removed.discarded === true &&
        removed.branch === "feature-a",
    );
    let directoryGone = false;
    try {
      await access(expected);
    } catch {
      directoryGone = true;
    }
    check("directory removed", directoryGone);
    let parentGone = false;
    try {
      await access(path.join(home, "worktree", createdCommit));
    } catch {
      parentGone = true;
    }
    check("empty parent removed", parentGone);
    const after = await service.inspect(repo);
    check("list empty after remove", after.items.length === 0);
    const branch = await exec(
      "git",
      ["show-ref", "--verify", "--quiet", "refs/heads/feature-a"],
      { cwd: repo },
    ).then(
      () => true,
      () => false,
    );
    check("branch kept", branch);

    const plainBranches = await service.listBranches(plain);
    check(
      "branches outside git",
      plainBranches.git === false && plainBranches.branches.length === 0,
    );
    check(
      "directory name keeps a segment",
      directoryNameForBranch("feature-a") === "feature-a",
    );
    check(
      "directory name flattens slashes",
      directoryNameForBranch("feature/login") === "feature-login",
    );

    let missingBranch = false;
    try {
      await service.checkout(repo, "no-such");
    } catch (error) {
      missingBranch =
        error instanceof WorktreeError && error.code === "branch-missing";
    }
    check("missing branch", missingBranch);

    let mainLocked = false;
    try {
      await service.checkout(repo, "main");
    } catch (error) {
      mainLocked =
        error instanceof WorktreeError && error.code === "branch-checked-out";
    }
    check("refuse checked out main", mainLocked);

    const again = await service.checkout(repo, "feature-a");
    check(
      "checkout existing",
      again.branch === "feature-a" &&
        again.name === "feature-a" &&
        again.path === expected,
    );
    const fromChild = await service.listBranches(again.path);
    check(
      "branches from linked worktree",
      fromChild.git === true &&
        fromChild.branches.some(
          (item) => item.name === "main" && item.checkedOut === true,
        ),
    );
    check(
      "checked out flag",
      fromChild.branches.some(
        (item) => item.name === "feature-a" && item.checkedOut === true,
      ),
    );
    let second = false;
    try {
      await service.checkout(repo, "feature-a");
    } catch (error) {
      second =
        error instanceof WorktreeError && error.code === "branch-checked-out";
    }
    check("refuse second checkout", second);
    await service.remove(repo, "feature-a");

    const stale = await service.checkout(repo, "feature-a");
    await rm(stale.path, { recursive: true, force: true });
    const held = await service.listBranches(repo);
    check(
      "deleted directory is not checked out",
      held.branches.some(
        (item) => item.name === "feature-a" && item.checkedOut === false,
      ),
    );
    const restored = await service.checkout(repo, "feature-a");
    check(
      "checkout after deleted directory",
      restored.branch === "feature-a" && restored.name === "feature-a",
    );
    await service.remove(repo, "feature-a");

    const outside = path.join(root, "outside-live");
    await exec("git", ["worktree", "add", "-b", "outside", outside, "HEAD"], {
      cwd: repo,
    });
    const outsideBranches = await service.listBranches(repo);
    check(
      "live checkout outside the pool stays locked",
      outsideBranches.branches.some(
        (item) => item.name === "outside" && item.checkedOut === true,
      ),
    );
    await exec("git", ["worktree", "remove", outside], { cwd: repo });

    let stillExists = false;
    try {
      await service.create(repo, "feature-a");
    } catch (error) {
      stillExists =
        error instanceof WorktreeError && error.code === "branch-exists";
    }
    check("new name still refuses existing branch", stillExists);

    await git(repo, ["branch", "feature/login"]);
    const preview = await service.listBranches(repo);
    check(
      "preview directory",
      preview.branches.find((item) => item.name === "feature/login")
        ?.directoryName === "feature-login",
    );
    const loginCommit = await head(repo);
    await mkdir(path.join(home, "worktree", loginCommit, "feature-login"), {
      recursive: true,
    });
    const collided = await service.listBranches(repo);
    check(
      "preview suffix",
      collided.branches.find((item) => item.name === "feature/login")
        ?.directoryName === "feature-login-2",
    );
    const slash = await service.checkout(repo, "feature/login");
    const slashPath = await realpath(
      path.join(home, "worktree", loginCommit, "feature-login-2"),
    );
    check(
      "slash checkout",
      slash.branch === "feature/login" &&
        slash.name === "feature-login-2" &&
        slash.path === slashPath,
      slash.path,
    );
    await service.remove(repo, "feature/login");
    await rm(path.join(home, "worktree", loginCommit, "feature-login"), {
      recursive: true,
      force: true,
    });

    await exec("git", ["commit", "--allow-empty", "-m", "old tip"], {
      cwd: repo,
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2010-01-01T00:00:00Z",
        GIT_COMMITTER_DATE: "2010-01-01T00:00:00Z",
      },
    });
    await git(repo, ["branch", "sort-new"]);
    await exec("git", ["commit", "--allow-empty", "-m", "new tip"], {
      cwd: repo,
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2024-06-01T00:00:00Z",
        GIT_COMMITTER_DATE: "2024-06-01T00:00:00Z",
      },
    });
    await git(repo, ["branch", "sort-old"]);
    await setReflogStamp(repo, "sort-new", 1700000000);
    const oldLog = await setReflogStamp(repo, "sort-old", 1400000000);
    const sorted = await service.listBranches(repo);
    const newer = sorted.branches.findIndex((item) => item.name === "sort-new");
    const older = sorted.branches.findIndex((item) => item.name === "sort-old");
    check(
      "creation time beats commit date",
      newer !== -1 &&
        older !== -1 &&
        newer < older &&
        sorted.branches[newer].source === "reflog" &&
        sorted.branches[older].source === "reflog",
      sorted.branches
        .map((item) => `${item.name}:${item.source}:${item.createdAt}`)
        .join(","),
    );
    const known = sorted.branches.filter((item) => item.source === "reflog");
    check(
      "descending creation time",
      known.every(
        (item, index) =>
          index === 0 || known[index - 1].createdAt >= item.createdAt,
      ),
    );
    await expireReflog(repo, "sort-old");
    const expired = await service.listBranches(repo);
    const expiredOld = expired.branches.find(
      (item) => item.name === "sort-old",
    );
    const expiredNew = expired.branches.find(
      (item) => item.name === "sort-new",
    );
    check(
      "expired reflog is not creation time",
      expiredOld?.source === "commit" && expiredNew?.source === "reflog",
    );
    check(
      "expired reflog sorts after creation records",
      expired.branches.findIndex((item) => item.name === "sort-new") <
        expired.branches.findIndex((item) => item.name === "sort-old"),
    );
    await rm(oldLog);
    const fallback = await service.listBranches(repo);
    const oldItem = fallback.branches.find((item) => item.name === "sort-old");
    const newItem = fallback.branches.find((item) => item.name === "sort-new");
    check(
      "missing reflog is not creation time",
      oldItem?.source === "commit" &&
        newItem?.source === "reflog" &&
        oldItem.createdAt !== 1400000000,
      `${oldItem?.source ?? "missing"}:${oldItem?.createdAt ?? ""}`,
    );
    check(
      "missing reflog sorts after creation records",
      fallback.branches.findIndex((item) => item.name === "sort-new") <
        fallback.branches.findIndex((item) => item.name === "sort-old"),
    );

    const registrations = [];
    const titledService = createWorktreeService({
      home,
      registry: {
        create: async (dir, title) => {
          registrations.push({ dir, title });
          return { id: "titled-workspace", path: dir };
        },
        resolveByPath: async () => undefined,
        delete: async () => {},
      },
    });
    const named = await titledService.create(
      repo,
      "feature-d",
      undefined,
      "team/my-workspace",
    );
    const namedCommit = await head(repo);
    const namedPath = await realpath(
      path.join(home, "worktree", namedCommit, "feature-d"),
    );
    check(
      "workspace title does not set directory",
      named.branch === "feature-d" &&
        named.name === "feature-d" &&
        named.path === namedPath,
      named.path,
    );
    check(
      "workspace title is registered separately",
      named.workspaceName === "team/my-workspace" &&
        registrations.at(-1)?.title === "team/my-workspace" &&
        registrations.at(-1)?.dir === namedPath,
    );
    const kept = await service.remove(repo, "feature-d");
    check(
      "delete keeps branch by default",
      kept.branchDeleted === false && kept.removed === true,
    );
    const namedBranch = await exec(
      "git",
      ["show-ref", "--verify", "--quiet", "refs/heads/feature-d"],
      { cwd: repo },
    ).then(
      () => true,
      () => false,
    );
    check("custom title branch kept", namedBranch);
    const nestedNew = await service.create(
      repo,
      "feature/new-branch",
      undefined,
      "Nested Workspace",
    );
    const nestedNewPath = await realpath(
      path.join(home, "worktree", namedCommit, "feature-new-branch"),
    );
    check(
      "new nested branch uses flattened branch directory",
      nestedNew.branch === "feature/new-branch" &&
        nestedNew.name === "feature-new-branch" &&
        nestedNew.workspaceName === "Nested Workspace" &&
        nestedNew.path === nestedNewPath,
      nestedNew.path,
    );
    await service.remove(repo, "feature-new-branch", undefined, false, true);
    const dropped = await service.create(repo, "feature-e");
    const droppedCommit = await head(repo);
    const deleted = await service.remove(
      repo,
      "feature-e",
      undefined,
      false,
      true,
    );
    check(
      "deleteBranch removes branch",
      deleted.branchDeleted === true && deleted.removed === true,
    );
    const featureE = await exec(
      "git",
      ["show-ref", "--verify", "--quiet", "refs/heads/feature-e"],
      { cwd: repo },
    ).then(
      () => true,
      () => false,
    );
    check("branch actually deleted", featureE === false);
    let droppedParentGone = false;
    try {
      await access(path.dirname(dropped.path));
    } catch {
      droppedParentGone = true;
    }
    const expectedParent = await realpath(
      path.join(home, "worktree", droppedCommit),
    ).catch(() => "");
    check(
      "deleted worktree parent gone",
      droppedParentGone &&
        expectedParent === "" &&
        path.basename(path.dirname(dropped.path)) === droppedCommit,
    );

    const remote = path.join(root, "remote.git");
    await exec("git", ["init", "--bare", "-b", "main", remote]);
    await git(repo, ["remote", "add", "origin", remote]);
    await git(repo, ["push", "-u", "origin", "main"]);
    await git(repo, ["branch", "remote-only"]);
    await git(repo, ["push", "origin", "remote-only"]);
    await git(repo, ["branch", "-D", "remote-only"]);
    const remoteBranches = await service.listBranches(repo);
    check(
      "lists remote branch",
      remoteBranches.branches.some(
        (item) =>
          item.kind === "remote" &&
          item.name === "origin/remote-only" &&
          item.checkedOut === false &&
          item.directoryName === "remote-only",
      ),
    );
    check(
      "skips remote HEAD",
      remoteBranches.branches.every(
        (item) => item.name !== "origin" && !item.name.endsWith("/HEAD"),
      ),
    );
    let remoteMain = false;
    try {
      await service.checkout(repo, "origin/main");
    } catch (error) {
      remoteMain =
        error instanceof WorktreeError && error.code === "branch-checked-out";
    }
    check("remote of checked-out local is locked", remoteMain);
    const remoteCheckout = await service.checkout(
      repo,
      "origin/remote-only",
      undefined,
      "from-remote",
    );
    const remoteCommit = (
      await exec("git", ["rev-parse", "refs/remotes/origin/remote-only"], {
        cwd: repo,
      })
    ).stdout.trim();
    const remotePath = await realpath(
      path.join(home, "worktree", remoteCommit, "remote-only"),
    );
    check(
      "checkout remote branch uses branch directory",
      remoteCheckout.branch === "remote-only" &&
        remoteCheckout.name === "remote-only" &&
        remoteCheckout.workspaceName === "from-remote" &&
        remoteCheckout.path === remotePath,
      remoteCheckout.path,
    );
    const tracking = (
      await exec(
        "git",
        ["rev-parse", "--abbrev-ref", "remote-only@{upstream}"],
        { cwd: repo },
      )
    ).stdout.trim();
    check(
      "remote checkout tracks upstream",
      tracking === "origin/remote-only",
      tracking,
    );
    await service.remove(repo, "remote-only", undefined, false, true);
    await git(repo, ["branch", "diverged"]);
    await git(repo, ["push", "origin", "diverged"]);
    await exec(
      "git",
      ["commit", "--allow-empty", "-m", "move remote diverged"],
      { cwd: repo },
    );
    await git(repo, ["push", "origin", "HEAD:diverged"]);
    let diverged = false;
    try {
      await service.checkout(repo, "origin/diverged");
    } catch (error) {
      diverged =
        error instanceof WorktreeError && error.code === "branch-diverged";
    }
    check("refuse diverged remote", diverged);

    const leavingDirectory = async (cwd, args, options) => {
      if (args[0] === "worktree" && args[1] === "remove") {
        const target = args[args.length - 1];
        const names = await readdir(target);
        await Promise.all(
          names.map((entry) =>
            rm(path.join(target, entry), { recursive: true, force: true }),
          ),
        );
        return { stdout: "", stderr: "", code: 0 };
      }
      return runGit(cwd, args, options);
    };
    const sticky = createWorktreeService({ home, runGit: leavingDirectory });
    const stickyCreated = await sticky.create(repo, "sticky-dir");
    const stickyParent = path.dirname(stickyCreated.path);
    let stickyFiles = true;
    try {
      await access(path.join(stickyCreated.path, "README.md"));
    } catch {
      stickyFiles = false;
    }
    const stickyRemoved = await sticky.remove(
      repo,
      "sticky-dir",
      undefined,
      false,
      true,
    );
    let stickyLeafGone = false;
    let stickyParentGone = false;
    try {
      await access(stickyCreated.path);
    } catch {
      stickyLeafGone = true;
    }
    try {
      await access(stickyParent);
    } catch {
      stickyParentGone = true;
    }
    check(
      "leftover directory removed after files are gone",
      stickyFiles &&
        stickyRemoved.removed === true &&
        stickyLeafGone &&
        stickyParentGone,
    );

    const linkedBase = await service.create(repo, "linked-base");
    const beforeLinked = await head(repo);
    await exec("git", ["commit", "--allow-empty", "-m", "linked tip"], {
      cwd: linkedBase.path,
    });
    const linkedHead = await head(linkedBase.path);
    const fromLinked = await service.create(linkedBase.path, "from-linked");
    const fromLinkedHead = await head(fromLinked.path);
    check(
      "create uses workspace HEAD",
      linkedHead !== beforeLinked &&
        fromLinkedHead === linkedHead &&
        path.basename(path.dirname(fromLinked.path)) === linkedHead,
      fromLinked.path,
    );
    await service.remove(repo, "from-linked", undefined, false, true);
    await service.remove(repo, "linked-base", undefined, false, true);

    const parsed = parseWorktreeList(
      [
        "worktree /tmp/gone",
        "HEAD abc",
        "branch refs/heads/topic",
        "prunable gitdir file points to non-existent location",
        "",
        "worktree /tmp/live",
        "HEAD def",
        "branch refs/heads/live",
        "",
        "worktree /tmp/locked-gone",
        "HEAD ghi",
        "branch refs/heads/kept",
        "locked",
        "prunable gitdir file points to non-existent location",
        "",
      ].join("\n"),
    );
    check(
      "parse prunable checkout",
      parsed[0]?.prunable === true &&
        parsed[0]?.locked === false &&
        parsed[0]?.branch === "topic",
    );
    check(
      "parse live checkout",
      parsed[1]?.prunable === false && parsed[1]?.branch === "live",
    );
    check(
      "parse locked missing checkout",
      parsed[2]?.prunable === true &&
        parsed[2]?.locked === true &&
        parsed[2]?.branch === "kept",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  }
}

await main();
