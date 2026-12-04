/**
 * Host half: one authenticated route and one agent tool over the same
 * worktree operations. Neither changes the calling session's directory.
 */

import { WorktreeError, createWorktreeService, harnessHome } from "./git.js";

/** Cordis plugin name. */
export const name = "git-worktrees";
/** Route carrier, trust fence, tool registry, workspace records, and session directory. */
export const inject = [
  "webServer",
  "connection",
  "tools",
  "workspaceRegistry",
  "sessions",
  "workingDirectory",
];

/** POST pathname. The browser addresses the same path without the leading slash. */
export const GIT_WORKTREES_PATH = "/git-worktrees";

const BODY_LIMIT = 64 * 1024;

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  const service = createWorktreeService({
    home: harnessHome(),
    registry: {
      create: (dir, title) => ctx.workspaceRegistry.create(dir, title),
      resolveByPath: (dir) => ctx.workspaceRegistry.resolveByPath(dir),
      delete: (id) => ctx.workspaceRegistry.delete(id),
    },
  });

  ctx.effect(() =>
    ctx.webServer.register({
      kind: "exact",
      path: GIT_WORKTREES_PATH,
      handler: (req, res) => handle(ctx, service, req, res),
    }),
  );

  ctx.effect(() =>
    ctx.tools.register({
      name: "git_worktree",
      description:
        "List, create, or delete a Git worktree for a workspace. Create with name makes a new branch from HEAD and checks it out at ~/.dsh/worktree/<HEAD commit hash>/<branch-directory-name>. The directory name always comes from the branch, with slashes replaced by hyphens; workspaceName optionally sets only the workspace display title and never changes the directory. Create with branch checks out an existing local or remote branch instead; remote branches use the short local branch name for both the default title and directory. Remote branches create or reuse an implied local tracking branch. A branch that is already checked out is refused. Delete removes that checkout directory and its Git registration. The local branch is kept unless deleteBranch is true. If the directory has uncommitted files, delete is refused unless discardChanges is true, which also deletes those files and must be set only after the user confirms. This does not change the session working directory. Other worktrees, including ones under the repository, are not listed or deleted.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          action: {
            type: "string",
            enum: ["list", "create", "delete"],
            description:
              "list returns worktrees of this repository under ~/.dsh/worktree/<commit-hash>. create requires name or branch, not both. delete requires name and removes the directory.",
          },
          name: {
            type: "string",
            description:
              "For create, a new valid Git branch name that does not already exist; slashes are allowed and become hyphens in the directory. For delete, the managed worktree directory name. Required for create when branch is omitted, and for delete.",
          },
          branch: {
            type: "string",
            description:
              "Existing local or remote branch to check out instead of creating a new one. Do not pass name with it. The directory always comes from the branch name; remote branches use the short local name. Refused when the implied local branch is already checked out.",
          },
          workspaceName: {
            type: "string",
            description:
              "Optional workspace display title. Defaults to the branch name. This never changes the worktree directory name.",
          },
          discardChanges: {
            type: "boolean",
            description:
              "For delete only. Set true only after the user confirms that uncommitted files in that worktree should be deleted with the directory. Otherwise a dirty worktree is refused.",
          },
          deleteBranch: {
            type: "boolean",
            description:
              "For delete only. When true, delete the branch after removing the worktree. Refused if the branch is still checked out in another worktree.",
          },
          path: {
            type: "string",
            description:
              "Absolute directory of the Git workspace. Defaults to this session working directory.",
          },
        },
        required: ["action"],
      },
      timeoutMs: 330000,
      isConcurrencySafe: (args) =>
        args !== null && typeof args === "object" && args.action === "list",
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            action: { type: "string" },
            git: { type: "boolean" },
            projectName: { type: "string" },
            path: { type: "string" },
            branch: { type: "string" },
            name: { type: "string" },
            workspaceName: { type: "string" },
            removed: { type: "boolean" },
            discarded: { type: "boolean" },
            branchDeleted: { type: "boolean" },
            workspaceId: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  name: { type: "string" },
                  path: { type: "string" },
                  branch: { type: "string" },
                },
                required: ["name", "path", "branch"],
              },
            },
          },
          required: ["action"],
        },
        render: (_args, value) => [
          { type: "text", text: JSON.stringify(value) },
        ],
      },
      presentCall: (args) => ({
        card: "generic",
        title: "git_worktree",
        rawInput: args,
      }),
      async execute(args, exec) {
        const action = field(args, "action");
        const name = field(args, "name");
        const given = field(args, "path");
        const directory = given ?? sessionDirectory(ctx, exec.agent);
        if (action === "list") {
          const inspected = await service.inspect(directory, exec.signal);
          return {
            action,
            git: inspected.git,
            ...(inspected.projectName == null
              ? {}
              : { projectName: inspected.projectName }),
            items: inspected.items.map((item) => ({
              name: item.name,
              path: item.path,
              branch: item.branch,
            })),
          };
        }
        if (action === "create") {
          const branch = field(args, "branch");
          const workspaceName = field(args, "workspaceName");
          if (branch !== undefined && name !== undefined)
            throw new WorktreeError(
              "invalid-name",
              "pass either name or branch, not both",
            );
          if (branch !== undefined) {
            const created = await service.checkout(
              directory,
              branch,
              exec.signal,
              workspaceName,
            );
            return { action, ...created };
          }
          if (name === undefined)
            throw new WorktreeError("invalid-name", "name is required");
          const created = await service.create(
            directory,
            name,
            exec.signal,
            workspaceName,
          );
          return { action, ...created };
        }
        if (action === "delete") {
          if (name === undefined)
            throw new WorktreeError("invalid-name", "name is required");
          const discardChanges =
            args !== null &&
            typeof args === "object" &&
            args.discardChanges === true;
          const deleteBranch =
            args !== null &&
            typeof args === "object" &&
            args.deleteBranch === true;
          const removed = await service.remove(
            directory,
            name,
            exec.signal,
            discardChanges,
            deleteBranch,
          );
          return { action, ...removed };
        }
        throw new WorktreeError(
          "invalid-action",
          "action must be list, create, or delete",
        );
      },
    }),
  );
}

/**
 * @param {unknown} args
 * @param {string} key
 * @returns {string | undefined}
 */
function field(args, key) {
  if (args === null || typeof args !== "object" || !Object.hasOwn(args, key))
    return undefined;
  const value = args[key];
  return typeof value === "string" ? value : undefined;
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ id: string } | undefined} agent
 * @returns {string}
 */
function sessionDirectory(ctx, agent) {
  if (agent === undefined)
    throw new WorktreeError(
      "no-session",
      "path is required when no session is available",
    );
  const session = ctx.sessions.get(agent.id);
  if (session === undefined)
    throw new WorktreeError(
      "no-session",
      "the calling session is not available",
    );
  return ctx.workingDirectory.get(session);
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {ReturnType<typeof createWorktreeService>} service
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handle(ctx, service, req, res) {
  const rejection = ctx.connection.requestRejection(req);
  if (rejection !== undefined) {
    res.statusCode = rejection;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("allow", "POST");
    send(res, { ok: false, code: "method", message: "POST is required" });
    return;
  }
  const type = String(req.headers["content-type"] ?? "")
    .split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (type !== "application/json") {
    res.statusCode = 415;
    send(res, {
      ok: false,
      code: "unsupported-media-type",
      message: "content-type must be application/json",
    });
    return;
  }
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (error) {
    res.statusCode = 400;
    send(res, {
      ok: false,
      code: "invalid-body",
      message: error instanceof Error ? error.message : "invalid JSON",
    });
    return;
  }
  if (body === null || typeof body !== "object") {
    res.statusCode = 400;
    send(res, {
      ok: false,
      code: "invalid-body",
      message: "JSON object is required",
    });
    return;
  }
  const action = body.action;
  const workspacePath = body.path;
  const name = body.name;
  if (typeof workspacePath !== "string" || typeof action !== "string") {
    res.statusCode = 400;
    send(res, {
      ok: false,
      code: "invalid-body",
      message: "action and path are required",
    });
    return;
  }
  try {
    if (action === "inspect") {
      send(res, { ok: true, ...(await service.inspect(workspacePath)) });
      return;
    }
    if (action === "branches") {
      send(res, { ok: true, ...(await service.listBranches(workspacePath)) });
      return;
    }
    if (action === "create" && typeof body.branch === "string") {
      if (typeof name === "string") {
        res.statusCode = 400;
        send(res, {
          ok: false,
          code: "invalid-body",
          message: "pass name or branch, not both",
        });
        return;
      }
      const workspaceName =
        typeof body.workspaceName === "string" ? body.workspaceName : undefined;
      send(res, {
        ok: true,
        ...(await service.checkout(
          workspacePath,
          body.branch,
          undefined,
          workspaceName,
        )),
      });
      return;
    }
    if (typeof name !== "string") {
      res.statusCode = 400;
      send(res, {
        ok: false,
        code: "invalid-body",
        message: "name is required",
      });
      return;
    }
    if (action === "create") {
      const workspaceName =
        typeof body.workspaceName === "string" ? body.workspaceName : undefined;
      send(res, {
        ok: true,
        ...(await service.create(
          workspacePath,
          name,
          undefined,
          workspaceName,
        )),
      });
      return;
    }
    if (action === "changes") {
      send(res, { ok: true, ...(await service.changes(workspacePath, name)) });
      return;
    }
    if (action === "remove") {
      send(res, {
        ok: true,
        ...(await service.remove(
          workspacePath,
          name,
          undefined,
          body.discardChanges === true,
          body.deleteBranch === true,
        )),
      });
      return;
    }
    res.statusCode = 400;
    send(res, {
      ok: false,
      code: "invalid-action",
      message: "action must be inspect, branches, changes, create, or remove",
    });
  } catch (error) {
    const code = error instanceof WorktreeError ? error.code : "git-failed";
    const message =
      error instanceof Error ? error.message : "worktree operation failed";
    const files =
      error instanceof WorktreeError && Array.isArray(error.files)
        ? error.files
        : undefined;
    const count =
      error instanceof WorktreeError && typeof error.count === "number"
        ? error.count
        : undefined;
    res.statusCode =
      code === "git-failed" || code === "git-missing" ? 500 : 409;
    send(res, {
      ok: false,
      code,
      message,
      ...(files === undefined ? {} : { files, count }),
    });
  }
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @returns {Promise<string>}
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(new WorktreeError("invalid-body", "request body is too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

/**
 * @param {import('node:http').ServerResponse} res
 * @param {Record<string, unknown>} payload
 */
function send(res, payload) {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
