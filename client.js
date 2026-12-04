window.__ModuleLoader__.load({
  id: "@local/git-worktrees",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const ROUTE = "git-worktrees";

    const dialog = {
      current: null,
      listeners: new Set(),
      get() {
        return this.current;
      },
      set(next) {
        this.current = next;
        for (const listener of this.listeners) listener();
      },
      subscribe(listener) {
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      },
    };

    const en = {
      "menu.create": "Create worktree",
      "menu.list": "Worktrees",
      "menu.open": "Open",
      "menu.delete": "Delete worktree",
      "dialog.createTitle": "Create worktree",
      "dialog.deleteTitle": "Delete worktree",
      "dialog.name": "Branch name",
      "dialog.nameHint":
        "Type to search local and remote branches. No exact match creates a new branch.",
      "dialog.branchPlaceholder": "Search or enter a new branch",
      "dialog.newBranch":
        "No existing branch matches. Create new branch {name}.",
      "dialog.branchLabel": "Branch",
      "dialog.directory": "Directory",
      "dialog.workspaceName": "Workspace name",
      "dialog.workspaceNameHint":
        "Optional display title only. Leave empty to use the branch name. This does not change the directory name.",
      "dialog.commitTime": "Commit",
      "dialog.branchesLoading": "Searching local and remote branches…",
      "dialog.checkedOut": "Checked out",
      "dialog.remote": "remote",
      "dialog.useExisting":
        "This checks out the existing branch and does not create a new one.",
      "dialog.useExistingLocal":
        "This checks out the existing local branch {short} and does not create a new one.",
      "dialog.useRemote":
        "This creates local branch {short} from {name} and checks it out.",
      "dialog.retry": "Retry",
      "dialog.cancel": "Cancel",
      "dialog.confirmCreate": "Create",
      "dialog.confirmCheckout": "Check out branch",
      "dialog.confirmDelete": "Delete directory",
      "dialog.confirmDeleteDirty": "Delete directory and uncommitted files",
      "dialog.confirmDeleteBranch": "Delete directory and branch",
      "dialog.confirmDeleteDirtyBranch":
        "Delete directory, uncommitted files, and branch",
      "dialog.deleteBranch": "Also delete branch",
      "dialog.deleteBody":
        "Delete the worktree directory. Sessions stay under Ungrouped.",
      "dialog.deleteBodyKeepBranch": "The branch is kept.",
      "dialog.deleteBodyDeleteBranch": "The branch is deleted too.",
      "dialog.checking": "Checking for uncommitted files…",
      "dialog.dirtyBody":
        "This directory has uncommitted files and code. Deleting the directory also deletes those files. This cannot be undone.",
      "dialog.dirtyMore": "and {count} more",
      "dialog.busy": "Working…",
      "toast.created": "Worktree created",
      "toast.deleted": "Worktree directory deleted.",
      "toast.deletedDirty": "Worktree directory and uncommitted files deleted.",
      "toast.deletedBranch": "Worktree and branch deleted.",
      "toast.deletedDirtyBranch":
        "Worktree, uncommitted files, and branch deleted.",
      "toast.opened": "Worktree opened",
      "toast.openFailed": "The worktree was created but could not be opened.",
      "error.invalid-name": "Enter a valid Git branch name.",
      "error.branch-exists":
        "That branch already exists. Choose its matching suggestion in the branch field.",
      "error.branches-not-ready":
        "Finish the branch search before creating a worktree. Retry first if the search failed.",
      "error.branch-missing": "That branch does not exist.",
      "error.branch-checked-out": "That branch is already checked out.",
      "error.branch-still-checked-out":
        "The directory was deleted, but the branch is still checked out in another worktree, so the branch was kept.",
      "error.branch-diverged":
        "A local branch with that name already exists and points at a different commit.",
      "error.path-exists": "That directory already exists.",
      "error.dirty":
        "This worktree has uncommitted files. Deleting it would also delete those files. Confirm that before deleting.",
      "error.not-git": "This workspace is not a Git repository.",
      "error.not-managed": "This worktree is not under ~/.dsh/worktree.",
      "error.git-missing": "Git is not available.",
      "error.fallback": "The worktree operation failed.",
    };
    const zh = {
      "menu.create": "创建工作树",
      "menu.list": "工作树",
      "menu.open": "打开",
      "menu.delete": "删除工作树",
      "dialog.createTitle": "创建工作树",
      "dialog.name": "分支名",
      "dialog.nameHint": "输入以搜索本地和远程分支，没有完全匹配时创建新分支。",
      "dialog.branchPlaceholder": "搜索或输入新分支名",
      "dialog.newBranch": "没有匹配的已有分支，将创建新分支 {name}。",
      "dialog.branchLabel": "分支",
      "dialog.directory": "目录",
      "dialog.workspaceName": "工作区名称",
      "dialog.workspaceNameHint":
        "可选，仅用于工作区显示名称；留空使用分支名，不影响目录名。",
      "dialog.commitTime": "提交",
      "dialog.branchesLoading": "正在搜索本地和远程分支…",
      "dialog.checkedOut": "已检出",
      "dialog.remote": "远程",
      "dialog.useExisting": "将检出这个已有分支，不会新建分支。",
      "dialog.useExistingLocal": "将检出已有的本地分支 {short}，不会新建分支。",
      "dialog.useRemote": "将从 {name} 创建本地分支 {short} 并检出。",
      "dialog.retry": "重试",
      "dialog.cancel": "取消",
      "dialog.confirmCreate": "创建",
      "dialog.confirmCheckout": "检出该分支",
      "dialog.deleteTitle": "删除工作树",
      "dialog.confirmDelete": "删除目录",
      "dialog.confirmDeleteDirty": "删除目录和未提交文件",
      "dialog.confirmDeleteBranch": "删除目录和分支",
      "dialog.confirmDeleteDirtyBranch": "删除目录、未提交文件和分支",
      "dialog.deleteBranch": "同时删除分支",
      "dialog.deleteBody": "删除工作树目录。会话会留在未分组。",
      "dialog.deleteBodyKeepBranch": "保留分支。",
      "dialog.deleteBodyDeleteBranch": "同时删除分支。",
      "dialog.checking": "正在检查未提交的文件…",
      "dialog.dirtyBody":
        "这个目录还有未提交的文件和代码。删除目录会把这些未提交的内容一起删除，且无法恢复。",
      "dialog.dirtyMore": "还有 {count} 个",
      "dialog.busy": "正在处理…",
      "toast.created": "工作树已创建",
      "toast.deleted": "已删除工作树目录。",
      "toast.deletedDirty": "已删除工作树目录和未提交的文件。",
      "toast.deletedBranch": "已删除工作树和分支。",
      "toast.deletedDirtyBranch": "已删除工作树、未提交的文件和分支。",
      "toast.opened": "已打开工作树",
      "toast.openFailed": "工作树已创建，但无法打开。",
      "error.invalid-name": "请输入一个合法的 Git 分支名。",
      "error.branch-exists":
        "这个分支已经存在。请在分支输入框的匹配结果中选择它。",
      "error.branches-not-ready":
        "请先完成分支搜索；如果搜索失败，请重试后再创建。",
      "error.branch-missing": "这个分支不存在。",
      "error.branch-checked-out": "这个分支已经检出，不能再创建工作树。",
      "error.branch-still-checked-out":
        "目录已删除，但这个分支还在其他工作树中检出，所以分支已保留。",
      "error.branch-diverged": "本地已有同名分支，但指向的提交不同。",
      "error.path-exists": "这个目录已经存在。",
      "error.dirty":
        "这个工作树还有未提交的文件。删除会把这些文件一起删掉。请确认后再删除。",
      "error.not-git": "当前工作区不是 Git 仓库。",
      "error.not-managed": "这个工作树不在 ~/.dsh/worktree 里。",
      "error.git-missing": "找不到 Git。",
      "error.fallback": "工作树操作失败。",
    };

    /**
     * @param {string} url
     * @param {Record<string, string>} body
     */
    async function post(url, body) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(body),
      });
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (payload && typeof payload === "object") return payload;
      return {
        ok: false,
        code: "git-failed",
        message: `HTTP ${String(response.status)}`,
      };
    }

    /**
     * @param {(key: string) => string} t
     * @param {{ code?: string, message?: string } | null | undefined} result
     */
    /**
     * @param {number} unix
     * @param {string} locale
     */
    function formatCreated(unix, locale) {
      if (typeof unix !== "number" || !Number.isFinite(unix) || unix <= 0)
        return "";
      const date = new Date(unix * 1000);
      if (Number.isNaN(date.getTime())) return "";
      const tag = locale === "zh" ? "zh-CN" : locale;
      const sameYear = date.getFullYear() === new Date().getFullYear();
      return date.toLocaleString(
        tag || undefined,
        sameYear
          ? {
              month: "numeric",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }
          : { year: "numeric", month: "numeric", day: "numeric" },
      );
    }

    /**
     * @param {{ createdAt?: number, source?: string }} branch
     * @param {string} locale
     * @param {(key: string) => string} t
     */
    function formatBranchTime(branch, locale, t) {
      const created = formatCreated(branch.createdAt, locale);
      if (created === "") return "";
      return branch.source === "commit"
        ? `${t("dialog.commitTime")} ${created}`
        : created;
    }

    /**
     * @param {{ name?: string, branch?: string }} item
     */
    function worktreeLabel(item) {
      if (
        typeof item.branch === "string" &&
        item.branch !== "" &&
        item.branch !== item.name
      )
        return `${item.name} (${item.branch})`;
      return item.name;
    }

    function failureText(t, result) {
      const code = result && typeof result.code === "string" ? result.code : "";
      const known = t(`error.${code}`);
      if (known !== `error.${code}`) return known;
      return result &&
        typeof result.message === "string" &&
        result.message !== ""
        ? result.message
        : t("error.fallback");
    }

    /**
     * @param {import('@deepseek-ai/cordis').Context} ctx
     * @param {string} directory
     * @param {string} [title] - optional display title, independent of the directory.
     */
    async function openDirectory(ctx, directory, title) {
      let view = await ctx.workspaces.create({ path: directory });
      if (
        typeof title === "string" &&
        title.trim() !== "" &&
        view.title !== title.trim()
      ) {
        view = await ctx.workspaces.rename(view.workspaceId, title.trim());
      }
      await ctx.uiWorkspace.openWorkspace(view.workspaceId);
    }

    /**
     * Keep the path preview aligned with the Host's branch-derived directory.
     * @param {string} branch
     */
    function directoryPreviewForBranch(branch) {
      if (branch === "") return "…";
      const sanitized = branch
        .replace(/[\\/]+/g, "-")
        .replace(/^\.+/, "")
        .replace(/-+$/, "");
      const trimmed =
        sanitized.length > 100
          ? sanitized.slice(0, 100).replace(/[.-]+$/, "")
          : sanitized;
      return trimmed === "" ? "…" : trimmed;
    }

    function Dialog({ ctx }) {
      const request = React.useSyncExternalStore(
        (listener) => dialog.subscribe(listener),
        () => dialog.get(),
      );
      const localeId = React.useSyncExternalStore(
        (listener) => ctx.locale.subscribe(listener),
        () => ctx.locale.getSnapshot().active,
      );
      const t = React.useMemo(
        () => ctx.locale.bind("git-worktrees"),
        [ctx, localeId],
      );
      const [name, setName] = React.useState("");
      const [workspaceName, setWorkspaceName] = React.useState("");
      const [error, setError] = React.useState("");
      const [errorCode, setErrorCode] = React.useState("");
      const [busy, setBusy] = React.useState(false);
      const [suggestionsOpen, setSuggestionsOpen] = React.useState(false);
      const [branches, setBranches] = React.useState(null);
      const [branchesError, setBranchesError] = React.useState("");
      const [branchesLoading, setBranchesLoading] = React.useState(false);
      const [changes, setChanges] = React.useState(null);
      const [changesAttempt, setChangesAttempt] = React.useState(0);
      const [deleteBranch, setDeleteBranch] = React.useState(false);
      const inputRef = React.useRef(null);
      const workspaceInputRef = React.useRef(null);
      const loadId = React.useRef(0);
      const lastKind = request === null ? "" : request.kind;

      React.useEffect(() => {
        setName("");
        setWorkspaceName("");
        setError("");
        setErrorCode("");
        setBusy(false);
        setSuggestionsOpen(false);
        setBranches(null);
        setBranchesError("");
        setBranchesLoading(false);
        setChanges(null);
        setChangesAttempt(0);
        setDeleteBranch(false);
      }, [lastKind, request?.token]);

      React.useEffect(() => {
        if (request === null) return undefined;
        const onKey = (event) => {
          if (event.key === "Escape" && !busy) {
            event.preventDefault();
            if (suggestionsOpen) setSuggestionsOpen(false);
            else dialog.set(null);
          }
        };
        document.addEventListener("keydown", onKey);
        return () => {
          document.removeEventListener("keydown", onKey);
        };
      }, [request, busy, suggestionsOpen]);

      React.useEffect(() => {
        if (request === null || request.kind !== "delete") return undefined;
        const token = request.token;
        const itemName = request.item.name;
        const workspacePath = request.path;
        let cancelled = false;
        (async () => {
          try {
            const result = await post(ROUTE, {
              action: "changes",
              path: workspacePath,
              name: itemName,
            });
            if (cancelled || dialog.get()?.token !== token) return;
            if (!result.ok) {
              setChanges({ error: failureText(t, result) });
              return;
            }
            setChanges({
              dirty: result.dirty === true,
              files: Array.isArray(result.files) ? result.files : [],
              count: typeof result.count === "number" ? result.count : 0,
            });
          } catch (caught) {
            if (cancelled || dialog.get()?.token !== token) return;
            setChanges({
              error:
                caught instanceof Error ? caught.message : t("error.fallback"),
            });
          }
        })();
        return () => {
          cancelled = true;
        };
      }, [request, localeId, t, changesAttempt]);

      const nodeRef = React.useRef(null);
      React.useEffect(() => {
        const node = nodeRef.current;
        if (node === null || request === null) return undefined;
        if (!node.open) node.showModal();
        const frame = requestAnimationFrame(() => {
          if (request.kind === "create") workspaceInputRef.current?.focus();
          else inputRef.current?.focus();
        });
        return () => {
          cancelAnimationFrame(frame);
        };
      }, [request]);

      if (request === null) return null;

      const close = () => {
        if (!busy) dialog.set(null);
      };
      const creating = request.kind === "create";
      const branchQuery = name.trim();
      const selected =
        creating && branchQuery !== "" && Array.isArray(branches)
          ? branches.find((item) => item.name === branchQuery)
          : undefined;
      const usingBranch = selected !== undefined;
      const branchUnavailable = usingBranch && selected.checkedOut === true;
      const workspaceNameTrimmed = workspaceName.trim();
      const previewName = usingBranch
        ? typeof selected.directoryName === "string" &&
          selected.directoryName !== ""
          ? selected.directoryName
          : "…"
        : directoryPreviewForBranch(branchQuery);
      const defaultWorkspaceName = usingBranch
        ? selected.kind === "remote"
          ? selected.short || selected.name
          : selected.name
        : branchQuery;
      const previewHash = usingBranch
        ? typeof selected.commit === "string" && selected.commit !== ""
          ? selected.commit
          : "<commit-hash>"
        : typeof request.headCommit === "string" && request.headCommit !== ""
          ? request.headCommit
          : "<commit-hash>";
      const preview = creating
        ? `~/.dsh/worktree/${previewHash}/${previewName}`
        : request.item.path;
      const query = branchQuery.toLowerCase();
      const filteredBranches =
        Array.isArray(branches) && query !== ""
          ? branches.filter((branch) => {
              const haystack =
                `${branch.name}\n${typeof branch.short === "string" ? branch.short : ""}`.toLowerCase();
              return haystack.includes(query);
            })
          : [];
      const suggestionsVisible =
        creating &&
        suggestionsOpen &&
        branchQuery !== "" &&
        (branchesLoading ||
          branchesError !== "" ||
          filteredBranches.length > 0);
      const deleteReady =
        !creating && changes !== null && typeof changes.error !== "string";
      const branchFate = deleteBranch
        ? t("dialog.deleteBodyDeleteBranch")
        : t("dialog.deleteBodyKeepBranch");
      const remoteLocal =
        usingBranch && selected.kind === "remote" && Array.isArray(branches)
          ? branches.find(
              (item) => item.kind !== "remote" && item.name === selected.short,
            )
          : undefined;
      const checkoutHint = !usingBranch
        ? ""
        : branchUnavailable
          ? t("error.branch-checked-out")
          : selected.kind === "remote" && remoteLocal === undefined
            ? t("dialog.useRemote")
                .replace("{short}", selected.short || "")
                .replace("{name}", selected.name)
            : selected.kind === "remote"
              ? t("dialog.useExistingLocal").replace(
                  "{short}",
                  selected.short || selected.name,
                )
              : t("dialog.useExisting");
      const branchActionHint = usingBranch
        ? checkoutHint
        : branchQuery !== "" &&
            branches !== null &&
            !branchesLoading &&
            branchesError === ""
          ? t("dialog.newBranch").replace("{name}", branchQuery)
          : t("dialog.nameHint");
      const reportError = (result) => {
        const code =
          result && typeof result.code === "string" ? result.code : "";
        setErrorCode(code);
        setError(failureText(t, result));
      };
      const loadBranches = async () => {
        const token = request.token;
        const id = loadId.current + 1;
        loadId.current = id;
        setBranchesLoading(true);
        setBranchesError("");
        try {
          const result = await post(ROUTE, {
            action: "branches",
            path: request.path,
          });
          if (dialog.get()?.token !== token || id !== loadId.current) return;
          if (!result.ok) {
            setBranchesError(failureText(t, result));
            return;
          }
          const next = Array.isArray(result.branches) ? result.branches : [];
          setBranches(next);
        } catch (caught) {
          if (dialog.get()?.token !== token || id !== loadId.current) return;
          setBranchesError(
            caught instanceof Error ? caught.message : t("error.fallback"),
          );
        } finally {
          if (dialog.get()?.token === token && id === loadId.current)
            setBranchesLoading(false);
        }
      };
      const searchBranches = (value) => {
        setName(value);
        setSuggestionsOpen(value.trim() !== "");
        setError("");
        if (
          value.trim() !== "" &&
          branches === null &&
          !branchesLoading &&
          branchesError === ""
        )
          void loadBranches();
      };
      const chooseBranch = (branch) => {
        if (
          busy ||
          branch.checkedOut === true ||
          typeof branch.name !== "string"
        )
          return;
        setName(branch.name);
        setSuggestionsOpen(false);
        setError("");
        inputRef.current?.focus();
      };
      const submit = async () => {
        if (busy) return;
        setBusy(true);
        setError("");
        setErrorCode("");
        try {
          if (creating) {
            const trimmed = name.trim();
            if (trimmed === "") {
              setError(t("error.invalid-name"));
              setBusy(false);
              return;
            }
            if (branches === null || branchesLoading || branchesError !== "") {
              setError(t("error.branches-not-ready"));
              setBusy(false);
              return;
            }
            if (branchUnavailable) {
              setError(t("error.branch-checked-out"));
              setBusy(false);
              return;
            }
            const workspaceTitle =
              workspaceNameTrimmed !== "" ? workspaceNameTrimmed : undefined;
            const created = usingBranch
              ? await post(ROUTE, {
                  action: "create",
                  path: request.path,
                  branch: selected.name,
                  ...(workspaceTitle === undefined
                    ? {}
                    : { workspaceName: workspaceTitle }),
                })
              : await post(ROUTE, {
                  action: "create",
                  path: request.path,
                  name: trimmed,
                  ...(workspaceTitle === undefined
                    ? {}
                    : { workspaceName: workspaceTitle }),
                });
            if (!created.ok) {
              reportError(created);
              setBusy(false);
              return;
            }
            if (typeof created.path !== "string" || created.path === "") {
              setError(t("error.fallback"));
              setBusy(false);
              return;
            }
            const createdPath = created.path;
            dialog.set(null);
            ctx.contextMenus.notify(t("toast.created"), true);
            try {
              const title =
                workspaceTitle ??
                (typeof created.workspaceName === "string"
                  ? created.workspaceName
                  : defaultWorkspaceName);
              await openDirectory(ctx, createdPath, title);
            } catch (caught) {
              const detail =
                caught instanceof Error && caught.message !== ""
                  ? caught.message
                  : t("toast.openFailed");
              ctx.contextMenus.notify(
                `${t("toast.openFailed")} ${createdPath} ${detail}`,
                false,
              );
            }
            return;
          }
          if (changes === null || typeof changes.error === "string") {
            setBusy(false);
            return;
          }
          const removed = await post(ROUTE, {
            action: "remove",
            path: request.path,
            name: request.item.name,
            ...(changes?.dirty === true ? { discardChanges: true } : {}),
            ...(deleteBranch ? { deleteBranch: true } : {}),
          });
          if (!removed.ok && removed.code === "dirty") {
            setChanges({
              dirty: true,
              files: Array.isArray(removed.files) ? removed.files : [],
              count: typeof removed.count === "number" ? removed.count : 0,
            });
            setBusy(false);
            return;
          }
          if (!removed.ok) {
            reportError(removed);
            setBusy(false);
            return;
          }
          dialog.set(null);
          let toastKey;
          if (deleteBranch) {
            toastKey =
              removed.discarded === true
                ? "toast.deletedDirtyBranch"
                : "toast.deletedBranch";
          } else {
            toastKey =
              removed.discarded === true
                ? "toast.deletedDirty"
                : "toast.deleted";
          }
          ctx.contextMenus.notify(t(toastKey), true);
        } catch (caught) {
          setError(
            caught instanceof Error ? caught.message : t("error.fallback"),
          );
          setBusy(false);
        }
      };

      return h(
        "dialog",
        {
          ref: nodeRef,
          className: "gwt-dialog",
          "aria-labelledby": "gwt-title",
          onCancel: (event) => {
            event.preventDefault();
            close();
          },
          onClick: (event) => {
            if (event.target === event.currentTarget) close();
          },
        },
        h("style", null, styles),
        h(
          "h2",
          { id: "gwt-title", className: "gwt-title" },
          t(creating ? "dialog.createTitle" : "dialog.deleteTitle"),
        ),
        h(
          "div",
          { className: "gwt-scroll" },
          creating
            ? h(
                "label",
                { className: "gwt-label", htmlFor: "gwt-workspace" },
                t("dialog.workspaceName"),
              )
            : changes === null
              ? h("p", { className: "gwt-hint" }, t("dialog.checking"))
              : typeof changes.error === "string"
                ? h(
                    "p",
                    { className: "gwt-error", role: "alert" },
                    changes.error,
                    " ",
                    h(
                      "button",
                      {
                        type: "button",
                        className: "gwt-text-button gwt-inline",
                        disabled: busy,
                        onClick: () => {
                          setChanges(null);
                          setChangesAttempt((attempt) => attempt + 1);
                        },
                      },
                      t("dialog.retry"),
                    ),
                  )
                : changes.dirty === true
                  ? h(
                      "div",
                      { className: "gwt-dirty" },
                      h(
                        "p",
                        { className: "gwt-warn", role: "alert" },
                        t("dialog.dirtyBody"),
                      ),
                      h(
                        "p",
                        { className: "gwt-hint" },
                        `${t("dialog.branchLabel")}: ${request.item.branch}`,
                      ),
                      changes.files.length === 0
                        ? null
                        : h(
                            "ul",
                            { className: "gwt-files" },
                            changes.files.map((file, index) =>
                              h("li", { key: `${file}:${index}` }, file),
                            ),
                          ),
                      changes.count > changes.files.length
                        ? h(
                            "p",
                            { className: "gwt-hint" },
                            t("dialog.dirtyMore").replace(
                              "{count}",
                              String(changes.count - changes.files.length),
                            ),
                          )
                        : null,
                    )
                  : h(
                      "div",
                      null,
                      h("p", { className: "gwt-body" }, t("dialog.deleteBody")),
                      h(
                        "p",
                        { className: "gwt-hint" },
                        `${t("dialog.branchLabel")}: ${request.item.branch}`,
                      ),
                    ),
          creating
            ? h(
                "div",
                { className: "gwt-field" },
                h("input", {
                  id: "gwt-workspace",
                  ref: workspaceInputRef,
                  className: "gwt-input",
                  value: workspaceName,
                  disabled: busy,
                  placeholder: defaultWorkspaceName,
                  autoComplete: "off",
                  spellCheck: false,
                  onChange: (event) => setWorkspaceName(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === "Enter") void submit();
                  },
                }),
                h(
                  "p",
                  { className: "gwt-hint" },
                  t("dialog.workspaceNameHint"),
                ),
              )
            : null,
          creating
            ? h(
                "label",
                { className: "gwt-label", htmlFor: "gwt-name" },
                t("dialog.name"),
              )
            : null,
          creating
            ? h(
                "div",
                {
                  className: "gwt-field gwt-combobox",
                  onBlur: (event) => {
                    if (!event.currentTarget.contains(event.relatedTarget))
                      setSuggestionsOpen(false);
                  },
                },
                h("input", {
                  id: "gwt-name",
                  ref: inputRef,
                  className: "gwt-input",
                  value: name,
                  disabled: busy,
                  placeholder: t("dialog.branchPlaceholder"),
                  autoComplete: "off",
                  spellCheck: false,
                  role: "combobox",
                  "aria-autocomplete": "list",
                  "aria-expanded": suggestionsVisible,
                  "aria-controls": "gwt-branch-suggestions",
                  onChange: (event) => {
                    searchBranches(event.target.value);
                  },
                  onFocus: () => {
                    if (name.trim() === "") return;
                    setSuggestionsOpen(true);
                    if (
                      branches === null &&
                      !branchesLoading &&
                      branchesError === ""
                    )
                      void loadBranches();
                  },
                  onKeyDown: (event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void submit();
                    }
                  },
                }),
                suggestionsVisible
                  ? h(
                      "div",
                      {
                        id: "gwt-branch-suggestions",
                        className: "gwt-suggestions",
                      },
                      branchesLoading
                        ? h(
                            "p",
                            { className: "gwt-suggestion-status" },
                            t("dialog.branchesLoading"),
                          )
                        : null,
                      branchesError === ""
                        ? null
                        : h(
                            "p",
                            {
                              className: "gwt-error gwt-suggestion-status",
                              role: "alert",
                            },
                            branchesError,
                            " ",
                            h(
                              "button",
                              {
                                type: "button",
                                className: "gwt-text-button gwt-inline",
                                disabled: busy,
                                onClick: () => {
                                  void loadBranches();
                                },
                              },
                              t("dialog.retry"),
                            ),
                          ),
                      filteredBranches.length > 0
                        ? h(
                            "ul",
                            { className: "gwt-branch-list", role: "listbox" },
                            filteredBranches.map((branch) => {
                              const created = formatBranchTime(
                                branch,
                                localeId,
                                t,
                              );
                              const active =
                                usingBranch && selected.name === branch.name;
                              return h(
                                "li",
                                {
                                  key: `${branch.kind ?? "local"}:${branch.name}`,
                                  role: "presentation",
                                },
                                h(
                                  "button",
                                  {
                                    type: "button",
                                    className: "gwt-branch",
                                    disabled:
                                      busy || branch.checkedOut === true,
                                    role: "option",
                                    "aria-selected": active,
                                    title: branch.name,
                                    onMouseDown: (event) => {
                                      event.preventDefault();
                                    },
                                    onClick: () => {
                                      chooseBranch(branch);
                                    },
                                  },
                                  h(
                                    "span",
                                    { className: "gwt-branch-name" },
                                    branch.name,
                                  ),
                                  created === ""
                                    ? null
                                    : h(
                                        "span",
                                        { className: "gwt-branch-time" },
                                        created,
                                      ),
                                  branch.kind === "remote"
                                    ? h(
                                        "span",
                                        { className: "gwt-badge" },
                                        t("dialog.remote"),
                                      )
                                    : null,
                                  branch.checkedOut === true
                                    ? h(
                                        "span",
                                        { className: "gwt-badge" },
                                        t("dialog.checkedOut"),
                                      )
                                    : null,
                                ),
                              );
                            }),
                          )
                        : null,
                    )
                  : null,
                h(
                  "p",
                  { className: branchUnavailable ? "gwt-error" : "gwt-hint" },
                  branchActionHint,
                ),
              )
            : null,
          creating ? null : h("p", { className: "gwt-hint" }, preview),
          deleteReady
            ? h(
                "label",
                { className: "gwt-check" },
                h("input", {
                  type: "checkbox",
                  checked: deleteBranch,
                  disabled: busy,
                  onChange: (event) => setDeleteBranch(event.target.checked),
                }),
                h("span", null, t("dialog.deleteBranch")),
              )
            : null,
          deleteReady ? h("p", { className: "gwt-hint" }, branchFate) : null,
          creating
            ? h("p", { className: "gwt-label" }, t("dialog.directory"))
            : null,
          creating ? h("p", { className: "gwt-path" }, preview) : null,
          error === ""
            ? null
            : h("p", { className: "gwt-error", role: "alert" }, error),
        ),
        h(
          "div",
          { className: "gwt-actions" },
          h(
            "button",
            {
              type: "button",
              className: "gwt-button",
              disabled: busy,
              onClick: close,
            },
            t("dialog.cancel"),
          ),
          h(
            "button",
            {
              type: "button",
              className: creating
                ? "gwt-button gwt-primary"
                : "gwt-button gwt-danger",
              disabled:
                busy ||
                errorCode === "branch-still-checked-out" ||
                (creating &&
                  (branchQuery === "" ||
                    branchUnavailable ||
                    branches === null ||
                    branchesLoading ||
                    branchesError !== "")) ||
                (!creating &&
                  (changes === null || typeof changes.error === "string")),
              onClick: () => {
                void submit();
              },
            },
            busy
              ? t("dialog.busy")
              : t(
                  creating
                    ? usingBranch
                      ? "dialog.confirmCheckout"
                      : "dialog.confirmCreate"
                    : deleteBranch
                      ? changes?.dirty === true
                        ? "dialog.confirmDeleteDirtyBranch"
                        : "dialog.confirmDeleteBranch"
                      : changes?.dirty === true
                        ? "dialog.confirmDeleteDirty"
                        : "dialog.confirmDelete",
                ),
          ),
        ),
      );
    }

    const styles = `
.gwt-dialog { display: flex; flex-direction: column; width: min(520px, calc(100vw - 32px)); max-height: min(640px, calc(100dvh - 32px)); overflow: hidden; margin: auto; padding: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); }
.gwt-dialog::backdrop { background: var(--dsw-alias-bg-mask-1); }
.gwt-scroll { flex: 1 1 auto; min-height: 0; padding: 0 24px; overflow: auto; }
.gwt-title { flex: none; margin: 0; padding: 20px 24px 16px; font-size: 16px; font-weight: 510; line-height: 24px; }
.gwt-field { margin: 0 0 16px; }
.gwt-label { display: block; margin: 0 0 6px; font-size: 13px; font-weight: 500; line-height: 20px; }
.gwt-body, .gwt-hint, .gwt-path, .gwt-error { margin: 0 0 8px; font-size: 13px; line-height: 1.4; }
.gwt-field > .gwt-hint, .gwt-field > .gwt-error { margin: 6px 0 0; }
.gwt-hint, .gwt-path { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.gwt-error, .gwt-warn { color: var(--dsw-alias-state-error-primary); }
.gwt-error { max-height: 8em; overflow: auto; }
.gwt-dirty { min-height: 0; }
.gwt-files { list-style: none; max-height: 140px; margin: 0 0 8px; padding: 8px 10px; overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.gwt-files li { font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); }
.gwt-input { box-sizing: border-box; width: 100%; min-height: 36px; margin: 0; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; }
.gwt-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
.gwt-input:disabled { cursor: default; color: var(--dsw-alias-label-secondary); -webkit-text-fill-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.gwt-check { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; font-size: 13px; line-height: 1.4; cursor: pointer; }
.gwt-check input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-brand-primary); }
.gwt-actions { display: flex; flex: none; justify-content: flex-end; gap: 8px; margin: 0; padding: 16px 24px 20px; }
.gwt-button { min-height: 32px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; }
.gwt-button:disabled { cursor: default; opacity: 0.6; }
.gwt-primary { border-color: transparent; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.gwt-danger { border-color: transparent; background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); }
.gwt-branch:focus-visible, .gwt-text-button:focus-visible, .gwt-button:focus-visible, .gwt-input:focus-visible, .gwt-check input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.gwt-suggestions { margin: 6px 0 0; overflow: hidden; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-overlay); }
.gwt-suggestion-status { margin: 0; padding: 10px 12px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.4; }
.gwt-error.gwt-suggestion-status { color: var(--dsw-alias-state-error-primary); }
.gwt-suggestion-status + .gwt-branch-list { border-top: 1px solid var(--dsw-alias-border-l1); }
.gwt-branch-list { list-style: none; max-height: 220px; margin: 0; padding: 0; overflow: auto; }
.gwt-branch-list li { margin: 0; }
.gwt-branch { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 6px 10px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.gwt-branch-list li:last-child .gwt-branch { border-bottom: 0; }
.gwt-branch:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.gwt-branch:disabled { cursor: default; color: var(--dsw-alias-label-secondary); }
.gwt-branch[aria-selected="true"], .gwt-branch[aria-selected="true"]:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
.gwt-branch-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gwt-branch-time, .gwt-badge { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.gwt-badge { padding: 1px 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); }
.gwt-text-button { display: inline-block; margin: 0; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 13px; cursor: pointer; }
.gwt-inline { display: inline; margin-left: 8px; }
.gwt-text-button:disabled { cursor: default; opacity: 0.6; }
`;

    return {
      inject: ["contextMenus", "slots", "locale", "uiWorkspace", "workspaces"],
      apply(ctx) {
        ctx.effect(() => {
          const disposers = [
            ctx.locale.register("git-worktrees", "en", en),
            ctx.locale.register("git-worktrees", "zh", zh),
            ctx.locale.register("git-worktrees", "zh-CN", zh),
          ];
          return () => {
            for (const dispose of disposers) dispose();
          };
        });
        const translate = () => ctx.locale.bind("git-worktrees");

        ctx.slots.inject("shell.overlay", () =>
          ctx.slots.register(
            {
              name: "shell.overlay",
              id: "git-worktrees",
              order: 40,
            },
            () => h(Dialog, { ctx }),
          ),
        );

        ctx.effect(() =>
          ctx.contextMenus.register({
            id: "git-worktrees.workspace",
            target: "workspace",
            order: 300,
            resolve: async ({ path }, signal) => {
              const t = translate();
              let inspected;
              try {
                inspected = await post(ROUTE, { action: "inspect", path });
              } catch (caught) {
                if (signal.aborted) throw caught;
                ctx.contextMenus.notify(t("error.fallback"), false);
                return [];
              }
              signal.throwIfAborted();
              if (!inspected.ok) {
                ctx.contextMenus.notify(failureText(t, inspected), false);
                return [];
              }
              if (
                inspected.git !== true ||
                typeof inspected.projectName !== "string"
              )
                return [];
              const items = Array.isArray(inspected.items)
                ? inspected.items
                : [];
              const openItem = async (item) => {
                await openDirectory(ctx, item.path);
                ctx.contextMenus.notify(t("toast.opened"), true);
              };
              const askDelete = (item) => {
                dialog.set({ kind: "delete", token: Date.now(), path, item });
              };
              /** @type {object[]} */
              const actions = [
                {
                  id: "create",
                  label: t("menu.create"),
                  failureLabel: t("error.fallback"),
                  run: () => {
                    dialog.set({
                      kind: "create",
                      token: Date.now(),
                      path,
                      projectName: inspected.projectName,
                      headCommit:
                        typeof inspected.headCommit === "string"
                          ? inspected.headCommit
                          : "",
                    });
                  },
                },
              ];
              if (items.length > 0) {
                actions.push({
                  id: "list",
                  label: t("menu.list"),
                  children: [
                    ...items.map((item) => ({
                      id: `item-${item.name}`,
                      label: worktreeLabel(item),
                      failureLabel: t("error.fallback"),
                      run: () => openItem(item),
                    })),
                    {
                      id: "delete-list",
                      label: t("menu.delete"),
                      danger: true,
                      separatorBefore: true,
                      children: items.map((item) => ({
                        id: `delete-${item.name}`,
                        label: worktreeLabel(item),
                        danger: true,
                        failureLabel: t("error.dirty"),
                        run: () => {
                          askDelete(item);
                        },
                      })),
                    },
                  ],
                });
              }
              const current = items.find((item) => item.current === true);
              if (current !== undefined) {
                actions.push({
                  id: "delete-current",
                  label: t("menu.delete"),
                  danger: true,
                  separatorBefore: true,
                  failureLabel: t("error.dirty"),
                  run: () => {
                    askDelete(current);
                  },
                });
              }
              return actions;
            },
          }),
        );
      },
    };
  },
});
