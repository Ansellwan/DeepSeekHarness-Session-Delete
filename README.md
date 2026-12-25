# DeepSeekHarness Session Delete / DSH 删除会话

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[更新日志 / Changelog](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题 / Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues)

**English** | [简体中文](#简体中文)

---

## English

DeepSeek Harness has archive, rename and fork — but no way to **delete** a conversation. This plugin adds the missing red **Delete session** row to every session's `⋯` menu, with a confirmation dialog in front of it. It deletes for real: no hidden leftovers that quietly come back.

![Delete session in the session menu](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png) ![Confirmation dialog](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-confirm.png) ![Greyed out while the session is busy](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-busy.png)

### Install

**Primary tested target: the DeepSeek Harness desktop app.** The browser-form web profile (`dsh web`) is expected to work — the plugin uses only web-surface APIs and has no desktop-only calls — but it has **not been separately tested**; web users try it at their own risk and are welcome to report back.

```bash
# From npm (recommended) — desktop app, the tested target
dsh plugin --profile desktop add dsh-session-clean

# Browser-form profile (dsh web) — expected to work, NOT separately tested
dsh plugin --profile web     add dsh-session-clean

# From GitHub (desktop)
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

Restart DSH afterwards (the software build has no hot reload; for a `dsh web` server, restart the process).

**Upgrade** (add does not upgrade by itself):

```bash
dsh plugin --profile desktop add dsh-session-clean@<version>
```

**Uninstall**:

```bash
dsh plugin --profile desktop remove dsh-session-clean
```

### What you get

- A red **Delete session** item in every session's `⋯` menu, after pin / rename / fork / archive.
- It greys out by itself while that session is busy (replying, or waiting for your approval or answer).
- Archived sessions can be deleted too — clearing the archive out is the main reason people install this.
- One confirmation dialog, then it is done.
- One **Organize** action at the sidebar foot: enter batch selection, tick sessions or pick a whole group (archived included), confirm once and delete them together; when the selection is exactly one group, remove the group as well

### Batch delete and group tidy-up

Click **Organize** at the sidebar foot to enter batch selection mode. Every deletable session gets a rounded checkbox before its title, and selected rows receive a quiet danger tint. Running, waiting-for-input and archived rows keep their native status dots and never show a checkbox. The expanded sidebar footer becomes the selection panel in place, so it never covers the message composer.

![The Organize entry at the sidebar foot](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-entry.png)

1. **Open the panel.** With nothing ticked it only says 'Tick the box before a session'; the delete button stays disabled.

   ![The panel with nothing selected](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-empty.png)

2. **Tick the sessions to delete.** Ticked the wrong row? Untick it. **Deselect** clears every tick. The panel shows **N selected** live and the button becomes **Delete N**.

   ![Three sessions ticked](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-batch.png)

3. **Confirm once.** The confirmation lists the selected titles and their workspaces, and calls out the open session explicitly. `Esc` or **Cancel** closes it.

   ![The delete confirmation](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm.png)

4. **Done.** The whole-batch pre-flight runs first — any running member cancels everything — then the delete endpoint serially with a progress bar; successful rows leave the selection immediately, failures list their exact reasons and stay selected. A toast reports 'Deleted N sessions' and the panel closes.

   ![The completion toast](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-done.png)

**Pick by group ▾** is a small menu:

- Its first item, **Select shown N**, picks the deletable sessions currently rendered in the list: it spans every group, and skips rows collapsed under 'show N more' as well as running sessions. Once everything shown is ticked it flips to **Deselect shown**.
- Below that, every workspace gets a row: the number is its deletable count (collapsed rows included, running ones excluded); 'M hidden' marks archived sessions — **Delete N leaves them alone; only Clean and remove group deletes them**; 'N running' means the group has busy sessions and cannot be picked whole.
- Clicking a group selects the whole group; clicking again drops it.

![The Pick by group menu: select shown, each workspace's deletable count, the archived hint](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-menu.png)

In the narrow rail the panel collapses to a count badge that exits batch mode on click.

#### Clean and remove group

When the selection is exactly one group's deletable sessions and nothing in it is running, the panel gains **Clean and remove group** — tick one session from another group, or untick one, and it disappears.

![With a whole group selected, Clean and remove group appears](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-group.png)

One confirmation and the sessions and the group go together. Four things worth knowing:

- **A busy group cannot be removed.** If any session is replying or waiting for your approval, the button does not appear, and the pre-flight cancels the batch anyway.
- **Archived sessions and new sessions go too.** This is the one action that touches archived sessions: once the group is unregistered, anything left inside would spill into Ungrouped, so the confirmation lists every count and names the archived ones. A plain **Delete N** never touches them.
- **The group goes only when everything went.** One failed session keeps the group as it was; the result dialog explains why and nothing spills into Ungrouped.
- **You get feedback all the way.** Progress while it runs, a result when it ends, and if the session you were viewing was deleted, the view moves on to the next group that still exists.

![The Clean and remove group confirmation: the count and that the group goes too; a group holding archived sessions adds one more line](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-remove-confirm.png)
### Two ways to remove a workspace — deliberately different

The shipped **Delete workspace** action and this plugin's **Clean and remove group** do different things, and this plugin never second-guesses the official one:

| What you do | Sessions | The group |
|---|---|---|
| Shipped **Delete workspace** | kept — they move to Ungrouped | unregistered |
| Organize → pick a group → **Delete N** | deleted — ticked only, archived untouched | kept, as an empty group you can start sessions in |
| Organize → pick a group → **Clean and remove group** | deleted, archived included | unregistered |

**Which one to pick:** to remove the workspace along with its sessions, choose **Clean and remove group** and confirm once (the confirmation still names the exact session count); to only clear the conversations and keep the group for future work, choose **Delete N**.
### What deleting actually does

1. **The data is gone for good.** Unlike archive, there is no undo and no recycle bin.
2. **Sessions that are open right now can be deleted too.** The row disappears from the sidebar immediately — no restart, and refreshing the page does not bring it back. If it was the conversation you were looking at, the view moves on to a fresh session in the same workspace, so you are not left staring at a deleted transcript.
3. **If a full delete is not possible**, the plugin only hides the session for now and tells you so. It never pretends to have deleted something it could not.

### What is deleted, and what is left alone

| | |
|---|---|
| ✅ Deleted | The conversation itself, its row and exclusive Segments/events in the DSH 0.3+ SQLite Segment store (Segments shared with a fork are kept), its routing marker, cached title / outline / token stats, oversized tool output spilled to disk, and its entries in the sidebar bookkeeping (grouping, pin, archive) |
| ❌ Left alone | Attachments under `~/.dsh/attachments/` — they are stored by content hash and can be shared by several conversations, so deleting one session's copy could damage another conversation |
| ❌ Left alone | This plugin's own log (`~/.dsh/logs/session-delete.log`) — it records what was deleted |
| ❌ Left alone | Copies that other plugins make into their own databases |

Until the DSH process exits, an empty session object stays in memory — DSH offers no official way to clear it. It no longer shows up in any list, and it is gone after a restart.

### FAQ

- **Can I get a deleted session back?** No. There is no undo.
- **Can I delete a session that is replying right now?** No — the action is blocked until it stops, and it tells you why.
- **It said "hidden for now" — what does that mean?** That DSH build does not allow a full removal, so the plugin hid the session instead of lying to you. The row disappears for good after you restart DSH.
- **What if I delete the session I am looking at?** It works; the window is simply empty until you open another session.
- **Can it damage another conversation?** No. Only files belonging to that one session are touched.
- **Do I have to restart after deleting?** No.
- **Does it talk to the internet?** No network calls, no telemetry.

### Permissions & privacy

- Opens one **local-only** HTTP route inside your own DSH process, behind DSH's own connection trust check — outside connections cannot reach it.
- Deletes only that one session's own data: `~/.dsh/sessions/…`, its rows in `~/.dsh/sessions/.segments/sessions.sqlite`, `~/.dsh/storages/session_projcache/…`, and its spilled-output folder inside the temp directory.
- No network calls, no telemetry, no external services.

### Compatibility

| | |
|---|---|
| DeepSeek Harness | desktop `0.2.0-rc.2` tested at launch; `0.2.2-rc.5` — the author's daily driver; `0.3.0-rc.4` — SQLite Segment cleanup + batch delete, tested on a web profile |
| Profile | **desktop: tested and supported.** Web-surface profiles (browser-form `dsh web`): multi-select batch delete and 0.3 SQLite cleanup verified on `0.3.0-rc.4`; other web builds remain expected-to-work but not individually tested — try at your own risk and report back |
| Node | ≥ 18 (ships with the DSH runtime) |
| Capability class | 界面与体验 (UI & experience) |

### Storage backend compatibility

DSH keeps sessions as JSONL by default; a profile that explicitly enables `@deepseek-ai/dsh-session-persistence-sqlite` stores them in a SQLite Segment store instead. Both are supported and told apart automatically at delete time — nothing to configure:

- **SQLite not enabled (default):** only the session directory, its cache record and its spilled files are deleted; no Segment store file is touched.
- **SQLite enabled:** the session's rows, exclusive Segments and routing marker are removed on top (Segments shared with a fork are kept).
- **Unknown store schema** (e.g. DSH changed the layout after an upgrade): the store is not touched at all and you are told; delete again once the plugin supports that schema.
- **The store step fails** (file in use, database locked): the routing marker is put back unchanged, the session stays in the list, and deleting it again later works.
- **A data file cannot be deleted:** it is reported on its own and does not count as success — in batch delete too.

Two limits:

- Several DSH processes writing the same storage directory at once (e.g. the desktop app and `dsh web` together) are not supported.
- Profiles that share one sessions directory must use the same storage backend and the same plugin version.

### Technical notes (safe to skip)

- **Client half (`client.js`)**
  - Registers one `order: 500` row in the official `sidebar.workspaces.session.menu.item` slot list — the same list the built-in rows use (`pin=100 / rename=200 / fork=300 / archive=400`), an officially supported extension point.
  - Busy state comes from the host-injected `useSessionStatus` snapshot.
  - The confirmation dialog lives in the frame-wide `shell.overlay` slot, so closing the menu cannot kill it.
  - Registers a leading checkbox in `sidebar.session.row.leading` (only idle, non-archived, non-blank rows render it); the footer action publishes every session's selectability (tickable / taken only by Clean and remove group / busy) plus the live group list into one module-level selection store read by `useSyncExternalStore`, and the row checkboxes, the selection panel and the group menu all read that store.
- **Host half (`index.js`)**
  - Registers a private `/_dsh-session-clean` route that re-probes the session before deleting.
  - Deletion runs in a fixed order:
    1. Unload the session from the Host's live store.
    2. Remove it from the workspace registry (global archive / pinned sets + each workspace's session list).
    3. Erase the durable files (log directory, `session_projcache` record, spill directory).
    4. On DSH 0.3+, clean the SQLite Segment store (`segment-store.js`): preflight the store (`user_version` / `application_id`) and touch nothing when it is not a schema this plugin knows; rename the matching SHA-256 routing marker to a tombstone, then inside one transaction delete the session row and its exclusive Segments / `events` / derived tables / `segment_paths` / cold archive and restore the temporarily dropped delete guards; after the commit the tombstone goes, and a failed transaction renames the marker back. A profile that never enabled SQLite skips this step entirely. Segments still referenced by another session after a fork are kept. Cleanup failures are returned in the response instead of being reported as a clean delete.
  - Registry writes go through the same open storage-domain handle the registry itself holds — writes persist and emit the change event the sidebar refreshes from.
- **Batch delete call chain**: `sidebar.session.row.leading` only mounts for idle, non-archived, non-blank rows; running rows keep the native status dot and are never selectable. A group pick selects only the tickable members — archived and blank sessions stay out, so **Delete N** deletes exactly N; the selection counts as one whole group only when it covers every tickable member and nothing in the group is running, which is when **Clean and remove group** appears. That action alone takes the archived and blank members as extras (named in its confirmation). Execution reuses the existing `/_dsh-session-clean/delete` route serially behind the `/precheck` whole-batch gate, so every session keeps its own transaction and failure boundary; the group is unregistered through the shipped `workspaces.delete` only after a fully clean run. Older DSH builds without the `sidebar.session.row.leading` slot simply do not mount the multi-select controls; single delete keeps working.
- **Unloading a resident session** uses the framework's own teardown primitive, `SessionStore.liveEntryFor(session).detach()` — the same `store.delete` + `session/disposed` an owner's unload performs. That event is what the session controller turns into `api-session/removed`, which makes the browser drop the row for real and closes the session's log writer, so the transcript cannot be re-persisted. `liveEntryFor` / `detachEntered` are internal (absent from the generated API catalog), so each step is capability-probed; any failure falls back to a reported hide instead of a silent lie.
- **The projection cache needs its own handling**: it is a self-healing write-behind cache whose real domain table is `sessions`, keyed by the full session id. Removing the key through the live domain — not just the backing file — is what stops the next checkpoint from recreating the document.
- **Upgrades stay safe**: no `app.asar` patching and no overriding of official loader rows.
## 简体中文

DSH 有归档、重命名、分叉，却**没有删除会话**。这个插件在侧栏每个会话的 `⋯` 菜单里补上一项红色「删除会话」，点之前先弹确认框。删就是真删：不会给你留个"看起来删了、过两天又冒出来"的尾巴。

![会话菜单中的「删除会话」](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png) ![删除确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-confirm.png) ![会话运行中，删除自动置灰](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-busy.png)

### 安装

**主测试目标是 DeepSeek Harness 桌面版。** 浏览器形态的 web profile（`dsh web`）按设计应当可用——插件只用到 Web 面 API，没有任何桌面端专属调用——但**未单独实测**；Web 端用户请自行尝试，欢迎反馈结果。

```bash
# 从 npm 安装（推荐）—— 桌面版，已实测的主目标
dsh plugin --profile desktop add dsh-session-clean

# 浏览器形态 profile（dsh web）—— 按设计可用，但未单独实测
dsh plugin --profile web     add dsh-session-clean

# 从 GitHub 安装（桌面版）
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

安装后**重启 DSH**（软件形态没有热刷新；`dsh web` 服务重启进程即可）。

**升级**（add 不会自动升版，须显式版本号）：

```bash
dsh plugin --profile desktop add dsh-session-clean@<新版本号>
```

**卸载**：

```bash
dsh plugin --profile desktop remove dsh-session-clean
```

### 它能做什么

- 每个会话的 `⋯` 菜单里多一项红色「**删除会话**」（排在置顶 / 重命名 / 分叉 / 归档之后）
- 会话正在干活时（回复中，或等你审批 / 回答）**自动变灰**，点不动
- **已归档的会话一样能删**——清库存最好用
- 删除前弹一次确认框，确认后才动手
- 侧栏底部一个「**整理**」入口：进入批量选择，逐个勾选、按分组一键选中（含已归档会话），确认一次删掉所选会话；选中的恰好是一整组时，还能连分组一起移除

### 批量删除与按分组整理

点侧栏底部的「整理」进入批量选择模式：每个可删会话左边出现圆形复选框，已选行带淡红底；运行中、等待审批/回答以及归档的会话保留原状态点，不显示复选框。展开的侧栏底部就地变成选择面板，不遮挡消息输入框。

![侧栏底部的「整理」入口](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-entry.png)

1. **进入面板。** 还没勾选时只提示「点会话前的复选框进行选择」，删除按钮置灰。

   ![未选择任何会话时的面板](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-empty.png)

2. **勾选要删的会话。** 勾错了点掉那一行的复选框即可；「取消选择」清空全部勾选。面板实时显示「已选 N 项」，按钮变成「删除 N 项」。

   ![已勾选 3 项](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-batch.png)

3. **确认一次。** 确认框列出所选会话和所属工作区；包含正在查看的会话时单独写明。`Esc` 或「取消」关闭。

   ![删除确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm.png)

4. **完成。** 先整批预检——有会话在跑就一个都不删；再逐项删除并显示进度，成功的会话立即从选择中移除，失败项列出原因并保留在列表里。结束时提示「已删除 N 个会话」，面板退出。

   ![删除完成提示](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-done.png)

「按分组选择 ▾」是一个小菜单：

- 第一项「全选当前 N」只选当前列表里实际显示且可删的会话：跨分组算整张列表，折叠在「展开其余 N 个会话」里的和运行中的都不算；已全选时变成「取消全选」。
- 下面每个工作区一行，数字是该组的可删会话数（含折叠未展开的，不含运行中）；「M 个不在列表」是已归档会话——它们不随「删除 N 项」删除，只有「清空并移除分组」才会连它们一起删；「N 个运行中」表示组里有会话在跑，这样的组选不了整组。
- 点一个分组 = 整组选中，再点一次取消整组。

![「按分组选择」菜单：全选当前、每个工作区的可删数与归档提示](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-menu.png)

窄侧栏（rail）下面板折叠成一个带数量的角标按钮，点击即可退出批量模式。

## 清空并移除分组

勾中的恰好是一个分组的全部可删会话、且组里没有运行中的时，面板多出一个「**清空并移除分组**」——多勾一个别组的、或少勾一个，它就消失。

![整组选中后出现「清空并移除分组」](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-group.png)

确认一次，会话和分组一起走。四件事值得知道：

- **有会话在跑就清不了。** 组里有会话正在回复、或等你确认时，这个按钮不会出现；预检也会把整批拦下。
- **已归档的会话、新会话也一起删。** 这是唯一会碰到归档的动作：分组一旦注销，留在里面的会话会掉进「未分组」，所以确认框列出全部数量并单独写明「其中 M 个在默认视图里看不到」。平时的「删除 N 项」只删勾中的，归档不碰。
- **只有全部删干净才移除分组。** 有任何一个没删掉，分组原样保留，结果框会说明原因，不会把残留会话洒到「未分组」。
- **全程有反馈。** 删除时显示进度，结束报告结果；如果删的正好是你正在看的会话，界面会自动切到下一个还在的分组。

![清空并移除分组的确认框：会话数、分组一起去掉，都写明；组里有归档会话时还会多一行说明](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-remove-confirm.png)
## 「删分组」的两条路，是故意分开的

官方「删除工作区」和本插件的「清空并移除分组」做的不是同一件事，本插件**从不替官方动作做决定**：

| 你做的操作 | 会话 | 分组 |
|---|---|---|
| 官方 **删除工作区** | 保留——下沉到「未分组」 | 注销 |
| 整理 → 选中一组 → **删除 N 项** | 删除勾中的，已归档的不碰 | 保留，变成一个可以新建会话的空分组 |
| 整理 → 选中一组 → **清空并移除分组** | 删除，连已归档的一起 | 注销 |

**怎么选，一眼定**：想连分组一起清掉 → 「清空并移除分组」，确认一次即可（确认框仍会写明会话数量）；只想清掉对话、留着分组以后继续用 → 「删除 N 项」（已归档的不受影响）。
### 删除到底做了什么

1. **数据真的没了，删了找不回来**（和「归档」不一样：归档只是收起来）
2. **正开着的会话也能删**：删完侧栏里立刻就没有它了，不用重启，刷新页面也不会回来；如果删的正是你正在看的那个会话，界面会自动切到同工作区的新会话，不会停在一个已被删除的对话上
3. **万一这次删不彻底**，插件只会先把它藏起来，并且**直接告诉你**——不会假装已经删干净

### 会删掉什么，不会删什么

| | |
|---|---|
| ✅ 会删 | 这段对话本身，DSH 0.3+ SQLite 段库中属于它的 `sessions` 行、独占段 / 事件与路由标记（分叉共享的段保留），它的标题 / 大纲 / token 统计等缓存，工具输出过长时落盘的溢出文件，以及它在侧栏里的各种登记（分组、置顶、归档） |
| ❌ 不动 | `~/.dsh/attachments/` 里的附件原件——它们按内容存一份，多个会话可能共用同一份，按会话删会连累别的对话 |
| ❌ 不动 | 本插件自己的日志（`~/.dsh/logs/session-delete.log`，记录删过谁、删了哪些文件） |
| ❌ 不动 | 其他插件自己抄到各自数据库里的副本 |

另外，DSH 进程退出前，内存里还会留一个空的会话对象（官方没提供清理它的接口）。它不会再出现在任何列表里，重启后彻底消失。

### 常见问题

- **删了还能恢复吗？** 不能。没有回收站，也没有撤销。
- **正在回复的会话能删吗？** 不能，会被拦下并提示原因；等它停下来再删。
- **提示"先藏起来"是什么意思？** 说明当前 DSH 版本不支持彻底移除，插件只能先把它隐藏，并如实告诉你；这一行会在**重启 DSH 后彻底消失**。插件宁可说清楚，也不会假装删成功。
- **删的时候正在看这个会话怎么办？** 能删，但删完窗口会空着，点开别的会话即可。
- **会误删别的会话吗？** 不会。只动这一个会话自己的文件。
- **删完要不要重启才生效？** 不用。
- **会联网吗？** 不会，没有任何网络请求、没有遥测。

### 权限与隐私

- 只在你自己的 DSH 进程里开一个**仅本机**可用的接口，并走 DSH 官方同一道连接信任检查，外部连不进来
- 只删这一个会话自己的数据：`~/.dsh/sessions/…`、`~/.dsh/sessions/.segments/sessions.sqlite` 中归属于它的行、`~/.dsh/storages/session_projcache/…`，以及临时目录里属于它的溢出文件目录
- 无网络请求、无遥测、无外部服务

### 兼容性

| | |
|---|---|
| DeepSeek Harness | 桌面版 `0.2.0-rc.2`（首发实测）；`0.2.2-rc.5`（作者日常使用、持续实测）；`0.3.0-rc.4`（SQLite 段库清理与多选批量删除，Web profile 实测） |
| Profile | **desktop：已实测、正式支持。** Web 形态 profile（`dsh web` 浏览器形态）：多选批量删除与 0.3 SQLite 段库清理已在 `0.3.0-rc.4` 实测；其他 Web 版本仍按设计可用、未逐一实测——请自行尝试并反馈 |
| Node | ≥ 18（DSH 运行时自带） |
| 能力分类 | 界面与体验 |

### 存储后端兼容性

DSH 默认用 JSONL 保存会话；在 profile 里显式启用 `@deepseek-ai/dsh-session-persistence-sqlite` 后改存 SQLite 段库。两种情况插件都支持，删除时自动识别，不需要任何配置：

- **没启用 SQLite（默认）**：只删会话目录、缓存记录和溢出文件，不会碰任何段库文件。
- **启用了 SQLite**：另外清掉该会话在段库里的行、独占段和路由标记（分叉共享的段保留）。
- **段库版本不认识时**（例如 DSH 升级后表结构变了）：段库一个字节都不碰，只提示；等插件适配后再删。
- **段库那一步失败时**（文件被占用、数据库被锁）：路由标记原样放回，会话还在列表里，稍后再删一次即可。
- **数据文件删不掉时**：单独提示哪些没删掉，不算成功；批量删除同样计入失败。

两条限制：

- 不支持多个 DSH 进程同时写同一个存储目录（例如同时开桌面版和 `dsh web`）。
- 共用同一个 sessions 目录的 profile，必须使用同一种存储后端和同一版本的插件。

### 技术说明（普通用户可跳过）

- **客户端半（`client.js`）**
  - 向官方 slot 列表 `sidebar.workspaces.session.menu.item` 注册 `order: 500` 的菜单行——与内置 pin=100 / rename=200 / fork=300 / archive=400 同一列表，官方支持的扩展点
  - 忙碌状态来自宿主注入的 `useSessionStatus` 快照
  - 确认弹窗挂在框架级 `shell.overlay` 槽位——菜单关闭不会连带销毁弹窗
- **宿主半（`index.js`）**
  - 注册私有路由 `/_dsh-session-clean`，删除前先重探会话活动
  - 删除按固定顺序执行：
    1. 把仍驻留内存的会话从宿主活动存储中卸载
    2. 从工作区注册表移除（全局归档 / 置顶集 + 各工作区会话列表）
    3. 清理落盘数据（会话目录、`session_projcache` 投影缓存记录、spill 溢出目录）
    4. 启用了 DSH 0.3+ 的 SQLite 段库时再清段库（`segment-store.js`）：先确认段库版本认识（`user_version` / `application_id`），不认识就一个字节都不碰；把匹配的 SHA-256 路由标记改名为墓碑，再在事务内删除会话行与仅属于它的段 / `events` / 派生表 / `segment_paths` / 冷归档，并恢复临时移除的删除保护触发器（分叉共享的段保留）；提交后删掉墓碑，事务失败则把路由标记改回原名。没启用 SQLite 时这一步直接跳过。段库或数据文件没清理干净都会随响应返回，不伪装成彻底删除
  - 注册表写入走注册表自己已打开的同一个存储域句柄——写即持久化并发出变更事件，侧栏据此刷新
- **批量删除与按分组整理**
  - 通过 `sidebar.session.row.leading` 槽位在空闲、非归档、非空白行渲染圆形复选框；运行中行保留原生状态点
  - 只有侧栏底部动作能拿到 `useSessions` / `useWorkspaces` / `useSessionStatus`，所以它把每个会话的可删性（行上可勾选 / 仅随「清空并移除分组」带走 / 运行中）和分组列表一起发布到模块级选择仓库；行复选框、底部面板、分组菜单都从这一个仓库读
  - 按分组选中只勾选行上可勾的会话，已归档和新会话不进选择——「删除 N 项」的 N 就是复选框数；选中恰好覆盖一个分组的全部可勾会话且组内没有运行中的，才算「整组」，才显示「清空并移除分组」，只有这个动作会把已归档和新会话作为附带项一起删（确认框写明数量）
  - 批量执行复用现有 `/_dsh-session-clean/delete` 串行提交，先走 `/precheck` 整批预检；每项独立事务与错误边界，失败的会话留在选择中并列出原因。全部成功且请求了移除分组时，才调用官方 `workspaces.delete`
  - 依赖 `sidebar.session.row.leading`；较旧的 DSH 若没有这个槽位，多选控件不会挂载，单删不受影响
- **卸载活会话**：用框架自己的拆除原语 `SessionStore.liveEntryFor(session).detach()`——即属主卸载时执行的同一段 `store.delete` + `session/disposed`。该事件被会话控制器转成 `api-session/removed`，客户端据此真的把那一行删掉，同时关闭该会话的日志写入器，对话记录不会被重新落盘。`liveEntryFor` / `detachEntered` 属内部成员（不在生成的 API catalog 里），因此每一步都先做能力探测，失败就退化为「如实汇报的隐藏」，不做无声的假删除。
- **投影缓存为什么单独处理**：它是「写回型自愈缓存」，域内真正的表名是 `sessions`、键为完整会话 id。必须通过活动域删键——只删文件不够，域内存里那行还在，下一次检查点会把文件重新写出来。
- **升级安全**：不修改 `app.asar`，不 patch 任何官方装载行。
## License / 许可证

MIT

---

<div align="center">

[更新日志 / Changelog](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题 / Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [中文文档](README.zh.md)

</div>
