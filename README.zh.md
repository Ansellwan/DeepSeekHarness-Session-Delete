# DeepSeekHarness Session Delete（删除会话）

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[更新日志](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.md)

DSH 有归档、重命名、分叉，却**没有删除会话**。这个插件在侧栏每个会话的 `⋯` 菜单里补上一项红色「删除会话」，点之前先弹确认框。删就是真删：不会给你留个"看起来删了、过两天又冒出来"的尾巴。

![会话菜单中的「删除会话」](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png) ![删除确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-confirm.png) ![会话运行中，删除自动置灰](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-busy.png)

## 安装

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

## 它能做什么

- 每个会话的 `⋯` 菜单里多一项红色「**删除会话**」（排在置顶 / 重命名 / 分叉 / 归档之后）
- 会话正在干活时（回复中，或等你审批 / 回答）**自动变灰**，点不动
- **已归档的会话一样能删**——清库存最好用
- 删除前弹一次确认框，确认后才动手
- 侧栏底部多一个「**多选**」入口：进入批量选择，逐个勾选或「全选当前」，确认一次删掉所选会话
- 侧栏底部多一个「**清理分组**」入口：选一个分组、看清会话数量、确认一次，整组会话一次删完

## 多选批量删除

点侧栏底部的「多选」进入批量选择模式：每个可删会话左边出现圆形复选框，已选行带淡红底；运行中、等待审批/回答以及归档的会话保留原状态点，不显示复选框。展开的侧栏底部就地变成选择面板，不遮挡消息输入框。

- 面板显示「已选 N 项」，提供「全选当前」「清空」「删除 N 项」和退出按钮；「全选当前」只选当前列表里实际显示且可删的会话，不包含折叠/未展开项和运行中的会话
- 点「删除 N 项」后，确认框列出所选会话标题（超过 6 个显示剩余数量）和所属工作区；如果其中包含当前正在查看的会话，会明确提示删除后自动新建会话
- 确认后逐项调用原有删除接口并显示进度；成功的会话立即从选择中移除，失败项列出具体原因并保留在列表里
- 支持 `Esc` 关闭确认框；任务进行中锁定对话框；窄侧栏（rail）下会折叠成一个带数量的角标按钮，点击即可退出批量模式

## 清理整个分组

点侧栏底部的「清理分组」，选一个分组，点「清空」——整组会话一次性删掉。列表末尾还有一行「未分组」，收着不属于任何分组的会话，同样可以清。

![清理分组面板：选一个分组，点清空](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-cleanup.png)

清空前，四件事值得知道：

- **有会话在跑就清不了。** 组里有会话正在回复、或等你确认时，按钮是灰的。
- **已归档的会话也一起删。** 行上写明「共 N 个会话 · M 个不在列表」——看到多少，删多少。
- **分组默认保留。** 清空后它变成空分组，可以继续建新会话；想连分组一起删，改点「清空并移除分组」。
- **全程有反馈。** 清理时显示进度，结束报告删了几个；如果删的正好是你正在看的会话，界面会自动切到同分组的新会话。

![清空确认框](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-cleanup-confirm.png) ![清理完成](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-cleanup-done.png)

### 「删分组」的两条路，是故意分开的

官方「删除工作区」和面板的「清空」做的不是同一件事，本插件**从不替官方动作做决定**：

| 你做的操作 | 会话 | 分组 |
|---|---|---|
| 官方 **删除工作区** | 保留——下沉到「未分组」 | 注销 |
| 面板 → **清空** | 删除 | 保留，变成一个可以新建会话的空分组 |
| 面板 → **清空并移除分组** | 删除 | 注销 |

**怎么选，一眼定**：想连分组一起清掉 → 「清空并移除分组」，确认一次即可（确认框仍会写明会话数量）；只想清掉对话、留着分组以后继续用 → 「清空」。

## 删除到底做了什么

1. **数据真的没了，删了找不回来**（和「归档」不一样：归档只是收起来）
2. **正开着的会话也能删**：删完侧栏里立刻就没有它了，不用重启，刷新页面也不会回来；如果删的正是你正在看的那个会话，界面会自动切到同工作区的新会话，不会停在一个已被删除的对话上
3. **万一这次删不彻底**，插件只会先把它藏起来，并且**直接告诉你**——不会假装已经删干净

## 会删掉什么，不会删什么

| | |
|---|---|
| ✅ 会删 | 这段对话本身，DSH 0.3+ SQLite 段库中属于它的 `sessions` 行、独占段 / 事件与路由标记（分叉共享的段保留），它的标题 / 大纲 / token 统计等缓存，工具输出过长时落盘的溢出文件，以及它在侧栏里的各种登记（分组、置顶、归档） |
| ❌ 不动 | `~/.dsh/attachments/` 里的附件原件——它们按内容存一份，多个会话可能共用同一份，按会话删会连累别的对话 |
| ❌ 不动 | 本插件自己的日志（`~/.dsh/logs/session-delete.log`，记录删过谁、删了哪些文件） |
| ❌ 不动 | 其他插件自己抄到各自数据库里的副本 |

另外，DSH 进程退出前，内存里还会留一个空的会话对象（官方没提供清理它的接口）。它不会再出现在任何列表里，重启后彻底消失。

## 常见问题

- **删了还能恢复吗？** 不能。没有回收站，也没有撤销。
- **正在回复的会话能删吗？** 不能，会被拦下并提示原因；等它停下来再删。
- **提示"先藏起来"是什么意思？** 说明当前 DSH 版本不支持彻底移除，插件只能先把它隐藏，并如实告诉你；这一行会在**重启 DSH 后彻底消失**。插件宁可说清楚，也不会假装删成功。
- **删的时候正在看这个会话怎么办？** 能删，但删完窗口会空着，点开别的会话即可。
- **会误删别的会话吗？** 不会。只动这一个会话自己的文件。
- **删完要不要重启才生效？** 不用。
- **会联网吗？** 不会，没有任何网络请求、没有遥测。

## 权限与隐私

- 只在你自己的 DSH 进程里开一个**仅本机**可用的接口，并走 DSH 官方同一道连接信任检查，外部连不进来
- 只删这一个会话自己的数据：`~/.dsh/sessions/…`、`~/.dsh/sessions/.segments/sessions.sqlite` 中归属于它的行、`~/.dsh/storages/session_projcache/…`，以及临时目录里属于它的溢出文件目录
- 无网络请求、无遥测、无外部服务

## 兼容性

| | |
|---|---|
| DeepSeek Harness | 桌面版 `0.2.0-rc.2`（首发实测）；`0.2.2-rc.5`（作者日常使用、持续实测）；`0.3.0-rc.4`（SQLite 段库清理与多选批量删除，Web profile 实测） |
| Profile | **desktop：已实测、正式支持。** Web 形态 profile（`dsh web` 浏览器形态）：多选批量删除与 0.3 SQLite 段库清理已在 `0.3.0-rc.4` 实测；其他 Web 版本仍按设计可用、未逐一实测——请自行尝试并反馈 |
| Node | ≥ 18（DSH 运行时自带） |
| 能力分类 | 界面与体验 |

## 存储后端兼容性

DSH 默认用 JSONL 保存会话；在 profile 里显式启用 `@deepseek-ai/dsh-session-persistence-sqlite` 后改存 SQLite 段库。两种情况插件都支持，删除时自动识别，不需要任何配置：

- **没启用 SQLite（默认）**：只删会话目录、缓存记录和溢出文件，不会碰任何段库文件。
- **启用了 SQLite**：另外清掉该会话在段库里的行、独占段和路由标记（分叉共享的段保留）。
- **段库版本不认识时**（例如 DSH 升级后表结构变了）：段库一个字节都不碰，只提示；等插件适配后再删。
- **段库那一步失败时**（文件被占用、数据库被锁）：路由标记原样放回，会话还在列表里，稍后再删一次即可。
- **数据文件删不掉时**：单独提示哪些没删掉，不算成功；多选批删和清理分组同样计入失败。

两条限制：

- 不支持多个 DSH 进程同时写同一个存储目录（例如同时开桌面版和 `dsh web`）。
- 共用同一个 sessions 目录的 profile，必须使用同一种存储后端和同一版本的插件。

## 技术说明（普通用户可跳过）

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
- **多选批量删除**
  - 通过 `sidebar.session.row.leading` 槽位在空闲、非归档、非空白行渲染圆形复选框；运行中行保留原生状态点
  - 只有侧栏底部动作能拿到 `useSessions` / `useWorkspaces` / `useSessionStatus`，所以它把可删性发布到模块级选择仓库；行复选框用 `useSyncExternalStore` 订阅自己那一位，底部面板负责计数、全选当前与清空
  - 批量执行复用现有 `/_dsh-session-clean/delete` 串行提交，每项独立事务与错误边界；失败的会话留在选择中并列出原因
  - 依赖 `sidebar.session.row.leading`；较旧的 DSH 若没有这个槽位，多选入口和相关控件不会挂载，原有单删与清理分组不受影响
- **卸载活会话**：用框架自己的拆除原语 `SessionStore.liveEntryFor(session).detach()`——即属主卸载时执行的同一段 `store.delete` + `session/disposed`。该事件被会话控制器转成 `api-session/removed`，客户端据此真的把那一行删掉，同时关闭该会话的日志写入器，对话记录不会被重新落盘。`liveEntryFor` / `detachEntered` 属内部成员（不在生成的 API catalog 里），因此每一步都先做能力探测，失败就退化为「如实汇报的隐藏」，不做无声的假删除。
- **投影缓存为什么单独处理**：它是「写回型自愈缓存」，域内真正的表名是 `sessions`、键为完整会话 id。必须通过活动域删键——只删文件不够，域内存里那行还在，下一次检查点会把文件重新写出来。
- **升级安全**：不修改 `app.asar`，不 patch 任何官方装载行。

## 许可证

MIT

---

<div align="center">

[更新日志](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases) · [反馈问题](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [English](README.md)

</div>
