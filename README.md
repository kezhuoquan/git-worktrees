# Git worktrees

DeepSeek Harness plugin that creates, opens, and deletes Git worktrees from a workspace menu, and exposes the same operations to the agent as `git_worktree`.

在 Git 工作区的右键或「...」菜单里创建、打开和删除工作树。Agent 使用同一个 `git_worktree` 工具。检出目录在 `~/.dsh/worktree/<提交哈希>/<目录名>`，不会改当前会话的工作目录，也不会列出或删除仓库内部的其他工作树。

## 它做什么

插件只管理自己创建的检出，也就是落在 Harness 家目录工作树池里、并且属于当前仓库的那些目录。`$DSH_HOME` 未设置时，家目录是 `~/.dsh`。

```text
~/.dsh/worktree/<HEAD 提交哈希>/<目录名>
```

目录名默认来自分支名。带斜杠的分支名会把斜杠换成连字符，所以检出始终只比提交目录深一层。可以另填工作区名称；留空就用这个默认名。

关闭或卸载插件不会删除已经创建的目录或分支。

## 菜单

在 Git 工作区上打开右键或「...」菜单：

- **创建工作树**：用新名称从当前 HEAD 建分支并检出。分支或目标目录已经存在时拒绝，不会覆盖。
- **已有分支**：展开后可搜索本地和远程分支。有创建记录的按创建时间从新到旧排列；没有创建记录的排在后面，时间标为提交时间，而不是创建时间。选中一个尚未检出的分支会检出它，而不是再新建同名分支。远程分支会创建或复用对应的本地跟踪分支；该本地分支已经检出，或和远程指向的提交不同时，会拒绝。
- **工作树**：列出这个仓库在工作树池里的检出。点一项，就把它作为工作区打开。
- **删除工作树**：删掉检出目录，并从 Git 注销。空的提交目录会一并清掉。默认保留分支，可以勾选同时删除。分支若仍在别的工作树里检出，目录会删掉，分支会留下。

当前工作区本身就是一个受管理的工作树时，菜单里还会出现针对它的删除项。删除后，相关会话留在未分组，不会被插件挪走。

目录里还有未提交的文件或代码时，删除会先列出这些路径并要求确认。确认后，目录和这些未提交内容一起删除，无法恢复。被 Git 忽略的文件不在列表里，但删除目录时也会一起消失。

## Agent 工具

工具名是 `git_worktree`。它不改变当前会话的工作目录。`path` 省略时使用该会话的工作目录，并且必须是绝对路径。

| `action` | 作用 |
|---|---|
| `list` | 列出当前仓库位于 `~/.dsh/worktree/<提交哈希>` 下的工作树 |
| `create` | 传 `name` 时从 HEAD 新建分支；传 `branch` 时检出已有的本地或远程分支。两者不要同时传 |
| `delete` | 按目录名删除检出。`deleteBranch: true` 时再删分支。目录不干净时必须先经用户确认，再传 `discardChanges: true` |

`directoryName` 可覆盖目录名。它必须是单个目录名，不能是路径。

## 安装

需要本机 `git` 在 `PATH` 里，以及带 Web 界面的 DeepSeek Harness。这个包是普通 JavaScript，没有 `prepare` 构建脚本，安装时不需要构建授权。

桌面端在**插件**页添加：

```text
github:kezhuoquan/git-worktrees
```

Web profile 可以用命令安装：

```sh
dsh plugin --profile web add github:kezhuoquan/git-worktrees
```

要固定某一次提交，在规格后加上 `#` 和完整提交哈希，避免以后的推送直接变成本机运行的代码。`desktop` 这个 profile 名称留给桌面端，不要用 npm 的 `dsh plugin --profile desktop` 去改它。

装好后重新打开工作区菜单。非 Git 目录上不会出现这些项。

## 开发

```sh
node test.mjs
```

测试用临时仓库覆盖创建、检出、删除、脏工作树和分支排序，不需要网络。

| 文件 | 作用 |
|---|---|
| `index.js` | Host 插件：认证路由和 `git_worktree` 工具 |
| `git.js` | 工作树的创建、列出和删除 |
| `client.js` | 工作区菜单和对话框 |
| `cordis.patch.yml` | 组合包挂载行 |
| `locale/` | 插件列表里的中英文说明 |

## 许可

[MIT](LICENSE)
