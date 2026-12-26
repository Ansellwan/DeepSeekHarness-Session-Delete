# DeepSeekHarness Session Delete（删除会话）

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[更新日志](CHANGELOG.md) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.en.md)

DSH 有归档、重命名、分叉，却**没有删除会话**。这个插件把它补齐：删就是真删，批量也能删，还能连分组一起清。

## 三个入口，覆盖所有删除场景

| 你想… | 点哪里 | 结果 |
|---|---|---|
| 删掉某一个会话 | 会话行 `⋯` → **删除会话** | 确认一次，连数据一起删；运行中的会话自动置灰 |
| 一次删掉好几个 | 侧栏底部 **整理** → 勾选 → **删除 N 项** | 勾几个删几个，先整批预检再逐项删 |
| 清掉整个工作区的会话 | **整理** → 按分组选择 → **清空并移除分组** | 连已归档会话一起删，再把分组注销 |

放心用的理由：删前有确认框；运行中的会话碰不到；删不彻底会如实告诉你，不假装成功；不联网、无遥测。

<img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png" width="260" alt="⋯ 菜单里的删除会话"> <img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-menu.png" width="260" alt="按分组选择菜单">
<img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-group.png" width="260" alt="整组选中后的面板"> <img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-remove-confirm.png" width="260" alt="清空并移除分组的确认框">

## 安装

桌面版和浏览器形态（`dsh web`）都实测通过。装完**重启 DSH**（软件形态没有热刷新；`dsh web` 重启进程即可）。

```bash
# 桌面版
dsh plugin --profile desktop add dsh-session-clean

# 浏览器形态（dsh web）
dsh plugin --profile web add dsh-session-clean

# 直接从 GitHub 装（想用最新提交时）
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

升级要带版本号（`add` 不会自动升版）；卸载一条命令：

```bash
dsh plugin --profile desktop add dsh-session-clean@<版本号>    # 升级
dsh plugin --profile desktop remove dsh-session-clean         # 卸载
```

## 删一个会话

鼠标停在会话行上，点 `⋯`，最底下那项红色的就是「**删除会话**」（排在置顶 / 重命名 / 分叉 / 归档之后）。

- 会话正在干活（回复中，或等你审批 / 回答）时自动变灰，点不动；等它停下来再删
- 已归档的会话一样能删——清库存最好用
- 删前弹一次确认框，写明会删掉什么；正在看的会话也能删，删完界面自动切到同工作区的新会话
- 删就是真删：列表、登记与磁盘数据一并清掉；万一这次删不彻底，插件会先把它藏起来并**直接告诉你**，不假装成功

![⋯ 菜单里的删除会话](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png) ![删除确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-confirm.png)

## 批量整理

点侧栏底部的「整理」进入批量选择模式：每个可删会话左边出现圆形复选框，已选行带淡红底；运行中、等待审批 / 回答以及归档的会话保留原状态点，不显示复选框。展开的侧栏底部就地变成选择面板，不遮挡消息输入框。

![侧栏底部的「整理」入口](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-entry.png)

1. **进入面板。** 还没勾选时只提示「点会话前的复选框进行选择」，删除按钮置灰。

   ![未选择任何会话时的面板](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-empty.png)

2. **勾选要删的会话。** 勾错了点掉那一行的复选框即可；「取消选择」清空全部勾选。面板实时显示「已选 N 项」，按钮变成「删除 N 项」。

   ![已勾选 3 项](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-batch.png)

3. **确认一次。** 确认框列出所选会话和所属工作区，超过 6 个时列表在框内滚动，能翻到全部；包含正在查看的会话时单独写明。`Esc` 或「取消」关闭。

   ![删除确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm.png) ![选了 10 个：列表在框内滚动，滚动条在右侧](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm-scroll.png)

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

### 和官方「删除工作区」的区别

官方「删除工作区」和本插件的「清空并移除分组」做的不是同一件事，本插件**从不替官方动作做决定**：

| 你做的操作 | 会话 | 分组 |
|---|---|---|
| 官方 **删除工作区** | 保留——下沉到「未分组」 | 注销 |
| 整理 → 选中一组 → **删除 N 项** | 删除勾中的，已归档的不碰 | 保留，变成一个可以新建会话的空分组 |
| 整理 → 选中一组 → **清空并移除分组** | 删除，连已归档的一起 | 注销 |

**怎么选，一眼定**：想连分组一起清掉 → 「清空并移除分组」，确认一次即可（确认框仍会写明会话数量）；只想清掉对话、留着分组以后继续用 → 「删除 N 项」（已归档的不受影响）。

## 删掉的到底是什么

1. **数据真的没了，删了找不回来**（和「归档」不一样：归档只是收起来）。
2. **正开着的会话也能删。** 删完侧栏里立刻就没有它了，不用重启，刷新页面也不会回来；如果删的正是你正在看的那个会话，界面会自动切到同工作区的新会话，不会停在一个已被删除的对话上。
3. **万一这次删不彻底**，插件只会先把它藏起来，并且**直接告诉你**——不会假装已经删干净。

| | |
|---|---|
| ✅ 会删 | 这段对话本身；DSH 0.3+ SQLite 段库中属于它的 `sessions` 行、独占段 / 事件与路由标记（分叉共享的段保留）；它的标题 / 大纲 / token 统计等缓存；工具输出过长时落盘的溢出文件；以及它在侧栏里的各种登记（分组、置顶、归档） |
| ❌ 不动 | `~/.dsh/attachments/` 里的附件原件——它们按内容存一份，多个会话可能共用同一份，按会话删会连累别的对话 |
| ❌ 不动 | 本插件自己的日志（`~/.dsh/logs/session-delete.log`，记录删过谁、删了哪些文件） |
| ❌ 不动 | 其他插件自己抄到各自数据库里的副本 |

另外，DSH 进程退出前，内存里还会留一个空的会话对象（官方没提供清理它的接口）。它不会再出现在任何列表里，重启后彻底消失。

## 常见问题

- **删了还能恢复吗？** 不能。没有回收站，也没有撤销。
- **正在回复的会话能删吗？** 不能，会被拦下并提示原因；等它停下来再删。
- **提示"先藏起来"是什么意思？** 说明当前 DSH 版本不支持彻底移除，插件只能先把它隐藏，并如实告诉你；这一行会在**重启 DSH 后彻底消失**。
- **删的时候正在看这个会话怎么办？** 能删。删完界面自动切到同工作区的新会话，不会停在一个空页面上。
- **「删除 N 项」为什么不连归档会话一起删？** 故意的：看不见的东西不跟着批删走，勾了几个就删几个。要连归档一起清，用「清空并移除分组」，确认框会写明数量。
- **会误删别的会话吗？** 不会。只动目标会话自己的文件。
- **删完要不要重启才生效？** 不用。
- **会联网吗？** 不会，没有任何网络请求、没有遥测。

## 兼容性

| | |
|---|---|
| DeepSeek Harness | `0.2.0-rc.2`（首发实测）；`0.2.2-rc.5`（作者日常使用）；`0.3.0-rc.5`（1.8.0 的「整理」入口，桌面版与 web 形态均实测） |
| Profile | **desktop 与浏览器形态（`dsh web`）均已实测、正式支持。** 更早版本按设计可用，未逐一实测——欢迎反馈 |
| Node | ≥ 18（DSH 运行时自带） |
| 能力分类 | 界面与体验 |

**存储后端。** DSH 默认用 JSONL 保存会话；在 profile 里显式启用 `@deepseek-ai/dsh-session-persistence-sqlite` 后改存 SQLite 段库。两种情况插件都支持，删除时自动识别，不需要任何配置：

- **没启用 SQLite（默认）**：只删会话目录、缓存记录和溢出文件，不会碰任何段库文件。
- **启用了 SQLite**：另外清掉该会话在段库里的行、独占段和路由标记（分叉共享的段保留）。
- **段库版本不认识时**（例如 DSH 升级后表结构变了）：段库一个字节都不碰，只提示；等插件适配后再删。
- **段库那一步失败时**（文件被占用、数据库被锁）：路由标记原样放回，会话还在列表里，稍后再删一次即可。
- **数据文件删不掉时**：单独提示哪些没删掉，不算成功；批量删除同样计入失败。

两条限制：不支持多个 DSH 进程同时写同一个存储目录（例如同时开桌面版和 `dsh web`）；共用同一个 sessions 目录的 profile，必须使用同一种存储后端和同一版本的插件。

## 权限与隐私

- 只在你自己的 DSH 进程里开一个**仅本机**可用的接口，并走 DSH 官方同一道连接信任检查，外部连不进来。
- 只删目标会话自己的数据：`~/.dsh/sessions/…`、`~/.dsh/sessions/.segments/sessions.sqlite` 中归属于它的行、`~/.dsh/storages/session_projcache/…`，以及临时目录里属于它的溢出文件目录。
- 无网络请求、无遥测、无外部服务。

## 技术说明（开发者看）

- **客户端半（`client.js`）**
  - 向官方 slot 列表 `sidebar.workspaces.session.menu.item` 注册 `order: 500` 的菜单行——与内置 pin=100 / rename=200 / fork=300 / archive=400 同一列表，官方支持的扩展点。
  - 忙碌状态来自宿主注入的 `useSessionStatus` 快照；确认弹窗挂在框架级 `shell.overlay` 槽位，菜单关闭不会连带销毁弹窗。
  - 通过 `sidebar.session.row.leading` 槽位在空闲、非归档、非空白行渲染圆形复选框；运行中行保留原生状态点。
  - 只有侧栏底部动作能拿到 `useSessions` / `useWorkspaces` / `useSessionStatus`，所以它把每个会话的可删性（行上可勾选 / 仅随「清空并移除分组」带走 / 运行中）和分组列表一起发布到模块级选择仓库；行复选框、底部面板、分组菜单都从这一个仓库读。
  - 按分组选中只勾选行上可勾的会话，已归档和新会话不进选择——「删除 N 项」的 N 就是复选框数；选中恰好覆盖一个分组的全部可勾会话且组内没有运行中的，才算「整组」，才显示「清空并移除分组」，只有这个动作会把已归档和新会话作为附带项一起删（确认框写明数量）。
  - 批量执行复用现有 `/_dsh-session-clean/delete` 串行提交，先走 `/precheck` 整批预检；每项独立事务与错误边界，失败的会话留在选择中并列出原因。全部成功且请求了移除分组时，才调用官方 `workspaces.delete`。
  - 依赖 `sidebar.session.row.leading`；较旧的 DSH 若没有这个槽位，多选控件不会挂载，单删不受影响。
- **宿主半（`index.js`）**
  - 注册私有路由 `/_dsh-session-clean`，删除前先重探会话活动。
  - 删除按固定顺序执行：
    1. 把仍驻留内存的会话从宿主活动存储中卸载
    2. 从工作区注册表移除（全局归档 / 置顶集 + 各工作区会话列表）
    3. 清理落盘数据（会话目录、`session_projcache` 投影缓存记录、spill 溢出目录）
    4. 启用了 DSH 0.3+ 的 SQLite 段库时再清段库（`segment-store.js`）：先确认段库版本认识（`user_version` / `application_id`），不认识就一个字节都不碰；把匹配的 SHA-256 路由标记改名为墓碑，再在事务内删除会话行与仅属于它的段 / `events` / 派生表 / `segment_paths` / 冷归档，并恢复临时移除的删除保护触发器（分叉共享的段保留）；提交后删掉墓碑，事务失败则把路由标记改回原名。没启用 SQLite 时这一步直接跳过。段库或数据文件没清理干净都会随响应返回，不伪装成彻底删除
  - 注册表写入走注册表自己已打开的同一个存储域句柄——写即持久化并发出变更事件，侧栏据此刷新
- **卸载活会话**：用框架自己的拆除原语 `SessionStore.liveEntryFor(session).detach()`——即属主卸载时执行的同一段 `store.delete` + `session/disposed`。该事件被会话控制器转成 `api-session/removed`，客户端据此真的把那一行删掉，同时关闭该会话的日志写入器，对话记录不会被重新落盘。`liveEntryFor` / `detachEntered` 属内部成员（不在生成的 API catalog 里），因此每一步都先做能力探测，失败就退化为「如实汇报的隐藏」，不做无声的假删除。
- **投影缓存为什么单独处理**：它是「写回型自愈缓存」，域内真正的表名是 `sessions`、键为完整会话 id。必须通过活动域删键——只删文件不够，域内存里那行还在，下一次检查点会把文件重新写出来。
- **升级安全**：不修改 `app.asar`，不 patch 任何官方装载行。

## 许可证

MIT

---

<div align="center">

[更新日志](CHANGELOG.md) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.en.md)

</div>
