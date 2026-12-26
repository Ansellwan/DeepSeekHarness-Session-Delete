# 更新日志

记录 dsh-session-clean 每个版本的改动，新版本在最上面。格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

GitHub Releases（含每版安装命令）：<https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/releases>

## 升级须知

升级要带版本号（`add` 不会自动升版）：

```bash
dsh plugin --profile desktop add dsh-session-clean@<版本号>
```

浏览器形态（`dsh web`）同样可用，1.8.0 已实测：把命令里的 `--profile desktop` 换成 `--profile web` 即可。

**更新失败怎么办**：点「更新」后看到「更新失败，插件未安装」之类的提示，先卸载本插件，再重新安装最新版；还不行就重启 DSH 后再装一次：

```bash
dsh plugin --profile desktop remove dsh-session-clean
dsh plugin --profile desktop add dsh-session-clean@<版本号>
```

## [1.8.1] - 2026-12-26

### 修复
- 批删确认框的会话列表改为全量列出，超过约 6 行时在框内滚动（滚到底不再带动后面的页面）。删掉「还有 N 个会话未显示」——它容易被读成「侧栏里没显示」，而那些被折叠的会话其实同样会删除。

## [1.8.0] - 2026-12-25

自 1.6.6 之后的全部改动都在这一版（中间没有发布过 1.7.x）。

### 新增
- 侧栏底部「整理」入口（扫帚）：一个按钮打开多选面板，多选批量删除、按分组选中、清空并移除分组都在这里；原来分开的「多选」「清理分组」两个按钮和独立清理面板合并进来。会话 ⋯ 菜单里的单个「删除会话」不变。
- 多选批量删除：空闲、未归档、非空白的会话行前出现复选框，运行中的行保留原生状态点、不可勾选。侧栏底部展开成选择面板（已选数量、取消选择、删除 N 项、退出），不遮挡输入框；窄侧栏折叠成计数徽标。确认框最多列 6 个会话标题，勾到正在看的会话会单独提醒。
- 「按分组选择」菜单：整组勾选，或全选 / 取消全选当前显示的会话。「删除 N 项」只删勾中的 N 个；归档会话只在菜单里报数（「M 个不在列表」），不会被删。
- 「清空并移除分组」：勾选恰好是一个分组时出现，连同归档和空白新会话一起删除，全部删干净后才注销分组。
- 支持 DSH 0.3 的 SQLite 会话库：删除会话时在同一条事务里清掉它的全部分段（Segments）、事件与冷归档记录；fork 之后仍被其他会话引用的分段保留。
- 存储后端预检：自动识别 JSONL（DSH 默认）/ SQLite / 未知；认不出的库在动任何东西之前就拒绝；路由记录先改名暂存、事务失败时放回，被锁住的库只会让会话留着可重试，不会丢记录。

### 修复
- 多选批删先做预检：批里只要有运行中的会话，整批拒绝并点名是哪几个，勾选保留，不再是删到一半才报错。
- 清理面板不再把所有预检失败都说成「N 个会话运行中」：超过 200 个上限、id 无效、宿主连不上，各说各的原因。
- 「列表里没了、文件还在」的降级删除不再算成功：批删和清理都改报「未完成」并说明卡在哪一步；负载失败有自己的提示，不再误报成 Segment 库问题。
- 还活着又藏不掉的会话有自己的提示，不再声称「已隐藏」。
- 「清空并移除分组」只在全部成员都干净删掉后才移除分组；有被拒绝或降级的就保留分组、报部分完成，会话不再掉进「未分组」。
- 投影缓存（projcache）和溢出目录里有文件删不掉时算失败，不再只写一行日志就当成功；启动时的悬空 id 清理改从活跃的会话持久化服务取根目录，根目录不等于 `DSH_HOME/sessions` 时不再误删归档、置顶标记。
- Windows 下会话目录被写入句柄或杀毒软件短暂占用时自动重试，不再需要点第二次删除。

### 文档
- README 重构为纯中文 `README.md` + 英文 `README.en.md`（删除重复的 `README.zh.md`）：首屏「三个入口」对照表 + 四张浅色截图，章节合并为 11 节，修正 FAQ 中「删掉正在看的会话」的说法，安装节注明 web 形态已实测。
- 截图统一浅色主题；`screenshots.json` 6 张，商店入口小图换成整组选中的面板图。
- 兼容性表补 DSH 0.3.0-rc.5。

### 升级
- 从 1.6.6 直接升到 1.8.0 即可，中间没有需要经过的版本：`dsh plugin --profile desktop add dsh-session-clean@1.8.0`
- 浏览器形态（`dsh web`）已实测可用：`dsh plugin --profile web add dsh-session-clean@1.8.0`
- 更新失败（「更新失败，插件未安装」等）就先卸载再重装最新版，步骤见顶部「升级须知」。

## [1.6.6] - 2026-11-23
- 删除菜单行对齐原生菜单样式（线条图标、行高、悬停 / 焦点填充），忙态改用 `aria-disabled` 保持提示可用。感谢 @GTilor 的 PR。
- 包含 1.6.3 / 1.6.4 的全部修复。

## [1.6.4] - 2026-11-17
- 路由注册纳入生命周期托管：修复热更新、卸载后重装时撞 `duplicate prefix route` 导致的「更新失败，插件未安装」。

## [1.6.3] - 2026-11-16
- 修复 locale 重复注册崩溃与词典泄漏（Issue #1）：注册改走生命周期托管，只吞掉「已注册」这一类错误。

## [1.6.2] - 2026-10-21
- 「删除会话」（会话 ⋯ 菜单）+「清理分组」面板的首个正式版：运行中置灰、二次确认、真删、删正在看的会话后自动切到同分组新会话、做不到就如实告知。

## 1.6.1 - 2026-10-21
- 同一功能的初版，发布当天即被 1.6.2 取代。

## 1.0.0 ～ 1.6.0 - 2026-10-12 ～ 2026-10-21
- npm 上存在，但本仓库的 git 历史从 1.6.1 开始，这些版本没有可核对的改动记录。

[1.8.1]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/v1.6.6...v1.8.0
[1.6.6]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/v1.6.4...v1.6.6
[1.6.4]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/v1.6.3...v1.6.4
[1.6.3]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/v1.6.2...v1.6.3
[1.6.2]: https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/compare/e26aa76...v1.6.2
