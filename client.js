window.__ModuleLoader__.load({
  id: '@local/git-worktrees',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const ROUTE = 'git-worktrees'

    const dialog = {
      current: null,
      listeners: new Set(),
      get() { return this.current },
      set(next) {
        this.current = next
        for (const listener of this.listeners) listener()
      },
      subscribe(listener) {
        this.listeners.add(listener)
        return () => { this.listeners.delete(listener) }
      },
    }

    const en = {
      'menu.create': 'Create worktree',
      'menu.list': 'Worktrees',
      'menu.open': 'Open',
      'menu.delete': 'Delete worktree',
      'dialog.createTitle': 'Create worktree',
      'dialog.deleteTitle': 'Delete worktree',
      'dialog.name': 'Branch name',
      'dialog.nameHint': 'This name is the new branch.',
      'dialog.branchLabel': 'Branch',
      'dialog.directory': 'Directory',
      'dialog.workspaceName': 'Workspace name',
      'dialog.workspaceNameHint': 'Optional. Leave empty to use the placeholder. Slashes in a branch name become hyphens.',
      'dialog.branches': 'Existing branches',
      'dialog.search': 'Search branches',
      'dialog.branchesSort': 'Newest first, by creation time. Branches without a creation record follow.',
      'dialog.commitTime': 'Commit',
      'dialog.branchesEmpty': 'No branches.',
      'dialog.branchesNoMatch': 'No branches match.',
      'dialog.branchesLoading': 'Loading branches…',
      'dialog.checkedOut': 'Checked out',
      'dialog.remote': 'remote',
      'dialog.useExisting': 'This checks out the existing branch and does not create a new one.',
      'dialog.useExistingLocal': 'This checks out the existing local branch {short} and does not create a new one.',
      'dialog.useRemote': 'This creates local branch {short} from {name} and checks it out.',
      'dialog.clearBranch': 'Clear',
      'dialog.retry': 'Retry',
      'dialog.cancel': 'Cancel',
      'dialog.confirmCreate': 'Create',
      'dialog.confirmCheckout': 'Check out branch',
      'dialog.confirmDelete': 'Delete directory',
      'dialog.confirmDeleteDirty': 'Delete directory and uncommitted files',
      'dialog.confirmDeleteBranch': 'Delete directory and branch',
      'dialog.confirmDeleteDirtyBranch': 'Delete directory, uncommitted files, and branch',
      'dialog.deleteBranch': 'Also delete branch',
      'dialog.deleteBody': 'Delete the worktree directory. Sessions stay under Ungrouped.',
      'dialog.deleteBodyKeepBranch': 'The branch is kept.',
      'dialog.deleteBodyDeleteBranch': 'The branch is deleted too.',
      'dialog.checking': 'Checking for uncommitted files…',
      'dialog.dirtyBody': 'This directory has uncommitted files and code. Deleting the directory also deletes those files. This cannot be undone.',
      'dialog.dirtyMore': 'and {count} more',
      'dialog.busy': 'Working…',
      'toast.created': 'Worktree created',
      'toast.deleted': 'Worktree directory deleted.',
      'toast.deletedDirty': 'Worktree directory and uncommitted files deleted.',
      'toast.deletedBranch': 'Worktree and branch deleted.',
      'toast.deletedDirtyBranch': 'Worktree, uncommitted files, and branch deleted.',
      'toast.opened': 'Worktree opened',
      'toast.openFailed': 'The worktree was created but could not be opened.',
      'error.invalid-name': 'Enter a single valid branch name.',
      'error.invalid-directory': 'Enter a single directory name, without a path.',
      'error.name-path': 'A new name cannot contain a path. Expand Existing branches to check out a branch that already exists.',
      'error.branch-exists': 'That branch already exists. Select it under Existing branches.',
      'error.branch-missing': 'That branch does not exist.',
      'error.branch-checked-out': 'That branch is already checked out.',
      'error.branch-still-checked-out': 'The directory was deleted, but the branch is still checked out in another worktree, so the branch was kept.',
      'error.branch-diverged': 'A local branch with that name already exists and points at a different commit.',
      'error.path-exists': 'That directory already exists.',
      'error.dirty': 'This worktree has uncommitted files. Deleting it would also delete those files. Confirm that before deleting.',
      'error.not-git': 'This workspace is not a Git repository.',
      'error.not-managed': 'This worktree is not under ~/.dsh/worktree.',
      'error.git-missing': 'Git is not available.',
      'error.fallback': 'The worktree operation failed.',
    }
    const zh = {
      'menu.create': '创建工作树',
      'menu.list': '工作树',
      'menu.open': '打开',
      'menu.delete': '删除工作树',
      'dialog.createTitle': '创建工作树',
      'dialog.name': '分支名',
      'dialog.nameHint': '这个名称会作为新分支名。',
      'dialog.branchLabel': '分支',
      'dialog.directory': '目录',
      'dialog.workspaceName': '工作区名称',
      'dialog.workspaceNameHint': '可选。留空则使用占位符中的名称。分支名里的斜杠会变成连字符。',
      'dialog.branches': '已有分支',
      'dialog.search': '搜索分支',
      'dialog.branchesSort': '按创建时间倒序，最新的在前。没有创建记录的排在后面。',
      'dialog.commitTime': '提交',
      'dialog.branchesEmpty': '没有分支。',
      'dialog.branchesNoMatch': '没有匹配的分支。',
      'dialog.branchesLoading': '正在读取分支…',
      'dialog.checkedOut': '已检出',
      'dialog.remote': '远程',
      'dialog.useExisting': '将检出这个已有分支，不会新建分支。',
      'dialog.useExistingLocal': '将检出已有的本地分支 {short}，不会新建分支。',
      'dialog.useRemote': '将从 {name} 创建本地分支 {short} 并检出。',
      'dialog.clearBranch': '清除',
      'dialog.retry': '重试',
      'dialog.cancel': '取消',
      'dialog.confirmCreate': '创建',
      'dialog.confirmCheckout': '检出该分支',
      'dialog.deleteTitle': '删除工作树',
      'dialog.confirmDelete': '删除目录',
      'dialog.confirmDeleteDirty': '删除目录和未提交文件',
      'dialog.confirmDeleteBranch': '删除目录和分支',
      'dialog.confirmDeleteDirtyBranch': '删除目录、未提交文件和分支',
      'dialog.deleteBranch': '同时删除分支',
      'dialog.deleteBody': '删除工作树目录。会话会留在未分组。',
      'dialog.deleteBodyKeepBranch': '保留分支。',
      'dialog.deleteBodyDeleteBranch': '同时删除分支。',
      'dialog.checking': '正在检查未提交的文件…',
      'dialog.dirtyBody': '这个目录还有未提交的文件和代码。删除目录会把这些未提交的内容一起删除，且无法恢复。',
      'dialog.dirtyMore': '还有 {count} 个',
      'dialog.busy': '正在处理…',
      'toast.created': '工作树已创建',
      'toast.deleted': '已删除工作树目录。',
      'toast.deletedDirty': '已删除工作树目录和未提交的文件。',
      'toast.deletedBranch': '已删除工作树和分支。',
      'toast.deletedDirtyBranch': '已删除工作树、未提交的文件和分支。',
      'toast.opened': '已打开工作树',
      'toast.openFailed': '工作树已创建，但无法打开。',
      'error.invalid-name': '请输入一个合法的分支名，不能包含路径。',
      'error.invalid-directory': '请输入一个目录名，不能包含路径。',
      'error.name-path': '新建名称不能包含路径。要检出已有分支，请展开「已有分支」并选择它。',
      'error.branch-exists': '这个分支已经存在。请在「已有分支」里选择它。',
      'error.branch-missing': '这个分支不存在。',
      'error.branch-checked-out': '这个分支已经检出，不能再创建工作树。',
      'error.branch-still-checked-out': '目录已删除，但这个分支还在其他工作树中检出，所以分支已保留。',
      'error.branch-diverged': '本地已有同名分支，但指向的提交不同。',
      'error.path-exists': '这个目录已经存在。',
      'error.dirty': '这个工作树还有未提交的文件。删除会把这些文件一起删掉。请确认后再删除。',
      'error.not-git': '当前工作区不是 Git 仓库。',
      'error.not-managed': '这个工作树不在 ~/.dsh/worktree 里。',
      'error.git-missing': '找不到 Git。',
      'error.fallback': '工作树操作失败。',
    }

    /**
     * @param {string} url
     * @param {Record<string, string>} body
     */
    async function post(url, body) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      })
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (payload && typeof payload === 'object') return payload
      return { ok: false, code: 'git-failed', message: `HTTP ${String(response.status)}` }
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
      if (typeof unix !== 'number' || !Number.isFinite(unix) || unix <= 0) return ''
      const date = new Date(unix * 1000)
      if (Number.isNaN(date.getTime())) return ''
      const tag = locale === 'zh' ? 'zh-CN' : locale
      const sameYear = date.getFullYear() === new Date().getFullYear()
      return date.toLocaleString(tag || undefined, sameYear
        ? { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { year: 'numeric', month: 'numeric', day: 'numeric' })
    }

    /**
     * @param {{ createdAt?: number, source?: string }} branch
     * @param {string} locale
     * @param {(key: string) => string} t
     */
    function formatBranchTime(branch, locale, t) {
      const created = formatCreated(branch.createdAt, locale)
      if (created === '') return ''
      return branch.source === 'commit' ? `${t('dialog.commitTime')} ${created}` : created
    }

    /**
     * @param {{ name?: string, branch?: string }} item
     */
    function worktreeLabel(item) {
      if (typeof item.branch === 'string' && item.branch !== '' && item.branch !== item.name) return `${item.name} (${item.branch})`
      return item.name
    }

    function failureText(t, result) {
      const code = result && typeof result.code === 'string' ? result.code : ''
      const known = t(`error.${code}`)
      if (known !== `error.${code}`) return known
      return result && typeof result.message === 'string' && result.message !== '' ? result.message : t('error.fallback')
    }

    /**
     * @param {import('@deepseek-ai/cordis').Context} ctx
     * @param {string} directory
     */
    async function openDirectory(ctx, directory) {
      const view = await ctx.workspaces.create({ path: directory })
      await ctx.uiWorkspace.openWorkspace(view.workspaceId)
    }

    function Dialog({ ctx }) {
      const request = React.useSyncExternalStore(listener => dialog.subscribe(listener), () => dialog.get())
      const localeId = React.useSyncExternalStore(
        listener => ctx.locale.subscribe(listener),
        () => ctx.locale.getSnapshot().active,
      )
      const t = React.useMemo(() => ctx.locale.bind('git-worktrees'), [ctx, localeId])
      const [name, setName] = React.useState('')
      const [workspaceName, setWorkspaceName] = React.useState('')
      const [error, setError] = React.useState('')
      const [errorCode, setErrorCode] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [branchesOpen, setBranchesOpen] = React.useState(false)
      const [branches, setBranches] = React.useState(null)
      const [branchesError, setBranchesError] = React.useState('')
      const [branchesLoading, setBranchesLoading] = React.useState(false)
      const [selectedBranch, setSelectedBranch] = React.useState('')
      const [searchQuery, setSearchQuery] = React.useState('')
      const [changes, setChanges] = React.useState(null)
      const [changesAttempt, setChangesAttempt] = React.useState(0)
      const [deleteBranch, setDeleteBranch] = React.useState(false)
      const inputRef = React.useRef(null)
      const workspaceInputRef = React.useRef(null)
      const searchInputRef = React.useRef(null)
      const loadId = React.useRef(0)
      const lastKind = request === null ? '' : request.kind

      React.useEffect(() => {
        setName('')
        setWorkspaceName('')
        setError('')
        setErrorCode('')
        setBusy(false)
        setBranchesOpen(false)
        setBranches(null)
        setBranchesError('')
        setBranchesLoading(false)
        setSelectedBranch('')
        setSearchQuery('')
        setChanges(null)
        setChangesAttempt(0)
        setDeleteBranch(false)
      }, [lastKind, request?.token])

      React.useEffect(() => {
        if (request === null) return undefined
        const onKey = event => {
          if (event.key === 'Escape' && !busy) {
            event.preventDefault()
            dialog.set(null)
          }
        }
        document.addEventListener('keydown', onKey)
        return () => { document.removeEventListener('keydown', onKey) }
      }, [request, busy])

      React.useEffect(() => {
        if (request === null || request.kind !== 'delete') return undefined
        const token = request.token
        const itemName = request.item.name
        const workspacePath = request.path
        let cancelled = false
        ;(async () => {
          try {
            const result = await post(ROUTE, { action: 'changes', path: workspacePath, name: itemName })
            if (cancelled || dialog.get()?.token !== token) return
            if (!result.ok) {
              setChanges({ error: failureText(t, result) })
              return
            }
            setChanges({
              dirty: result.dirty === true,
              files: Array.isArray(result.files) ? result.files : [],
              count: typeof result.count === 'number' ? result.count : 0,
            })
          } catch (caught) {
            if (cancelled || dialog.get()?.token !== token) return
            setChanges({ error: caught instanceof Error ? caught.message : t('error.fallback') })
          }
        })()
        return () => { cancelled = true }
      }, [request, localeId, t, changesAttempt])

      const nodeRef = React.useRef(null)
      React.useEffect(() => {
        const node = nodeRef.current
        if (node === null || request === null) return undefined
        if (!node.open) node.showModal()
        const frame = requestAnimationFrame(() => { inputRef.current?.focus() })
        return () => { cancelAnimationFrame(frame) }
      }, [request])

      if (request === null) return null

      const close = () => { if (!busy) dialog.set(null) }
      const creating = request.kind === 'create'
      const usingBranch = creating && selectedBranch !== ''
      const selected = usingBranch && Array.isArray(branches) ? branches.find(item => item.name === selectedBranch) : undefined
      const workspaceNameTrimmed = workspaceName.trim()
      const defaultName = usingBranch
        ? (selected && typeof selected.directoryName === 'string' && selected.directoryName !== '' ? selected.directoryName : '…')
        : (name.trim() || '…')
      const previewName = workspaceNameTrimmed !== '' ? workspaceNameTrimmed : defaultName
      const previewHash = usingBranch
        ? (selected && typeof selected.commit === 'string' && selected.commit !== '' ? selected.commit : '<commit-hash>')
        : (typeof request.headCommit === 'string' && request.headCommit !== '' ? request.headCommit : '<commit-hash>')
      const preview = creating ? `~/.dsh/worktree/${previewHash}/${previewName}` : request.item.path
      const query = searchQuery.trim().toLowerCase()
      const filteredBranches = Array.isArray(branches)
        ? branches.filter(branch => {
          const haystack = `${branch.name}\n${typeof branch.short === 'string' ? branch.short : ''}`.toLowerCase()
          return query === '' || haystack.includes(query)
        })
        : branches
      const deleteReady = !creating && changes !== null && typeof changes.error !== 'string'
      const branchFate = deleteBranch ? t('dialog.deleteBodyDeleteBranch') : t('dialog.deleteBodyKeepBranch')
      const remoteLocal = usingBranch && selected?.kind === 'remote' && Array.isArray(branches)
        ? branches.find(item => item.kind !== 'remote' && item.name === selected.short)
        : undefined
      const checkoutHint = !usingBranch
        ? ''
        : selected?.kind === 'remote' && remoteLocal === undefined
          ? t('dialog.useRemote').replace('{short}', selected.short || '').replace('{name}', selected.name)
          : selected?.kind === 'remote'
            ? t('dialog.useExistingLocal').replace('{short}', selected.short || selected.name)
            : t('dialog.useExisting')
      const reportError = (result, directoryFailure = false) => {
        const code = result && typeof result.code === 'string' ? result.code : ''
        setErrorCode(code)
        if (directoryFailure && code === 'invalid-name') {
          setError(t('error.invalid-directory'))
          return
        }
        setError(failureText(t, result))
      }
      const loadBranches = async () => {
        const token = request.token
        const id = loadId.current + 1
        loadId.current = id
        setBranchesLoading(true)
        setBranchesError('')
        try {
          const result = await post(ROUTE, { action: 'branches', path: request.path })
          if (dialog.get()?.token !== token || id !== loadId.current) return
          if (!result.ok) {
            setBranchesError(failureText(t, result))
            return
          }
          const next = Array.isArray(result.branches) ? result.branches : []
          setBranches(next)
          setSelectedBranch(current => next.some(item => item.name === current && item.checkedOut !== true) ? current : '')
        } catch (caught) {
          if (dialog.get()?.token !== token || id !== loadId.current) return
          setBranchesError(caught instanceof Error ? caught.message : t('error.fallback'))
        } finally {
          if (dialog.get()?.token === token && id === loadId.current) setBranchesLoading(false)
        }
      }
      const toggleBranches = () => {
        if (busy) return
        const next = !branchesOpen
        setBranchesOpen(next)
        if (next) void loadBranches()
      }
      const chooseBranch = branch => {
        if (busy || branch.checkedOut === true || typeof branch.name !== 'string') return
        setSelectedBranch(current => current === branch.name ? '' : branch.name)
        setError('')
      }
      const submit = async () => {
        if (busy) return
        setBusy(true)
        setError('')
        setErrorCode('')
        try {
          if (creating) {
            const trimmed = name.trim()
            if (selectedBranch === '' && trimmed === '') {
              setError(t('error.invalid-name'))
              setBusy(false)
              return
            }
            if (selectedBranch === '' && (trimmed.includes('/') || trimmed.includes('\\'))) {
              setError(t('error.name-path'))
              setBusy(false)
              return
            }
            if (workspaceNameTrimmed !== '' && (workspaceNameTrimmed.length > 100 || workspaceNameTrimmed.includes('/') || workspaceNameTrimmed.includes('\\') || workspaceNameTrimmed === '.' || workspaceNameTrimmed === '..')) {
              setError(t('error.invalid-directory'))
              setErrorCode('invalid-directory')
              setBusy(false)
              return
            }
            const directoryName = workspaceNameTrimmed !== '' ? workspaceNameTrimmed : undefined
            const created = selectedBranch !== ''
              ? await post(ROUTE, { action: 'create', path: request.path, branch: selectedBranch, ...(directoryName === undefined ? {} : { directoryName }) })
              : await post(ROUTE, { action: 'create', path: request.path, name: trimmed, ...(directoryName === undefined ? {} : { directoryName }) })
            if (!created.ok) {
              reportError(created, directoryName !== undefined)
              setBusy(false)
              return
            }
            if (typeof created.path !== 'string' || created.path === '') {
              setError(t('error.fallback'))
              setBusy(false)
              return
            }
            const createdPath = created.path
            dialog.set(null)
            ctx.contextMenus.notify(t('toast.created'), true)
            try {
              await openDirectory(ctx, createdPath)
            } catch (caught) {
              const detail = caught instanceof Error && caught.message !== '' ? caught.message : t('toast.openFailed')
              ctx.contextMenus.notify(`${t('toast.openFailed')} ${createdPath} ${detail}`, false)
            }
            return
          }
          if (changes === null || typeof changes.error === 'string') {
            setBusy(false)
            return
          }
          const removed = await post(ROUTE, {
            action: 'remove',
            path: request.path,
            name: request.item.name,
            ...(changes?.dirty === true ? { discardChanges: true } : {}),
            ...(deleteBranch ? { deleteBranch: true } : {}),
          })
          if (!removed.ok && removed.code === 'dirty') {
            setChanges({
              dirty: true,
              files: Array.isArray(removed.files) ? removed.files : [],
              count: typeof removed.count === 'number' ? removed.count : 0,
            })
            setBusy(false)
            return
          }
          if (!removed.ok) {
            reportError(removed)
            setBusy(false)
            return
          }
          dialog.set(null)
          let toastKey
          if (deleteBranch) {
            toastKey = removed.discarded === true ? 'toast.deletedDirtyBranch' : 'toast.deletedBranch'
          } else {
            toastKey = removed.discarded === true ? 'toast.deletedDirty' : 'toast.deleted'
          }
          ctx.contextMenus.notify(t(toastKey), true)
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : t('error.fallback'))
          setBusy(false)
        }
      }

      return h('dialog', {
        ref: nodeRef,
        className: 'gwt-dialog',
        'aria-labelledby': 'gwt-title',
        onCancel: event => {
          event.preventDefault()
          close()
        },
        onClick: event => {
          if (event.target === event.currentTarget) close()
        },
      },
        h('style', null, styles),
        h('h2', { id: 'gwt-title', className: 'gwt-title' }, t(creating ? 'dialog.createTitle' : 'dialog.deleteTitle')),
        h('div', { className: 'gwt-scroll' },
        creating
          ? h('label', { className: 'gwt-label', htmlFor: 'gwt-name' }, t('dialog.name'))
          : changes === null
            ? h('p', { className: 'gwt-hint' }, t('dialog.checking'))
            : typeof changes.error === 'string'
              ? h('p', { className: 'gwt-error', role: 'alert' },
                changes.error,
                ' ',
                h('button', {
                  type: 'button',
                  className: 'gwt-text-button gwt-inline',
                  disabled: busy,
                  onClick: () => {
                    setChanges(null)
                    setChangesAttempt(attempt => attempt + 1)
                  },
                }, t('dialog.retry')),
              )
            : changes.dirty === true
              ? h('div', { className: 'gwt-dirty' },
                h('p', { className: 'gwt-warn', role: 'alert' }, t('dialog.dirtyBody')),
                h('p', { className: 'gwt-hint' }, `${t('dialog.branchLabel')}: ${request.item.branch}`),
                changes.files.length === 0 ? null : h('ul', { className: 'gwt-files' }, changes.files.map((file, index) => h('li', { key: `${file}:${index}` }, file))),
                changes.count > changes.files.length
                  ? h('p', { className: 'gwt-hint' }, t('dialog.dirtyMore').replace('{count}', String(changes.count - changes.files.length)))
                  : null,
              )
              : h('div', null,
                h('p', { className: 'gwt-body' }, t('dialog.deleteBody')),
                h('p', { className: 'gwt-hint' }, `${t('dialog.branchLabel')}: ${request.item.branch}`),
              ),
        creating
          ? h('input', {
            id: 'gwt-name',
            ref: inputRef,
            className: 'gwt-input',
            value: usingBranch ? selectedBranch : name,
            disabled: busy || usingBranch,
            autoComplete: 'off',
            spellCheck: false,
            onChange: event => {
              setName(event.target.value)
              setSelectedBranch('')
            },
            onKeyDown: event => { if (event.key === 'Enter') void submit() },
          })
          : null,
        creating && !usingBranch ? h('p', { className: 'gwt-hint' }, t('dialog.nameHint')) : null,
        creating
          ? h('label', { className: 'gwt-label', htmlFor: 'gwt-workspace' }, t('dialog.workspaceName'))
          : null,
        creating
          ? h('input', {
            id: 'gwt-workspace',
            ref: workspaceInputRef,
            className: 'gwt-input',
            value: workspaceName,
            disabled: busy,
            placeholder: defaultName === '…' ? '' : defaultName,
            autoComplete: 'off',
            spellCheck: false,
            onChange: event => setWorkspaceName(event.target.value),
            onKeyDown: event => { if (event.key === 'Enter') void submit() },
          })
          : null,
        creating ? h('p', { className: 'gwt-hint' }, t('dialog.workspaceNameHint')) : null,
        creating
          ? h('button', {
            type: 'button',
            className: 'gwt-disclosure',
            'aria-expanded': branchesOpen,
            'aria-controls': 'gwt-branches',
            disabled: busy,
            onClick: toggleBranches,
          },
            h('span', { className: 'gwt-chevron', 'data-open': branchesOpen ? 'true' : 'false', 'aria-hidden': 'true' }),
            h('span', null, t('dialog.branches')),
            branches === null ? null : h('span', { className: 'gwt-count' }, String((branchesOpen && query !== '' ? filteredBranches : branches).length)),
          )
          : null,
        creating && branchesOpen
          ? h('div', { id: 'gwt-branches', className: 'gwt-branches' },
            h('input', {
              ref: searchInputRef,
              className: 'gwt-input gwt-search',
              value: searchQuery,
              disabled: busy,
              placeholder: t('dialog.search'),
              autoComplete: 'off',
              spellCheck: false,
              'aria-label': t('dialog.search'),
              onChange: event => setSearchQuery(event.target.value),
            }),
            branches === null ? null : h('p', { id: 'gwt-branches-sort', className: 'gwt-hint' }, t('dialog.branchesSort')),
            branchesLoading ? h('p', { className: 'gwt-hint' }, t('dialog.branchesLoading')) : null,
            branchesError === '' ? null : h('p', { className: 'gwt-error', role: 'alert' },
              branchesError,
              ' ',
              h('button', {
                type: 'button',
                className: 'gwt-text-button gwt-inline',
                disabled: busy,
                onClick: () => { void loadBranches() },
              }, t('dialog.retry')),
            ),
            branches !== null && !branchesLoading && branches.length === 0 && branchesError === ''
              ? h('p', { className: 'gwt-hint' }, t('dialog.branchesEmpty'))
              : null,
            filteredBranches !== null && !branchesLoading && branches !== null && branches.length > 0 && filteredBranches.length === 0
              ? h('p', { className: 'gwt-hint' }, t('dialog.branchesNoMatch'))
              : null,
            filteredBranches !== null && filteredBranches.length > 0
              ? h('ul', { className: 'gwt-branch-list', 'aria-describedby': 'gwt-branches-sort' }, filteredBranches.map(branch => {
                const created = formatBranchTime(branch, localeId, t)
                return h('li', { key: `${branch.kind ?? 'local'}:${branch.name}` },
                  h('button', {
                    type: 'button',
                    className: 'gwt-branch',
                    disabled: busy || branch.checkedOut === true,
                    'aria-pressed': selectedBranch === branch.name,
                    title: branch.name,
                    onClick: () => { chooseBranch(branch) },
                  },
                    h('span', { className: 'gwt-branch-name' }, branch.name),
                    created === '' ? null : h('span', { className: 'gwt-branch-time' }, created),
                    branch.kind === 'remote' ? h('span', { className: 'gwt-badge' }, t('dialog.remote')) : null,
                    branch.checkedOut === true ? h('span', { className: 'gwt-badge' }, t('dialog.checkedOut')) : null,
                  ),
                )
              }))
              : null,
          )
          : null,
        creating && usingBranch ? h('p', { className: 'gwt-hint' }, checkoutHint) : null,
        creating ? null : h('p', { className: 'gwt-hint' }, preview),
        deleteReady ? h('label', { className: 'gwt-check' },
          h('input', {
            type: 'checkbox',
            checked: deleteBranch,
            disabled: busy,
            onChange: event => setDeleteBranch(event.target.checked),
          }),
          h('span', null, t('dialog.deleteBranch')),
        ) : null,
        deleteReady ? h('p', { className: 'gwt-hint' }, branchFate) : null,
        usingBranch
          ? h('button', {
            type: 'button',
            className: 'gwt-text-button',
            disabled: busy,
            onClick: () => {
              setSelectedBranch('')
              inputRef.current?.focus()
            },
          }, t('dialog.clearBranch'))
          : null,
        creating ? h('p', { className: 'gwt-label' }, t('dialog.directory')) : null,
        creating ? h('p', { className: 'gwt-path' }, preview) : null,
        error === '' ? null : h('p', { className: 'gwt-error', role: 'alert' }, error),
        ),
        h('div', { className: 'gwt-actions' },
          h('button', { type: 'button', className: 'gwt-button', disabled: busy, onClick: close }, t('dialog.cancel')),
          h('button', {
            type: 'button',
            className: creating ? 'gwt-button gwt-primary' : 'gwt-button gwt-danger',
            disabled: busy || errorCode === 'branch-still-checked-out' || (!creating && (changes === null || typeof changes.error === 'string')),
            onClick: () => { void submit() },
          }, busy ? t('dialog.busy') : t(creating ? (usingBranch ? 'dialog.confirmCheckout' : 'dialog.confirmCreate') : (deleteBranch ? (changes?.dirty === true ? 'dialog.confirmDeleteDirtyBranch' : 'dialog.confirmDeleteBranch') : (changes?.dirty === true ? 'dialog.confirmDeleteDirty' : 'dialog.confirmDelete')))),
        ),
      )
    }

    const styles = `
.gwt-dialog { display: flex; flex-direction: column; width: min(480px, calc(100vw - 32px)); max-height: min(640px, calc(100vh - 32px)); overflow: hidden; margin: auto; padding: 20px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); }
.gwt-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; }
.gwt-dialog::backdrop { background: color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent); }
.gwt-title, .gwt-label, .gwt-input, .gwt-disclosure, .gwt-hint, .gwt-path, .gwt-error, .gwt-text-button, .gwt-actions, .gwt-check { flex: none; }
.gwt-title { margin: 0 0 12px; font-size: 16px; font-weight: 600; line-height: 1.3; }
.gwt-label, .gwt-body, .gwt-hint, .gwt-path, .gwt-error { margin: 0 0 8px; font-size: 13px; line-height: 1.4; }
.gwt-hint, .gwt-path { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.gwt-error, .gwt-warn { color: var(--dsw-alias-state-error-primary); }
.gwt-error { max-height: 8em; overflow: auto; }
.gwt-dirty { min-height: 0; }
.gwt-files { list-style: none; flex: none; max-height: 140px; margin: 0 0 8px; padding: 8px 10px; overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.gwt-files li { font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); }
.gwt-input { width: 100%; box-sizing: border-box; margin: 0 0 8px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 16px; }
.gwt-input:disabled { opacity: 1; cursor: default; color: var(--dsw-alias-label-secondary); -webkit-text-fill-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.gwt-search { margin-top: 0; }
.gwt-check { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; font-size: 13px; line-height: 1.4; cursor: pointer; }
.gwt-check input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-brand-primary); }
.gwt-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.gwt-button { min-height: 32px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; }
.gwt-button:disabled { cursor: default; opacity: 0.6; }
.gwt-primary { border-color: transparent; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.gwt-danger { border-color: transparent; background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-base); }
.gwt-disclosure { display: flex; align-items: center; gap: 8px; width: 100%; margin: 0 0 8px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.gwt-disclosure:disabled { cursor: default; opacity: 0.6; }
.gwt-disclosure:focus-visible, .gwt-branch:focus-visible, .gwt-text-button:focus-visible, .gwt-button:focus-visible, .gwt-input:focus-visible, .gwt-check input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.gwt-chevron { width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 5px solid currentColor; }
.gwt-chevron[data-open="false"] { transform: rotate(-90deg); }
.gwt-count { margin-left: auto; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.gwt-branches { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; margin: 0 0 8px; overflow: hidden; }
.gwt-branch-list { list-style: none; flex: 1 1 auto; min-height: 0; max-height: 220px; margin: 0; padding: 0; overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; }
.gwt-branch-list li { margin: 0; }
.gwt-branch { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 6px 10px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.gwt-branch-list li:last-child .gwt-branch { border-bottom: 0; }
.gwt-branch:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.gwt-branch:disabled { cursor: default; color: var(--dsw-alias-label-secondary); }
.gwt-branch[aria-pressed="true"], .gwt-branch[aria-pressed="true"]:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
.gwt-branch-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gwt-branch-time, .gwt-badge { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.gwt-badge { padding: 1px 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); }
.gwt-text-button { display: inline-block; margin: 0 0 8px; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 13px; cursor: pointer; }
.gwt-inline { display: inline; margin: 0 0 0 8px; }
.gwt-text-button:disabled { cursor: default; opacity: 0.6; }
`

    return {
      inject: ['contextMenus', 'slots', 'locale', 'uiWorkspace', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => {
          const disposers = [
            ctx.locale.register('git-worktrees', 'en', en),
            ctx.locale.register('git-worktrees', 'zh', zh),
            ctx.locale.register('git-worktrees', 'zh-CN', zh),
          ]
          return () => { for (const dispose of disposers) dispose() }
        })
        const translate = () => ctx.locale.bind('git-worktrees')

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'git-worktrees',
          order: 40,
        }, () => h(Dialog, { ctx })))

        ctx.effect(() => ctx.contextMenus.register({
          id: 'git-worktrees.workspace',
          target: 'workspace',
          order: 300,
          resolve: async ({ path }, signal) => {
            const t = translate()
            let inspected
            try {
              inspected = await post(ROUTE, { action: 'inspect', path })
            } catch (caught) {
              if (signal.aborted) throw caught
              ctx.contextMenus.notify(t('error.fallback'), false)
              return []
            }
            signal.throwIfAborted()
            if (!inspected.ok) {
              ctx.contextMenus.notify(failureText(t, inspected), false)
              return []
            }
            if (inspected.git !== true || typeof inspected.projectName !== 'string') return []
            const items = Array.isArray(inspected.items) ? inspected.items : []
            const openItem = async item => {
              await openDirectory(ctx, item.path)
              ctx.contextMenus.notify(t('toast.opened'), true)
            }
            const askDelete = item => {
              dialog.set({ kind: 'delete', token: Date.now(), path, item })
            }
            /** @type {object[]} */
            const actions = [{
              id: 'create',
              label: t('menu.create'),
              failureLabel: t('error.fallback'),
              run: () => {
                dialog.set({
                  kind: 'create',
                  token: Date.now(),
                  path,
                  projectName: inspected.projectName,
                  headCommit: typeof inspected.headCommit === 'string' ? inspected.headCommit : '',
                })
              },
            }]
            if (items.length > 0) {
              actions.push({
                id: 'list',
                label: t('menu.list'),
                children: [
                ...items.map(item => ({
                  id: `item-${item.name}`,
                  label: worktreeLabel(item),
                  failureLabel: t('error.fallback'),
                  run: () => openItem(item),
                })),
                {
                  id: 'delete-list',
                  label: t('menu.delete'),
                  danger: true,
                  separatorBefore: true,
                  children: items.map(item => ({
                    id: `delete-${item.name}`,
                    label: worktreeLabel(item),
                    danger: true,
                    failureLabel: t('error.dirty'),
                    run: () => { askDelete(item) },
                  })),
                },
              ],
              })
            }
            const current = items.find(item => item.current === true)
            if (current !== undefined) {
              actions.push({
                id: 'delete-current',
                label: t('menu.delete'),
                danger: true,
                separatorBefore: true,
                failureLabel: t('error.dirty'),
                run: () => { askDelete(current) },
              })
            }
            return actions
          },
        }))
      },
    }
  },
})
