/**
 * Client half of the `dsh-session-clean` bundle.
 *
 * Registers one row in the shipped `sidebar.workspaces.session.menu.item`
 * list — the same list the built-in pin / rename / fork / archive rows live
 * in — so "Delete session" appears in every session's "…" menu at order 500
 * (after archive), including archived rows.
 *
 * The row greys itself while the session owns live work by selecting from the
 * host-provided `useSessionStatus` snapshot, the same store the sidebar's
 * "进行中" status uses. The Host re-checks before deleting, so this is
 * presentation, not enforcement.
 *
 * Structure note (the lesson from the first cut): a menu row unmounts with
 * its menu, so the confirm dialog and the result toast must NOT live inside
 * the row component. Like the shipped archive flow, they hang off the
 * frame-wide `shell.overlay` slot and talk to the row through a tiny
 * module-level request store — closing the menu cannot kill a pending dialog.
 */

window.__ModuleLoader__.load({
  id: 'dsh-session-clean',
  factory(require) {
    // Human-synced copy of package.json#version: client bundles cannot read
    // package.json at runtime. Bump together with `npm version`.
    const VERSION = '1.8.0'

    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-session-clean'
    const DICT = {
      zh: {
        menu: '删除会话',
        menuBusy: '会话运行中，无法删除',
        confirmTitle: '删除此会话？',
        confirmDesc: '将永久删除「{title}」的对话记录与本地数据，删除后无法恢复。',
        confirmNote: '运行中的会话删不了（菜单会置灰）。\n删掉你正在看的会话也可以，界面会自动切到同工作区的新会话。\n万一删不彻底，会先隐藏并直接告诉你。',
        confirmBusy: '会话仍有进行中的工作，无法删除。',
        confirmAction: '永久删除',
        cancel: '取消',
        deleting: '正在删除…',
        done: '会话已删除',
        doneUnloaded: '会话已删除：数据已清除，列表里也不会再出现',
        doneSegmentStale: '会话已删除，但底层段库没有清理干净：{detail}（刷新后可能仍会出现，请重启后再删一次）',
        donePayloadStale: '会话已从列表移除，但有数据文件没能删干净：{detail}（稍后可以再删一次）',
        doneLive: '数据已删除，但这次没能把会话彻底移除：先临时藏了起来（切到「显示已归档」能看到），重启 DSH 后彻底消失',
        doneLiveVisible: '数据已删除，但这次既没能移除也没能藏住这个会话：它还留在列表里，重启 DSH 后再删一次（期间别在里面继续聊，会重新写入）',
        failed: '删除失败：{message}',
        // One sidebar-foot entry for every bulk operation: pick by hand, pick a whole group, or remove a group.
        organizeFooter: '整理',
        organizeFooterTitle: '整理会话：多选删除、按分组清理',
        groupMenuTrigger: '按分组选择',
        groupMenuLabel: '按分组整组选择，或全选当前显示',
        batchRemoveNote: '会话和分组一起删：分组本身也会从侧栏消失。',
        batchRemoveSkipped: '有会话没删干净，分组保留、未移除。',
        cleanupBusyTag: '{n} 个运行中',
        cleanupArchivedTag: '{m} 个不在列表',
        cleanupUngrouped: '未分组',
        cleanupBusyBlocked: '有 {n} 个会话正在运行，已整批取消：请等它们结束再来',
        cleanupPrecheckFailed: '删除前预检没通过：{detail}（整批未执行，稍后再试）',
        cleanupPrecheckUnreachable: '联系不上宿主',
        cleanupConfirmTitle: '清空「{title}」的全部会话？',
        cleanupConfirmDesc: '将永久删除该分组下的 {n} 个会话及其本地数据，删除后无法恢复。',
        cleanupArchivedNote: '其中 {m} 个在默认视图里看不到（已归档 / 子代理等），也会一并删除。',
        cleanupActionRemove: '清空并移除分组',
        cleanupActionRemoveTitle: '删除组内全部会话（含 {m} 个已归档）并移除分组',
        cleanupArchivedHint: '有 {m} 个已归档会话：「删除 N 项」不会碰它们，只有「清空并移除分组」会一并删除',
        cleanupRemoveDone: '已清空并移除「{title}」',
        cleanupRemoveUnavailable: '当前 DSH 版本不支持移除分组，会话已清空。',
        cleanupRemoveFailed: '会话已清空，但移除分组失败：{message}',
        batchPanelLabel: '批量选择会话',
        batchTitleEmpty: '批量选择',
        batchTitle: '已选 {n} 项',
        batchHintEmpty: '点会话前的复选框进行选择',
        batchHint: '仅删除所选会话 · 不可恢复',
        batchSelectAll: '全选当前',
        batchDeselectAll: '取消全选',
        batchSelectAllTitle: '选择当前列表中显示的 {n} 个可删会话',
        batchSelectAllDisabled: '当前没有可选的会话',
        batchClear: '取消选择',
        batchDelete: '删除 {n} 项',
        batchDeleteEmpty: '删除所选',
        batchExit: '退出批量选择',
        batchRailTitle: '已选 {n} 项，点击退出批量选择',
        batchSelectRow: '选择会话：{title}',
        batchConfirmTitle: '删除所选的 {n} 个会话？',
        batchConfirmDesc: '将永久删除以下 {n} 个会话及其本地数据，删除后无法恢复。',
        batchConfirmOpenNote: '其中包含当前正在查看的会话；删除完成后会自动新建一个会话。',
        batchConfirmMore: '还有 {n} 个会话未显示',
        batchProgress: '正在删除 {done}/{total}…',
        batchWorking: '正在批量删除…',
        batchFailureTitle: '已删除 {ok} 个，{failed} 个未完成',
        batchFailureDesc: '未完成的原因见下方：运行中的请等它结束后再试；已从列表移除但有残留的，稍后再删一次就能清掉。',
        batchDone: '已删除 {n} 个会话',
        batchDismiss: '知道了',
        batchBlockedTitle: '有 {n} 个会话正在运行，整批未执行',
        batchBlockedDesc: '一个都没删。运行中的会话仍保持选中，等它们结束或先取消勾选再试。',
        batchPrecheckTitle: '删除前预检没通过，整批未执行',
        untitledSession: '未命名会话',
      },
      en: {
        menu: 'Delete session',
        menuBusy: 'Session is running; deletion unavailable',
        confirmTitle: 'Delete this session?',
        confirmDesc: 'This permanently deletes “{title}” — its chat history and local data. It cannot be undone.',
        confirmNote: 'A running session cannot be deleted (its menu row greys out).\nDeleting the session you are viewing is fine: the view moves to a fresh session in the same workspace.\nIf a full delete is not possible, it is hidden and you are told right away.',
        confirmBusy: 'The session still has work in progress and cannot be deleted.',
        confirmAction: 'Delete permanently',
        cancel: 'Cancel',
        deleting: 'Deleting…',
        done: 'Session deleted',
        doneUnloaded: 'Session deleted: the data is gone and it will not come back in the list',
        doneSegmentStale: 'Session deleted, but its segment store cleanup did not finish: {detail} (it may reappear after refresh; retry after a restart)',
        donePayloadStale: 'Session removed from the list, but some data files could not be deleted: {detail} (you can retry later)',
        doneLive: 'The data is deleted, but the session itself could not be fully removed this time: it is hidden for now (visible under “show archived”) and disappears for good after a DSH restart',
        doneLiveVisible: 'The data is deleted, but the session could neither be removed nor hidden: it stays in the list — delete it again after a DSH restart (avoid chatting in it meanwhile; that would write it back)',
        failed: 'Delete failed: {message}',
        organizeFooter: 'Organize',
        organizeFooterTitle: 'Organize sessions: batch delete, clean by group',
        groupMenuTrigger: 'Pick by group',
        groupMenuLabel: 'Pick a whole group, or select the sessions shown',
        batchRemoveNote: 'Sessions and group go together: the group itself disappears from the sidebar.',
        batchRemoveSkipped: 'Some sessions were not fully deleted, so the group was kept.',
        cleanupBusyTag: '{n} running',
        cleanupArchivedTag: '{m} hidden',
        cleanupUngrouped: 'Ungrouped',
        cleanupBusyBlocked: '{n} session(s) are running, so the whole batch was cancelled — try again once they finish',
        cleanupPrecheckFailed: 'Pre-flight check failed: {detail} (nothing was deleted; try again later)',
        cleanupPrecheckUnreachable: 'host unreachable',
        cleanupConfirmTitle: 'Delete every session in “{title}”?',
        cleanupConfirmDesc: 'This permanently deletes the {n} session(s) in that workspace and their local data. It cannot be undone.',
        cleanupArchivedNote: 'This also deletes {m} entry(ies) the default view hides (archived / subagent etc.).',
        cleanupActionRemove: 'Clean and remove group',
        cleanupActionRemoveTitle: 'Delete every session in the group ({m} archived) and remove the group',
        cleanupArchivedHint: '{m} archived: Delete N leaves them alone; only Clean and remove group deletes them',
        cleanupRemoveDone: 'Cleaned and removed “{title}”',
        cleanupRemoveUnavailable: 'This DSH build cannot unregister a workspace; the sessions were cleaned.',
        cleanupRemoveFailed: 'Sessions were cleaned, but removing the group failed: {message}',
        batchPanelLabel: 'Batch select sessions',
        batchTitleEmpty: 'Select sessions',
        batchTitle: '{n} selected',
        batchHintEmpty: 'Tick the box before a session',
        batchHint: 'Deletes only the selected sessions · no undo',
        batchSelectAll: 'Select shown',
        batchDeselectAll: 'Deselect shown',
        batchSelectAllTitle: 'Select the {n} deletable sessions currently shown in the sidebar',
        batchSelectAllDisabled: 'No selectable session is currently shown',
        batchClear: 'Deselect',
        batchDelete: 'Delete {n}',
        batchDeleteEmpty: 'Delete selected',
        batchExit: 'Exit batch selection',
        batchRailTitle: '{n} selected; click to exit batch selection',
        batchSelectRow: 'Select session: {title}',
        batchConfirmTitle: 'Delete the {n} selected sessions?',
        batchConfirmDesc: 'This permanently deletes these {n} sessions and their local data. It cannot be undone.',
        batchConfirmOpenNote: 'This includes the session you are viewing; a fresh session opens after the delete finishes.',
        batchConfirmMore: 'and {n} more',
        batchProgress: 'Deleting {done}/{total}…',
        batchWorking: 'Deleting selected sessions…',
        batchFailureTitle: 'Deleted {ok}, {failed} not completed',
        batchFailureDesc: 'Reasons are listed below: wait for running sessions to finish; sessions removed from the list with leftover files can be deleted again later.',
        batchDone: 'Deleted {n} session(s)',
        batchDismiss: 'Done',
        batchBlockedTitle: '{n} session(s) are running, so nothing was deleted',
        batchBlockedDesc: 'Nothing was deleted. The running sessions stay selected — wait for them to finish or untick them first.',
        batchPrecheckTitle: 'Pre-flight check failed, nothing was deleted',
        untitledSession: 'Untitled session',
      },
    }

    const STYLE_ID = 'dsh-session-clean-style'

    function ensureStyles() {
      if (document.getElementById(STYLE_ID)) return
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = `
.dsh-sd-overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.45); }
.dsh-sd-dialog { width: min(440px, calc(100vw - 48px)); border-radius: 12px; border: .5px solid var(--dsw-alias-border-l2, #333); background: var(--dsw-alias-bg-layer-2, #1f1f1f); color: var(--dsw-alias-label-primary, #eee); padding: 18px; box-shadow: 0 12px 40px rgba(0,0,0,.4); }
.dsh-sd-menu-item { appearance: none; -webkit-appearance: none; box-sizing: border-box; display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; margin: 0; padding: 6px 8px; border: 0; border-radius: var(--dsw-radius-md, 8px); background: transparent; color: var(--dsw-alias-label-primary, #eee); font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; }
.dsh-sd-menu-item[data-danger="true"] { color: var(--dsw-alias-state-error-primary, #f85149); }
.dsh-sd-menu-item:hover:not(:disabled):not([aria-disabled="true"]) { background: var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,.06)); }
.dsh-sd-menu-item[data-danger="true"]:hover:not(:disabled):not([aria-disabled="true"]) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(248,81,73,.12)); }
.dsh-sd-menu-item:focus-visible:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,.06)); outline: none; }
.dsh-sd-menu-item[data-danger="true"]:focus-visible:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(248,81,73,.12)); }
.dsh-sd-menu-item[aria-disabled="true"], .dsh-sd-menu-item:disabled { opacity: .4; cursor: not-allowed; }
.dsh-sd-menu-item-icon { display: inline-flex; flex: none; width: 14px; height: 14px; align-items: center; justify-content: center; color: inherit; }
.dsh-sd-menu-item-icon svg { width: 14px; height: 14px; }
.dsh-sd-menu-item-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-title { margin: 0 0 8px; font-size: 18px; font-weight: 600; }
.dsh-sd-desc { margin: 0 0 14px; font-size: 15.5px; line-height: 23px; color: var(--dsw-alias-label-secondary, #aaa); word-break: break-all; }
.dsh-sd-note { margin: -6px 0 14px; font-size: 15px; line-height: 21px; color: var(--dsw-alias-label-secondary, #999); white-space: pre-line; }
.dsh-sd-warn { margin: 0 0 14px; font-size: 15.5px; color: var(--dsw-alias-state-error-primary, #f85149); }
.dsh-sd-footer { display: flex; justify-content: flex-end; gap: 8px; }
.dsh-sd-btn { padding: 7px 16px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l2, #444); background: transparent; color: inherit; font: inherit; font-size: 15.5px; cursor: pointer; }
.dsh-sd-btn:disabled { opacity: .55; cursor: default; }
.dsh-sd-btn[data-danger="true"] { border-color: transparent; background: var(--dsw-alias-state-error-primary, #d1242f); color: #fff; }
.dsh-sd-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 10000; padding: 10px 18px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, #1f1f1f); border: .5px solid var(--dsw-alias-border-l2, #333); color: var(--dsw-alias-label-primary, #eee); font-size: 15.5px; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
.dsh-sd-toast[data-ok="false"] { color: var(--dsw-alias-state-error-primary, #f85149); }
.dsh-sd-foot { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 10px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary, #bbb); font: inherit; font-size: 14.5px; cursor: pointer; }
.dsh-sd-foot:hover { background: var(--dsw-alias-bg-layer-1, #2a2a2a); color: var(--dsw-alias-label-primary, #eee); }

/* Multi-select: a compact command panel inside the sidebar footer, never over
   the conversation composer. Rows get a native-feeling squircle checkbox and
   a quiet danger tint; the destructive action stays the only saturated color. */
.dsh-sd-select-panel { box-sizing: border-box; width: 100%; display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--dsw-alias-border-l2, #3a3a3a); border-radius: 13px; background: var(--dsw-alias-bg-layer-1, #242424); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #242424) 84%, transparent); box-shadow: 0 6px 20px rgba(0,0,0,.16), inset 0 1px 0 rgba(255,255,255,.05); animation: dsh-sd-select-panel-in .18s var(--ds-ease-in-out, cubic-bezier(.2,.8,.2,1)); }
@keyframes dsh-sd-select-panel-in { from { opacity: 0; transform: translateY(5px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
.dsh-sd-select-head { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-sd-select-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-label-caption, #777); transition: background-color .16s, box-shadow .16s; }
.dsh-sd-select-panel[data-selected="true"] .dsh-sd-select-dot { background: var(--dsw-alias-state-error-primary, #e5484d); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 16%, transparent); }
.dsh-sd-select-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary, #eee); font-size: 12.5px; font-weight: 650; line-height: 18px; font-variant-numeric: tabular-nums; }
.dsh-sd-select-exit { flex: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; background: transparent; color: var(--dsw-alias-label-tertiary, #999); cursor: pointer; }
.dsh-sd-select-exit:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,.06)); color: var(--dsw-alias-label-primary, #eee); }
.dsh-sd-select-hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary, #888); font-size: 11px; line-height: 15px; }
.dsh-sd-select-row { display: flex; gap: 4px; min-width: 0; }
.dsh-sd-select-mini { flex: 1; min-width: 0; height: 27px; padding: 0 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: .5px solid var(--dsw-alias-border-l3, #444); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary, #bbb); font: inherit; font-size: 11.5px; line-height: 26px; cursor: pointer; }
.dsh-sd-select-mini:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,.06)); border-color: var(--dsw-alias-border-l4, #555); color: var(--dsw-alias-label-primary, #eee); }
.dsh-sd-select-mini:disabled { opacity: .4; cursor: default; }
.dsh-sd-select-delete { box-sizing: border-box; width: 100%; height: 33px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; overflow: hidden; border: 0; border-radius: 9px; background: var(--dsw-alias-state-error-primary, #d1242f); color: #fff; font: inherit; font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; box-shadow: 0 4px 12px color-mix(in srgb, var(--dsw-alias-state-error-primary, #d1242f) 28%, transparent), inset 0 1px 0 rgba(255,255,255,.16); transition: filter .12s, transform .12s; }
.dsh-sd-select-delete:hover:not(:disabled) { filter: brightness(1.08); }
.dsh-sd-select-delete:active:not(:disabled) { transform: translateY(1px); }
.dsh-sd-select-delete:disabled { opacity: .38; cursor: default; box-shadow: none; }
.dsh-sd-select-delete[data-empty="true"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d1242f) 16%, transparent); color: var(--dsw-alias-state-error-primary, #e5484d); box-shadow: none; }
.dsh-sd-select-exit:focus-visible, .dsh-sd-select-mini:focus-visible, .dsh-sd-select-delete:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #6aa7ff)); outline-offset: 2px; }
.dsh-sd-rail-badge { position: absolute; top: -4px; right: -4px; min-width: 15px; height: 15px; padding: 0 4px; border-radius: 999px; background: var(--dsw-alias-state-error-primary, #e5484d); color: #fff; font-size: 9px; font-weight: 700; line-height: 15px; text-align: center; font-variant-numeric: tabular-nums; box-shadow: 0 0 0 2px var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-1, #222)); }
.dsh-sd-foot-batch { position: relative; }
.dsh-sd-footer-group { display: flex; align-items: center; gap: 2px; min-width: 0; width: auto; }
.dsh-sd-footer-group[data-wide="true"][data-selecting="true"] { width: 100%; }
.dsh-sd-foot { min-height: 32px; padding: 6px 7px; gap: 5px; font-size: 13px; white-space: nowrap; }
.dsh-sd-foot[data-active="true"] { color: var(--dsw-alias-state-error-primary, #e5484d); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 10%, transparent); }
.dsh-sd-foot[data-active="true"]:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 14%, transparent); color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-sd-foot-icon { display: inline-flex; flex: none; align-items: center; justify-content: center; }
.dsh-sd-check { appearance: none; -webkit-appearance: none; box-sizing: border-box; flex: none; width: 16px; height: 16px; margin: 0; padding: 0; border: 1.5px solid var(--dsw-alias-border-l4, #6b6b6b); border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; background: transparent; color: #fff; cursor: pointer; vertical-align: middle; transition: background-color .15s, border-color .15s, box-shadow .15s, transform .12s; }
.dsh-sd-check:hover { border-color: var(--dsw-alias-state-error-primary, #e5484d); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 10%, transparent); }
.dsh-sd-check:active { transform: scale(.93); }
.dsh-sd-check[data-checked="true"] { border-color: var(--dsw-alias-state-error-primary, #e5484d); background: var(--dsw-alias-state-error-primary, #e5484d); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 17%, transparent); }
.dsh-sd-check:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #6aa7ff)); outline-offset: 2px; }
.dsh-sd-check svg { display: block; width: 11px; height: 11px; opacity: 0; transform: scale(.6); transition: opacity .12s ease, transform .16s cubic-bezier(.2,.9,.3,1.4); }
.dsh-sd-check[data-checked="true"] svg { opacity: 1; transform: scale(1); }
[role="treeitem"]:has(.dsh-sd-check[data-checked="true"]) { background-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 9%, transparent); }
[role="treeitem"]:has(.dsh-sd-check[data-checked="true"]):hover { background-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 13%, var(--dsw-alias-interactive-bg-hover, transparent)); }
/* Group picker inside the selection panel: a small menu that opens upward
   from the "select" trigger, positioned fixed so a clipping ancestor in the
   sidebar can never cut it off. */
.dsh-sd-select-menu-wrap { position: relative; flex: 1; min-width: 0; display: flex; }
.dsh-sd-select-menu-wrap > .dsh-sd-select-mini { flex: 1; display: flex; align-items: center; justify-content: space-between; }
.dsh-sd-select-caret { display: inline-block; flex: none; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 4px solid currentColor; opacity: .7; }
.dsh-sd-select-menu { position: fixed; box-sizing: border-box; max-height: min(340px, 55vh); overflow: auto; padding: 4px; border: .5px solid var(--dsw-alias-border-l2, #3a3a3a); border-radius: 10px; background: var(--dsw-alias-bg-layer-2, #1f1f1f); color: var(--dsw-alias-label-primary, #eee); box-shadow: 0 8px 24px rgba(0,0,0,.35); z-index: 10030; animation: dsh-sd-select-panel-in .14s var(--ds-ease-in-out, cubic-bezier(.2,.8,.2,1)); }
.dsh-sd-select-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 30px; margin: 0; padding: 5px 8px; border: 0; border-radius: 7px; background: transparent; color: inherit; font: inherit; font-size: 12.5px; line-height: 18px; text-align: left; cursor: pointer; }
.dsh-sd-select-menu-item:hover:not(:disabled), .dsh-sd-select-menu-item:focus-visible:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,.06)); outline: none; }
.dsh-sd-select-menu-item:disabled { opacity: .4; cursor: default; }
.dsh-sd-select-menu-item[data-on="true"] { color: var(--dsw-alias-state-error-primary, #e5484d); }
.dsh-sd-select-menu-item-main { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-select-menu-item-meta { flex: none; max-width: 48%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary, #888); font-size: 11px; font-variant-numeric: tabular-nums; }
.dsh-sd-select-menu-item[data-on="true"] .dsh-sd-select-menu-item-meta { color: inherit; }
.dsh-sd-select-menu-sep { height: 1px; margin: 4px 6px; background: var(--dsw-alias-border-l2, #333); }
.dsh-sd-select-menu-empty { padding: 8px; color: var(--dsw-alias-label-tertiary, #888); font-size: 11.5px; }
.dsh-sd-select-remove { box-sizing: border-box; width: 100%; height: 30px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; overflow: hidden; border: .5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 55%, transparent); border-radius: 9px; background: transparent; color: var(--dsw-alias-state-error-primary, #e5484d); font: inherit; font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: background-color .12s; }
.dsh-sd-select-remove:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 10%, transparent); }
.dsh-sd-select-remove:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #6aa7ff)); outline-offset: 2px; }
.dsh-sd-batch-overlay { z-index: 10020; }
.dsh-sd-batch-list { list-style: none; max-height: 210px; margin: 0 0 14px; padding: 0; overflow: auto; border: .5px solid var(--dsw-alias-border-l2, #333); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #242424) 52%, transparent); }
.dsh-sd-batch-item { box-sizing: border-box; display: flex; align-items: center; gap: 8px; min-height: 34px; padding: 6px 10px; border-bottom: .5px solid var(--dsw-alias-border-l1, #333); font-size: 13px; }
.dsh-sd-batch-item:last-child { border-bottom: 0; }
.dsh-sd-batch-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-error-primary, #e5484d); opacity: .85; }
.dsh-sd-batch-item-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary, #eee); }
.dsh-sd-batch-item-meta { flex: none; max-width: 38%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary, #888); font-size: 11.5px; }
.dsh-sd-batch-more { padding: 7px 10px; color: var(--dsw-alias-label-secondary, #999); font-size: 12px; }
.dsh-sd-batch-progress { height: 5px; margin: 4px 0 14px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 14%, transparent); }
.dsh-sd-batch-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--dsw-alias-state-error-primary, #e5484d); transition: width .18s ease; }
.dsh-sd-batch-failures { max-height: 180px; margin: 0 0 14px; overflow: auto; border: .5px solid var(--dsw-alias-border-l2, #333); border-radius: 12px; }
.dsh-sd-batch-failure { padding: 8px 10px; border-bottom: .5px solid var(--dsw-alias-border-l1, #333); font-size: 12.5px; line-height: 18px; }
.dsh-sd-batch-failure:last-child { border-bottom: 0; }
.dsh-sd-batch-failure strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary, #eee); font-weight: 600; }
.dsh-sd-batch-failure span { display: block; margin-top: 2px; color: var(--dsw-alias-state-error-primary, #f85149); font-size: 12px; overflow-wrap: anywhere; }
.dsh-sd-batch-note { margin: -4px 0 14px; color: var(--dsw-alias-label-secondary, #999); font-size: 12px; line-height: 18px; }
@media (prefers-reduced-motion: reduce) { .dsh-sd-select-panel, .dsh-sd-select-menu, .dsh-sd-check, .dsh-sd-check svg, .dsh-sd-select-delete, .dsh-sd-select-remove { animation: none; transition: none; } }
`
      document.head.appendChild(style)
    }

    /**
     * Register one locale namespace and return its translator.
     *
     * The registration rides a keyed effect: re-apply dedupes by id and the
     * returned disposer tears the dictionaries down with the plugin, so an
     * unload/reload cycle re-registers cleanly. The narrow catch only
     * swallows the "already has locale" owner clash (concurrent double
     * load); every other error still throws.
     * @param {object} ctx - the client plugin context.
     * @returns {(key: string, params?: object) => string} the translator.
     */
    function bindLocale(ctx) {
      ctx.effect(() => {
        try {
          return ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en })
        } catch (error) {
          if (!String(error?.message).includes('already has locale')) throw error
        }
      }, 'dsh-session-clean: locale')
      return ctx.locale.bind(NS)
    }

    /**
     * A `200 / ok:true` delete is not always a complete one: the Host takes
     * the session out of the list first and reports in the body what it could
     * not erase. Name the first degradation in the same words everywhere
     * (single delete, batch delete, workspace cleanup) so none of them counts
     * such a delete as clean.
     * @param {object} payload - `/delete` response body.
     * @returns {{ key: string, detail: string } | null} toast key and detail, or null when nothing degraded.
     */
    function degradedDeleteOutcome(payload) {
      if (payload?.segmentStore?.ok === false) {
        return { key: 'doneSegmentStale', detail: payload?.segmentStore?.detail ?? '' }
      }
      if (payload?.payload?.ok === false) {
        return { key: 'donePayloadStale', detail: payload?.payload?.detail ?? '' }
      }
      if (payload?.live === true) return { key: payload?.hidden === true ? 'doneLive' : 'doneLiveVisible', detail: '' }
     return null
    }

    /* ------------------------------------------------------------------ *
     * Module-level request store: the menu row files a delete request here,
     * the shell.overlay occupant renders it. Outliving the menu is the
     * whole point.
     * ------------------------------------------------------------------ */

    /**
     * @typedef {{ sessionId: string, displayTitle: string, workspaceId?: string, wasOpen: boolean }} DeleteRequest
     */

    /** @type {DeleteRequest | null} */
    let pendingRequest = null
    const pendingListeners = new Set()

    /**
     * File one delete request. `workspaceId`/`wasOpen` are captured by the row
     * BEFORE the Host deletes: once the session is unloaded the main-view
     * retain count is gone, so the "was it the open one?" answer has to be
     * read on the way in, not after.
     * @param {string} sessionId - the session to delete.
     * @param {string} displayTitle - row title for the dialog.
     * @param {{ workspaceId?: string, wasOpen: boolean }} capture - pre-delete facts.
     */
    function requestDelete(sessionId, displayTitle, capture) {
      pendingRequest = { sessionId, displayTitle, ...capture }
      for (const listener of pendingListeners) listener()
    }

    function settleRequest() {
      pendingRequest = null
      for (const listener of pendingListeners) listener()
    }

    function usePendingRequest() {
      const [request, setRequest] = React.useState(pendingRequest)
      React.useEffect(() => {
        const listener = () => setRequest(pendingRequest)
        pendingListeners.add(listener)
        return () => pendingListeners.delete(listener)
      }, [])
      return request
    }

    /**
     * The native menu row's trash glyph, copied from the shipped
     * `trash-outline` artwork. Menu icons are line icons: a filled glyph here
     * would sit visibly heavier than pin / rename / fork / archive.
     * @returns the 16px-viewBox outline glyph.
     */
    function TrashIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1,
        'aria-hidden': true,
        style: { flex: 'none' },
      },
        h('path', { d: 'M1.28149 3.88831H14.7187' }),
        h('path', { d: 'M5.41602 3.88833V2.47962C5.41602 2.29282 5.52492 2.11366 5.71876 1.98157C5.9126 1.84948 6.17551 1.77527 6.44964 1.77527H9.55053C9.82466 1.77527 10.0876 1.84948 10.2814 1.98157C10.4753 2.11366 10.5842 2.29282 10.5842 2.47962V3.88833' }),
        h('path', { d: 'M2.57349 3.88831L3.19366 13.2943C3.21937 13.5502 3.33952 13.7872 3.53065 13.9593C3.72178 14.1313 3.97016 14.2259 4.22729 14.2246H11.7728C12.0299 14.2259 12.2783 14.1313 12.4694 13.9593C12.6605 13.7872 12.7807 13.5502 12.8064 13.2943L13.4266 3.88831' }),
        h('path', { d: 'M6.44946 6.98926V11.1238' }),
        h('path', { d: 'M9.55054 6.98926V11.1238' }),
      )
    }

    /**
     * The menu row: "Delete session" at order 500, shown for every session —
     * running sessions get a disabled row, archived rows stay deletable.
     * It only files a request; the dialog lives in the shell overlay.
     */
    function DeleteSessionMenuItem({ sessionId, displayTitle, useMenuOpenState, useSessionStatus, useWorkspaces, ctx, t }) {
      const [, setMenuOpen] = useMenuOpenState()
      const status = useSessionStatus((snapshot) =>
        snapshot instanceof Map ? snapshot.get(sessionId) : snapshot?.[sessionId],
      )
      const busy =
        status?.running === true ||
        (status?.pendingInteraction !== undefined && status?.pendingInteraction !== null)
      // Owning workspace, so the post-delete jump lands in the same group.
      const workspaceId = typeof useWorkspaces === 'function'
        ? useWorkspaces((state) => {
          const items = Array.isArray(state?.items) ? state.items : []
          return items.find((workspace) => (workspace?.sessionIds ?? []).includes(sessionId))?.workspaceId
        })
        : undefined

      /** @returns {boolean} whether the main view currently shows this session. */
      const isMainViewOpen = () => {
        try {
          const sessions = ctx?.get?.('sessions')
          const info = sessions?.retainInfo?.(sessionId)?.getSnapshot?.()
          return (info?.retainedBy?.mainView ?? 0) > 0
        } catch {
          return false
        }
      }

      return h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'dsh-sd-menu-item',
        'data-danger': 'true',
        'aria-disabled': busy ? 'true' : undefined,
        title: busy ? t('menuBusy') : undefined,
        onClick: () => {
          if (busy) return
          setMenuOpen(false)
          requestDelete(sessionId, displayTitle, { workspaceId, wasOpen: isMainViewOpen() })
        },
      },
        h('span', { className: 'dsh-sd-menu-item-icon', 'aria-hidden': 'true' }, h(TrashIcon)),
        h('span', { className: 'dsh-sd-menu-item-label' }, busy ? t('menuBusy') : t('menu')),
      )
    }

    /**
     * The shell.overlay occupant: nothing while no request is pending, then
     * one confirm dialog per request plus the result toast. Survives the
     * menu closing because this seat is frame-wide.
     */
    function DeleteSessionOverlay({ t, ctx }) {
      const request = usePendingRequest()
      const [deleting, setDeleting] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [toast, setToast] = React.useState(null)

      React.useEffect(() => {
        if (toast === null) return
        const timer = window.setTimeout(() => setToast(null), 3200)
        return () => window.clearTimeout(timer)
      }, [toast])

      // A fresh request opens with clean in-flight/error state.
      React.useEffect(() => {
        setError(null)
        setDeleting(false)
      }, [request?.sessionId])

      /**
       * Leave the dead conversation: if the session that was just deleted is
       * the one the main view was showing, start a fresh session in the same
       * workspace so the user is not left staring at a removed transcript.
       * Best effort only — a missing/failing uiWorkspace must never turn a
       * successful delete into a reported failure.
       * @param {string | undefined} workspaceId - owning workspace, when known.
       */
      const leaveDeletedConversation = (workspaceId) => {
        try {
          const uiWorkspace = ctx?.get?.('uiWorkspace')
          if (typeof uiWorkspace?.startSession !== 'function') return
          if (typeof workspaceId === 'string' && workspaceId !== '') uiWorkspace.startSession(workspaceId)
          else uiWorkspace.startSession()
        } catch {
          // Navigation is a convenience; the delete already succeeded.
        }
      }

      const callDelete = async (sessionId) => {
        setDeleting(true)
        setError(null)
        const wasOpen = pendingRequest?.wasOpen === true
        const workspaceId = pendingRequest?.workspaceId
        try {
          const response = await fetch('/_dsh-session-clean/delete', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          })
          const payload = await response.json().catch(() => ({}))
          if (!response.ok || payload?.ok !== true) {
            throw new Error(payload?.error ?? `HTTP ${response.status}`)
          }
          // Honest outcomes, never one blanket "deleted": the Host unloaded
          // the session for real / it stayed resident and was only hidden
          // (degraded probe) / it was already cold / the Segment store or some
          // payload files stayed behind (reported in the body).
          const unloaded = payload?.unloaded === true
          const stillLive = payload?.live === true
          const degraded = degradedDeleteOutcome(payload)
          setToast(t(degraded?.key ?? (unloaded ? 'doneUnloaded' : stillLive ? 'doneLive' : 'done'),
            { detail: degraded?.detail ?? '' }))
          settleRequest()
          // Re-pull the session baseline: a *cold* delete leaves no unload
          // event behind, so without this the dead row lingers in the client
          // list (and drops into "ungrouped" once its registry slot is gone).
          // `sessions.refresh()` is the controller's single-flight
          // `session.list` pull; a failure here must not fail the delete.
          try {
            const sessions = ctx?.get?.('sessions')
            const refreshed = sessions?.refresh?.()
            if (refreshed && typeof refreshed.catch === 'function') refreshed.catch(() => {})
          } catch {
            // Refresh is a convenience; the delete already succeeded.
          }
          // Only when the main view was actually showing the deleted session
          // AND the row is really gone (a "hidden for now" session stays open).
          if (wasOpen && !stillLive) window.setTimeout(() => leaveDeletedConversation(workspaceId), 0)
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
        } finally {
          setDeleting(false)
        }
      }

      return h(React.Fragment, null,
        request !== null && h('div', { className: 'dsh-sd-overlay', role: 'presentation' },
          h('div', { className: 'dsh-sd-dialog', role: 'dialog', 'aria-modal': true, 'aria-label': t('confirmTitle') },
            h('h2', { className: 'dsh-sd-title' }, t('confirmTitle')),
            h('p', { className: 'dsh-sd-desc' },
              t('confirmDesc', { title: request.displayTitle || request.sessionId })),
            h('p', { className: 'dsh-sd-note' }, t('confirmNote')),
            error !== null && h('p', { className: 'dsh-sd-warn' }, t('failed', { message: error })),
            h('div', { className: 'dsh-sd-footer' },
              h('button', {
                type: 'button', className: 'dsh-sd-btn', disabled: deleting,
                onClick: () => { if (!deleting) settleRequest() },
              }, t('cancel')),
              h('button', {
                type: 'button', className: 'dsh-sd-btn', 'data-danger': true,
                disabled: deleting,
                onClick: () => { void callDelete(request.sessionId) },
              }, deleting ? t('deleting') : t('confirmAction')),
            ),
          ),
        ),
        toast !== null && h('div', { className: 'dsh-sd-toast' }, toast),
      )
    }

    /* ------------------------------------------------------------------ *
     * Multi-select batch delete.
     *
     * The footer action is the only sidebar seat that receives the session /
     * workspace / status hooks, so it publishes an address book into this
     * tiny module store. Row checkboxes read only their own primitive state
     * through `useSyncExternalStore`; the footer panel renders count and
     * actions; the confirm dialog lives in the frame-wide overlay so closing
     * or collapsing anything in the sidebar cannot unmount it.
     * ------------------------------------------------------------------ */

    const selectionStore = (() => {
      const listeners = new Set()
      // Only ticked rows live here. A group pick selects what the list can tick;
      // archived and blank members never enter the selection — Clean and remove
      // group takes them as extras instead, so a plain batch deletes exactly N.
      const selected = new Set()
      const visibleRows = new Set()
      let active = false
      let directory = new Map()
      /** @type {Array<{workspaceId: string, title: string, sessionIds: string[]}>} the live workspace registry. */
      let groups = []
      let snapshot = Object.freeze({
        active: false,
        selectedIds: [],
        selectedItems: [],
        visibleSelectableCount: 0,
        allVisibleSelected: false,
        canSelectVisible: false,
        wholeGroup: null,
        groupMenu: [],
      })

      const entryOf = (sessionId) => directory.get(sessionId)
      const isSelectable = (sessionId) => entryOf(sessionId)?.selectable === true
      /**
       * Members a group pick never ticks but a clean-and-remove must take along:
       * archived and untouched blank sessions. Left behind, they would spill into
       * Ungrouped the moment the group is unregistered.
       * @param {string} workspaceId - the group.
       * @returns {Array<{id: string, title: string, workspaceId: string, workspaceTitle: string, archived: boolean}>}
       */
      const groupExtras = (workspaceId) => {
        const extras = []
        for (const [id, entry] of directory) {
          if (entry.workspaceId !== workspaceId || entry.carryable !== true || entry.busy === true) continue
          extras.push({
            id,
            title: entry.title || id,
            workspaceId: entry.workspaceId || '',
            workspaceTitle: entry.workspaceTitle || '',
            archived: entry.archived === true,
          })
        }
        return extras
      }
      const selectableVisible = () => [...visibleRows].filter(isSelectable)
      const notify = () => {
        for (const listener of [...listeners]) listener()
      }
      /**
       * One menu entry: what a group offers, what is already picked.
       * @param {string} workspaceId - the group ('' for the Ungrouped bucket).
       * @param {string} title - display title.
       * @param {string[]} sessionIds - the group's members.
       */
      const describeGroup = (workspaceId, title, sessionIds) => {
        let count = 0
        let archived = 0
        let busy = 0
        let allSelected = true
        for (const sessionId of sessionIds) {
          const entry = entryOf(sessionId)
          if (entry === undefined) continue
          if (entry.busy === true) { busy += 1; continue }
          // A group pick offers what a row can tick; archived members are only named.
          if (entry.carryable === true) {
            if (entry.archived === true) archived += 1
            continue
          }
          if (!isSelectable(sessionId)) continue
          count += 1
          if (!selected.has(sessionId)) allSelected = false
        }
        return { workspaceId, title, ids: [...sessionIds], count, archived, busy, allSelected: count > 0 && allSelected }
      }
      /**
       * The one group whose tickable sessions are exactly the selection.
       * Archived and blank members are not part of the test; a clean-and-remove
       * takes them as extras. A busy member disqualifies the group: removing it
       * would spill that session into Ungrouped while the toast claims a thorough clean.
       * @returns {{workspaceId: string, title: string, extras: number, hidden: number} | null}
       */
      const wholeGroupMatch = () => {
        if (selected.size === 0) return null
        for (const group of groups) {
          let fits = true
          for (const sessionId of selected) {
            if (entryOf(sessionId)?.workspaceId !== group.workspaceId) { fits = false; break }
          }
          if (!fits) continue
          for (const sessionId of group.sessionIds) {
            const entry = entryOf(sessionId)
            if (entry === undefined) continue
            if (entry.busy === true || (entry.selectable === true && !selected.has(sessionId))) { fits = false; break }
          }
          if (fits) {
            const extras = groupExtras(group.workspaceId)
            return {
              workspaceId: group.workspaceId,
              title: group.title,
              extras: extras.length,
              hidden: extras.filter((extra) => extra.archived).length,
            }
          }
        }
        return null
      }
      const rebuild = () => {
        const visibleIds = selectableVisible()
        const selectedItems = [...selected].map((id) => {
          const item = entryOf(id)
          return {
            id,
            title: item?.title || id,
            workspaceId: item?.workspaceId || '',
            workspaceTitle: item?.workspaceTitle || '',
          }
        })
        const ungroupedIds = [...directory.values()]
          .filter((entry) => entry.workspaceId === '' && isSelectable(entry.id))
          .map((entry) => entry.id)
        const groupMenu = [
          ...groups.map((group) => describeGroup(group.workspaceId, group.title, group.sessionIds)),
          describeGroup('', '', ungroupedIds),
        ].filter((group) => group.count + group.busy > 0)
        snapshot = {
          active,
          selectedIds: [...selected],
          selectedItems,
          visibleSelectableCount: visibleIds.length,
          allVisibleSelected: visibleIds.length > 0 && visibleIds.every((id) => selected.has(id)),
          canSelectVisible: visibleIds.length > 0,
          wholeGroup: wholeGroupMatch(),
          groupMenu,
        }
        notify()
      }
      const pruneSelected = () => {
        let changed = false
        for (const sessionId of [...selected]) {
          const entry = entryOf(sessionId)
          if (entry === undefined) {
            selected.delete(sessionId)
            changed = true
            continue
          }
          if (entry.selectable !== true) {
            selected.delete(sessionId)
            changed = true
          }
        }
        return changed
      }

      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        getSnapshot() {
          return snapshot
        },
        isActive() {
          return active
        },
        rowState(sessionId) {
          if (!active) return 'hidden'
          return selected.has(sessionId) ? 'on' : 'off'
        },
        getTitle(sessionId) {
          return entryOf(sessionId)?.title ?? ''
        },
        isSelectable(sessionId) {
          return isSelectable(sessionId)
        },
        /**
         * @param {Array<{id: string, title?: string, workspaceId?: string, workspaceTitle?: string, selectable: boolean, hidden?: boolean, busy?: boolean}>} entries
         * @param {Array<{workspaceId: string, title?: string, sessionIds?: string[]}>} [nextGroups]
         */
        setDirectory(entries, nextGroups) {
          const next = new Map()
          for (const entry of entries) {
            if (entry && typeof entry.id === 'string') next.set(entry.id, entry)
          }
          const normalizedGroups = (Array.isArray(nextGroups) ? nextGroups : []).map((group) => ({
            workspaceId: group.workspaceId,
            title: group.title || '',
            sessionIds: [...(group.sessionIds ?? [])],
          }))
          let changed = next.size !== directory.size || normalizedGroups.length !== groups.length
          if (!changed) {
            for (const [id, entry] of next) {
              const prior = directory.get(id)
              if (!prior
                || prior.title !== entry.title
                || prior.workspaceId !== entry.workspaceId
                || prior.workspaceTitle !== entry.workspaceTitle
                || prior.selectable !== entry.selectable
                || prior.carryable !== entry.carryable
                || prior.archived !== entry.archived
                || prior.busy !== entry.busy) {
                changed = true
                break
              }
            }
          }
          if (!changed) {
            for (let index = 0; index < groups.length; index += 1) {
              const prior = groups[index]
              const candidate = normalizedGroups[index]
              if (prior.workspaceId !== candidate.workspaceId
                || prior.title !== candidate.title
                || prior.sessionIds.length !== candidate.sessionIds.length
                || prior.sessionIds.some((id, at) => id !== candidate.sessionIds[at])) {
                changed = true
                break
              }
            }
          }
          directory = next
          groups = normalizedGroups
          const pruned = pruneSelected()
          if (changed || pruned) rebuild()
        },
        setActive(next) {
          if (next === active) return
          active = next
          selected.clear()
          visibleRows.clear()
          rebuild()
        },
        toggle(sessionId) {
          if (!active || !isSelectable(sessionId)) return
          if (selected.has(sessionId)) {
            selected.delete(sessionId)
          } else {
            selected.add(sessionId)
          }
          rebuild()
        },
        /**
         * Select (or drop, when already whole) every member of a group that a
         * row can tick. Archived and blank members stay out of the selection:
         * only Clean and remove group takes them, and its confirmation says so.
         * @param {string[]} sessionIds - the group's members.
         */
        selectGroup(sessionIds) {
          if (!active) return
          const pickable = sessionIds.filter(isSelectable)
          if (pickable.length === 0) return
          const allOn = pickable.every((sessionId) => selected.has(sessionId))
          for (const sessionId of pickable) {
            if (allOn) selected.delete(sessionId)
            else selected.add(sessionId)
          }
          rebuild()
        },
        addVisibleRow(sessionId) {
          if (!active || visibleRows.has(sessionId)) return
          visibleRows.add(sessionId)
          rebuild()
        },
        removeVisibleRow(sessionId) {
          if (!visibleRows.delete(sessionId)) return
          if (active) rebuild()
        },
        toggleVisible() {
          if (!active) return
          const ids = selectableVisible()
          if (ids.length === 0) return
          if (ids.every((id) => selected.has(id))) {
            for (const id of ids) selected.delete(id)
          } else {
            for (const id of ids) selected.add(id)
          }
          rebuild()
        },
        clear() {
          if (selected.size === 0) return
          selected.clear()
          rebuild()
        },
        removeSelected(sessionId) {
          const gone = selected.delete(sessionId)
          if (gone) rebuild()
        },
        /** Groups still registered once one has been removed: where the view lands after a clean-and-remove. */
        workspacesAfter(removedWorkspaceId) {
          return groups.filter((group) => group.workspaceId !== removedWorkspaceId)
        },
        groupExtras(workspaceId) {
          return groupExtras(workspaceId)
        },
        exit() {
          if (!active && selected.size === 0 && visibleRows.size === 0) return
          active = false
          selected.clear()
          visibleRows.clear()
          rebuild()
        },
      }
    })()

    /** One pending batch-confirm request from the sidebar selection panel to the overlay. */
    let batchDeleteRequest = null
    const batchDeleteRequestListeners = new Set()

    /**
     * File one batch request from the sidebar selection panel.
     * @param {{ removeWorkspaceId?: string, removeTitle?: string }} [options] - when the
     *   selection is exactly one group, also unregister that group after a clean run.
     */
    function requestBatchDelete(options = {}) {
      const current = selectionStore.getSnapshot()
      if (!current.active || current.selectedItems.length === 0) return
      const remove = typeof options.removeWorkspaceId === 'string' && options.removeWorkspaceId !== ''
        ? { workspaceId: options.removeWorkspaceId, title: options.removeTitle || '' }
        : null
      // Only a clean-and-remove takes the untickable members along; a plain
      // batch deletes exactly what is ticked.
      const extras = remove === null ? [] : selectionStore.groupExtras(remove.workspaceId)
      batchDeleteRequest = {
        token: Date.now() + Math.random(),
        items: [...current.selectedItems.map((item) => ({ ...item })), ...extras],
        archivedCount: extras.filter((extra) => extra.archived).length,
        remove,
      }
      for (const listener of [...batchDeleteRequestListeners]) listener()
    }
    function settleBatchDeleteRequest() {
      batchDeleteRequest = null
      for (const listener of [...batchDeleteRequestListeners]) listener()
    }

    function useBatchDeleteRequest() {
      const [value, setValue] = React.useState(batchDeleteRequest)
      React.useEffect(() => {
        const listener = () => setValue(batchDeleteRequest)
        batchDeleteRequestListeners.add(listener)
        listener()
        return () => { batchDeleteRequestListeners.delete(listener) }
      }, [])
      return value
    }

    /** Small checklist glyph for the "select" footer action. */
    function BatchIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, style: { flex: 'none' },
      },
        h('path', {
          d: 'M1.8 4.3l1.2 1.3 2.1-2.4M1.8 9.2l1.2 1.3 2.1-2.4M7.6 4.1h6.2M7.6 9h6.2',
          stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        }))
    }

    /** Close glyph for the compact sidebar selection header. */
    function CloseIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none',
        'aria-hidden': true, style: { flex: 'none' },
      },
        h('path', {
          d: 'M3.2 3.2l7.6 7.6M10.8 3.2l-7.6 7.6',
          stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round',
        }))
    }

    /**
     * One row's selection control, mounted by the sidebar's idle-row leading
     * seat. Busy / unread / archived rows keep their native state dot instead.
     */
    function RowSelectControl({ sessionId, t }) {
      const state = React.useSyncExternalStore(
        selectionStore.subscribe,
        () => selectionStore.rowState(sessionId),
      )
      const title = React.useSyncExternalStore(
        selectionStore.subscribe,
        () => selectionStore.getTitle(sessionId) || sessionId,
      )
      const visible = state !== 'hidden'

      React.useEffect(() => {
        if (!visible) return undefined
        selectionStore.addVisibleRow(sessionId)
        return () => selectionStore.removeVisibleRow(sessionId)
      }, [visible, sessionId])

      if (!visible) return null
      const label = t('batchSelectRow', { title })
      return h('button', {
        type: 'button',
        className: 'dsh-sd-check',
        role: 'checkbox',
        'aria-checked': state === 'on',
        'aria-label': label,
        title: label,
        'data-checked': state === 'on' ? 'true' : 'false',
        draggable: false,
        onClick: (event) => {
          event.preventDefault()
          event.stopPropagation()
          selectionStore.toggle(sessionId)
        },
        onMouseDown: (event) => { event.stopPropagation() },
        onPointerDown: (event) => { event.stopPropagation() },
        onDragStart: (event) => { event.preventDefault(); event.stopPropagation() },
      }, h('svg', { viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M3.1 7.3 5.8 10 10.9 4.2',
          stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round',
        })))
    }

    /**
     * Group picker behind the select trigger: the sessions currently shown,
     * then one row per group (and Ungrouped) with its deletable / hidden /
     * running counts. Picking a group toggles its whole deletable set;
     * archived members ride along even though no row shows a box for them.
     * The menu is positioned fixed from the trigger's rect so a clipping
     * ancestor in the sidebar can never cut it off.
     */
    function GroupSelectMenu({ t }) {
      const selection = React.useSyncExternalStore(
        selectionStore.subscribe,
        selectionStore.getSnapshot,
      )
      const [open, setOpen] = React.useState(false)
      const [anchor, setAnchor] = React.useState(null)
      const triggerRef = React.useRef(null)
      const menuRef = React.useRef(null)

      const close = () => setOpen(false)
      const toggleOpen = () => {
        if (open) { close(); return }
        const rect = triggerRef.current?.getBoundingClientRect?.()
        setAnchor(rect
          ? { left: rect.left, bottom: window.innerHeight - rect.top + 6, width: Math.max(rect.width, 232) }
          : null)
        setOpen(true)
      }

      React.useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          if (menuRef.current && !menuRef.current.contains(event.target)) close()
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          close()
        }
        const onLayoutChange = () => close()
        document.addEventListener('mousedown', onPointerDown, true)
        window.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onLayoutChange)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          window.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onLayoutChange)
        }
      }, [open])

      const shownLabel = selection.allVisibleSelected ? t('batchDeselectAll') : t('batchSelectAll')
      const menuStyle = anchor === null ? undefined : {
        position: 'fixed',
        left: `${anchor.left}px`,
        bottom: `${anchor.bottom}px`,
        minWidth: `${anchor.width}px`,
        maxWidth: 'min(320px, calc(100vw - 16px))',
      }
      const groups = selection.groupMenu
      return h('div', { className: 'dsh-sd-select-menu-wrap' },
        h('button', {
          type: 'button',
          className: 'dsh-sd-select-mini',
          ref: triggerRef,
          title: t('groupMenuLabel'),
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          onClick: toggleOpen,
        },
          h('span', { className: 'dsh-sd-select-menu-item-main' }, t('groupMenuTrigger')),
          h('span', { className: 'dsh-sd-select-caret', 'aria-hidden': 'true' })),
        open && anchor !== null
          ? h('div', {
            className: 'dsh-sd-select-menu',
            role: 'menu',
            'aria-label': t('groupMenuLabel'),
            ref: menuRef,
            style: menuStyle,
          },
            h('button', {
              type: 'button',
              role: 'menuitemcheckbox',
              className: 'dsh-sd-select-menu-item',
              'aria-checked': selection.allVisibleSelected ? 'true' : 'false',
              'data-on': selection.allVisibleSelected ? 'true' : 'false',
              disabled: !selection.canSelectVisible,
              title: selection.canSelectVisible
                ? t('batchSelectAllTitle', { n: selection.visibleSelectableCount })
                : t('batchSelectAllDisabled'),
              onClick: () => { selectionStore.toggleVisible(); close() },
            },
              h('span', { className: 'dsh-sd-select-menu-item-main' }, shownLabel),
              h('span', { className: 'dsh-sd-select-menu-item-meta' }, String(selection.visibleSelectableCount))),
            groups.length > 0 ? h('div', { className: 'dsh-sd-select-menu-sep', 'aria-hidden': 'true' }) : null,
            groups.map((group) => {
              const label = group.workspaceId === '' ? t('cleanupUngrouped') : (group.title || group.workspaceId)
              const meta = [String(group.count)]
              if (group.archived > 0) meta.push(t('cleanupArchivedTag', { m: group.archived }))
              if (group.busy > 0) meta.push(t('cleanupBusyTag', { n: group.busy }))
              return h('button', {
                type: 'button',
                role: 'menuitemcheckbox',
                className: 'dsh-sd-select-menu-item',
                key: group.workspaceId === '' ? '__ungrouped' : group.workspaceId,
                'aria-checked': group.allSelected ? 'true' : 'false',
                'data-on': group.allSelected ? 'true' : 'false',
                disabled: group.count === 0,
                title: group.busy > 0
                  ? t('cleanupBusyBlocked', { n: group.busy })
                  : (group.archived > 0 ? t('cleanupArchivedHint', { m: group.archived }) : undefined),
                onClick: () => { selectionStore.selectGroup(group.ids); close() },
              },
                h('span', { className: 'dsh-sd-select-menu-item-main', title: label }, label),
                h('span', { className: 'dsh-sd-select-menu-item-meta' }, meta.join(' · ')))
            }))
          : null)
    }

    /**
     * Sidebar selection panel. It replaces the footer button while selection
     * mode is active and stays above the workspace list (no overlay over the
     * composer). In rail mode it collapses to one count badge that exits mode.
     */
    function SidebarSelectionPanel({ wide, t }) {
      const selection = React.useSyncExternalStore(
        selectionStore.subscribe,
        selectionStore.getSnapshot,
      )
      if (!selection.active) return null
      const count = selection.selectedIds.length
      const displayCount = count > 99 ? '99+' : String(count)

      if (!wide) {
        const railLabel = t('batchRailTitle', { n: displayCount })
        return h('button', {
          type: 'button',
          className: 'dsh-sd-foot dsh-sd-foot-batch',
          'data-active': 'true',
          title: railLabel,
          'aria-label': railLabel,
          onClick: () => selectionStore.exit(),
        },
          h(BatchIcon),
          h('span', { className: 'dsh-sd-rail-badge' }, displayCount))
      }

      const hint = count > 0 ? t('batchHint') : t('batchHintEmpty')
      const whole = selection.wholeGroup
      return h('div', {
        className: 'dsh-sd-select-panel',
        role: 'region',
        'aria-label': t('batchPanelLabel'),
        'data-selected': count > 0 ? 'true' : 'false',
      },
        h('div', { className: 'dsh-sd-select-head' },
          h('span', { className: 'dsh-sd-select-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dsh-sd-select-title' }, count > 0
            ? t('batchTitle', { n: displayCount })
            : t('batchTitleEmpty')),
          h('button', {
            type: 'button',
            className: 'dsh-sd-select-exit',
            title: t('batchExit'),
            'aria-label': t('batchExit'),
            onClick: () => selectionStore.exit(),
          }, h(CloseIcon))),
        h('div', { className: 'dsh-sd-select-hint' }, hint),
        h('div', { className: 'dsh-sd-select-row' },
          h(GroupSelectMenu, { t }),
          count > 0
            ? h('button', {
              type: 'button',
              className: 'dsh-sd-select-mini',
              style: { flex: 'none' },
              onClick: () => selectionStore.clear(),
            }, t('batchClear'))
            : null),
        h('button', {
          type: 'button',
          className: 'dsh-sd-select-delete',
          disabled: count === 0,
          'data-empty': count === 0 ? 'true' : 'false',
          onClick: () => requestBatchDelete(),
        },
          h(TrashIcon),
          count > 0 ? t('batchDelete', { n: displayCount }) : t('batchDeleteEmpty')),
        whole !== null
          ? h('button', {
            type: 'button',
            className: 'dsh-sd-select-remove',
            title: whole.hidden > 0
              ? `${t('cleanupActionRemoveTitle', { m: whole.hidden })} · ${whole.title || whole.workspaceId}`
              : `${t('cleanupActionRemove')} · ${whole.title || whole.workspaceId}`,
            onClick: () => requestBatchDelete({ removeWorkspaceId: whole.workspaceId, removeTitle: whole.title }),
          }, t('cleanupActionRemove'))
          : null,
      )
    }
    const isMainViewOpen = (ctx, sessionId) => {
      try {
        const sessions = ctx?.get?.('sessions')
        const info = sessions?.retainInfo?.(sessionId)?.getSnapshot?.()
        return (info?.retainedBy?.mainView ?? 0) > 0
      } catch {
        return false
      }
    }

    const refreshSessionsAfterBatch = (ctx) => {
      try {
        const sessions = ctx?.get?.('sessions')
        const refreshed = sessions?.refresh?.()
        if (refreshed && typeof refreshed.catch === 'function') refreshed.catch(() => {})
      } catch {
        // Refresh is a convenience; the deletes already happened.
      }
    }

    const openFreshAfterBatch = (ctx, workspaceId) => {
      try {
        const uiWorkspace = ctx?.get?.('uiWorkspace')
        if (typeof uiWorkspace?.startSession !== 'function') return
        if (typeof workspaceId === 'string' && workspaceId !== '') uiWorkspace.startSession(workspaceId)
        else uiWorkspace.startSession()
      } catch {
        try {
          const uiWorkspace = ctx?.get?.('uiWorkspace')
          if (typeof uiWorkspace?.startSession === 'function') uiWorkspace.startSession()
        } catch {
          // Navigation is best effort; the batch result is already reported.
        }
      }
    }

    /**
     * Unregister a workspace through the shipped `workspaces.delete`, so the
     * sidebar bookkeeping is exactly what the official action would have done.
     * Never throws: the sessions are already gone, so the outcome is a toast.
     * @param {object} ctx - client plugin context.
     * @param {string} workspaceId - the group to remove.
     * @param {string} title - its display title, for the toast.
     * @param {(key: string, params?: object) => string} t - translator.
     * @returns {Promise<{ removed: boolean, toast: string }>} what happened.
     */
    const removeWorkspace = async (ctx, workspaceId, title, t) => {
      try {
        const workspaces = ctx?.get?.('workspaces')
        if (typeof workspaces?.delete !== 'function') return { removed: false, toast: t('cleanupRemoveUnavailable') }
        await workspaces.delete(workspaceId)
        return { removed: true, toast: t('cleanupRemoveDone', { title: title || workspaceId }) }
      } catch (error) {
        return { removed: false, toast: t('cleanupRemoveFailed', { message: error instanceof Error ? error.message : String(error) }) }
      }
    }

    /**
     * Land in the first group still registered after one was removed.
     * `openWorkspace` reuses or creates a blank session there and switches the
     * main view; best effort only.
     * @param {object} ctx - client plugin context.
     * @param {string} removedWorkspaceId - the group that just vanished.
     */
    const openFirstAliveWorkspace = (ctx, removedWorkspaceId) => {
      const first = selectionStore.workspacesAfter(removedWorkspaceId)[0]
      if (first === undefined) return
      try {
        const uiWorkspace = ctx?.get?.('uiWorkspace')
        if (typeof uiWorkspace?.openWorkspace === 'function') uiWorkspace.openWorkspace(first.workspaceId)
      } catch {
        // Navigation is best effort.
      }
    }
    /**
     * Full-screen confirmation / progress / failure dialog for a batch. It is
     * mounted from shell.overlay and owns the serial delete runner so closing
     * the sidebar or any menu cannot interrupt it.
     */
    function BatchSelectionOverlay({ t, ctx }) {
      const request = useBatchDeleteRequest()
      const [run, setRun] = React.useState(null)
      const [toast, setToast] = React.useState(null)

      React.useEffect(() => {
        if (toast === null) return undefined
        const timer = window.setTimeout(() => setToast(null), 3600)
        return () => window.clearTimeout(timer)
      }, [toast])

      React.useEffect(() => {
        if (request === null) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || run?.phase === 'running') return
          event.preventDefault()
          event.stopPropagation()
          settleBatchDeleteRequest()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [request, run?.phase])

      const activeRun = request !== null && run !== null && run.token === request.token ? run : null

      const runBatch = async (requestToken, items, remove) => {
        const openBefore = new Set(items.filter((item) => isMainViewOpen(ctx, item.id)).map((item) => item.id))
        const preferredWorkspaceId = items.find((item) => openBefore.has(item.id) && item.workspaceId)?.workspaceId || ''
       let ok = 0
       let deletedOpen = false
       const failures = []
        // Pre-flight, the same gate as the cleanup panel: a batch holding any
        // running member is refused as a whole before the first /delete, so
        // the user is not told about a 409 three sessions in.
        const precheck = await fetch(`/_dsh-session-clean/precheck?sessionIds=${items.map((item) => encodeURIComponent(item.id)).join(',')}`, {
          credentials: 'same-origin',
        }).then((response) => response.json()).catch(() => ({}))
        if (precheck?.ok !== true) {
          const busy = Array.isArray(precheck?.busy) ? precheck.busy : null
          setRun({
            token: requestToken,
            phase: 'blocked',
            items,
            blocked: busy !== null
              ? { kind: 'busy', ids: busy.map((entry) => entry?.sessionId).filter((id) => typeof id === 'string') }
              : { kind: 'error', detail: precheck?.error ?? t('cleanupPrecheckUnreachable') },
          })
          return
        }
       setRun({
         token: requestToken,
         phase: 'running',
          items,
          progress: { done: 0, total: items.length },
          ok: 0,
          failures: [],
        })
        for (let index = 0; index < items.length; index += 1) {
          const item = items[index]
          try {
            const response = await fetch('/_dsh-session-clean/delete', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ sessionId: item.id }),
            })
            const payload = await response.json().catch(() => ({}))
            if (!response.ok || payload?.ok !== true) {
              throw new Error(payload?.error ?? `HTTP ${response.status}`)
            }
            // The Host answers ok:true for a delete that only partly landed;
            // such a session stays selected and is listed with the reason.
            const degraded = degradedDeleteOutcome(payload)
            if (degraded !== null) throw new Error(t(degraded.key, { detail: degraded.detail }))
            ok += 1
            if (openBefore.has(item.id)) deletedOpen = true
            selectionStore.removeSelected(item.id)
          } catch (reason) {
            failures.push({
              id: item.id,
              title: item.title || item.id,
              reason: reason instanceof Error ? reason.message : String(reason),
            })
          }
          setRun({
            token: requestToken,
            phase: 'running',
            items,
            progress: { done: index + 1, total: items.length },
            ok,
            failures: [...failures],
          })
        }
        refreshSessionsAfterBatch(ctx)
        if (failures.length === 0) {
          selectionStore.exit()
          settleBatchDeleteRequest()
          setRun(null)
          if (remove) {
            // Only a clean run takes the group with it: a failed session is
            // still registered there, and removing the group would spill it
            // into Ungrouped while the toast claims a thorough clean.
            const outcome = await removeWorkspace(ctx, remove.workspaceId, remove.title, t)
            setToast(outcome.toast)
            if (deletedOpen || outcome.removed) window.setTimeout(() => openFirstAliveWorkspace(ctx, remove.workspaceId), 0)
          } else {
            setToast(t('batchDone', { n: ok }))
            if (deletedOpen) window.setTimeout(() => openFreshAfterBatch(ctx, preferredWorkspaceId), 0)
          }
        } else {
          if (deletedOpen) window.setTimeout(() => openFreshAfterBatch(ctx, preferredWorkspaceId), 0)
          setRun({
            token: requestToken,
            phase: 'result',
            items,
            progress: { done: items.length, total: items.length },
            ok,
            failures,
            removeKept: remove !== null,
          })
        }
      }

      const dismiss = () => {
        if (run?.phase === 'running') return
        settleBatchDeleteRequest()
        setRun(null)
      }

      let dialogNode = null
      if (request !== null) {
        const items = request.items
        if (activeRun?.phase === 'running') {
          const { done, total } = activeRun.progress
          const percent = total > 0 ? Math.round((done / total) * 100) : 0
          dialogNode = h('div', {
            className: 'dsh-sd-overlay dsh-sd-batch-overlay',
            role: 'presentation',
          }, h('div', {
            className: 'dsh-sd-dialog',
            role: 'dialog',
            'aria-modal': true,
            'aria-label': t('batchWorking'),
            'aria-busy': 'true',
          },
            h('h2', { className: 'dsh-sd-title' }, t('batchWorking')),
            h('p', { className: 'dsh-sd-desc' }, t('batchProgress', { done, total })),
            h('div', { className: 'dsh-sd-batch-progress', 'aria-hidden': 'true' },
              h('span', { style: { width: `${percent}%` } }))))
        } else if (activeRun?.phase === 'blocked') {
          // Pre-flight refusal: nothing reached /delete, so the dialog says
          // exactly that, names the running members, and keeps the selection.
          const blocked = activeRun.blocked
          const blockedTitle = blocked.kind === 'busy'
            ? t('batchBlockedTitle', { n: blocked.ids.length })
            : t('batchPrecheckTitle')
          const blockedDesc = blocked.kind === 'busy'
            ? t('batchBlockedDesc')
            : t('cleanupPrecheckFailed', { detail: blocked.detail })
          const blockedItems = items.filter((item) => blocked.ids?.includes(item.id))
          dialogNode = h('div', {
            className: 'dsh-sd-overlay dsh-sd-batch-overlay',
            role: 'presentation',
          }, h('div', {
            className: 'dsh-sd-dialog',
            role: 'dialog',
            'aria-modal': true,
            'aria-label': blockedTitle,
          },
            h('h2', { className: 'dsh-sd-title' }, blockedTitle),
            h('p', { className: 'dsh-sd-desc' }, blockedDesc),
            blockedItems.length > 0
              ? h('div', { className: 'dsh-sd-batch-failures' },
                blockedItems.map((item) => h('div', {
                  className: 'dsh-sd-batch-failure',
                  key: item.id,
                },
                  h('strong', { title: item.title }, item.title),
                  h('span', null, t('confirmBusy')))))
              : null,
            h('div', { className: 'dsh-sd-footer' },
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn',
                autoFocus: true,
                onClick: dismiss,
              }, t('batchDismiss')))))
        } else if (activeRun?.phase === 'result') {
          dialogNode = h('div', {
            className: 'dsh-sd-overlay dsh-sd-batch-overlay',
            role: 'presentation',
          }, h('div', {
            className: 'dsh-sd-dialog',
            role: 'dialog',
            'aria-modal': true,
            'aria-label': t('batchFailureTitle', { ok: activeRun.ok, failed: activeRun.failures.length }),
          },
            h('h2', { className: 'dsh-sd-title' },
              t('batchFailureTitle', { ok: activeRun.ok, failed: activeRun.failures.length })),
            h('p', { className: 'dsh-sd-desc' }, t('batchFailureDesc')),
            activeRun.removeKept
              ? h('p', { className: 'dsh-sd-batch-note' }, t('batchRemoveSkipped'))
              : null,
            h('div', { className: 'dsh-sd-batch-failures' },
              activeRun.failures.map((failure) => h('div', {
                className: 'dsh-sd-batch-failure',
                key: failure.id,
              },
                h('strong', { title: failure.title }, failure.title),
                h('span', null, failure.reason)))),
            h('div', { className: 'dsh-sd-footer' },
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn',
                autoFocus: true,
                onClick: dismiss,
              }, t('batchDismiss')))))
        } else {
          const hasOpen = items.some((item) => isMainViewOpen(ctx, item.id))
          const confirmTitle = request.remove
            ? t('cleanupConfirmTitle', { title: request.remove.title || request.remove.workspaceId })
            : t('batchConfirmTitle', { n: items.length })
          const confirmDesc = request.remove
            ? t('cleanupConfirmDesc', { n: items.length })
            : t('batchConfirmDesc', { n: items.length })
          const preview = items.slice(0, 6)
          dialogNode = h('div', {
            className: 'dsh-sd-overlay dsh-sd-batch-overlay',
            role: 'presentation',
          }, h('div', {
            className: 'dsh-sd-dialog',
            role: 'dialog',
            'aria-modal': true,
            'aria-label': confirmTitle,
          },
            h('h2', { className: 'dsh-sd-title' }, confirmTitle),
            h('p', { className: 'dsh-sd-desc' }, confirmDesc),
            h('ul', { className: 'dsh-sd-batch-list' },
              preview.map((item) => h('li', { className: 'dsh-sd-batch-item', key: item.id },
                h('span', { className: 'dsh-sd-batch-dot', 'aria-hidden': 'true' }),
                h('span', { className: 'dsh-sd-batch-item-title', title: item.title }, item.title),
                item.workspaceTitle !== ''
                  ? h('span', { className: 'dsh-sd-batch-item-meta', title: item.workspaceTitle }, item.workspaceTitle)
                  : null)),
              items.length > preview.length
                ? h('li', { className: 'dsh-sd-batch-more' }, t('batchConfirmMore', { n: items.length - preview.length }))
                : null),
            hasOpen ? h('p', { className: 'dsh-sd-batch-note' }, t('batchConfirmOpenNote')) : null,
            request.archivedCount > 0
              ? h('p', { className: 'dsh-sd-batch-note' }, t('cleanupArchivedNote', { m: request.archivedCount }))
              : null,
            request.remove ? h('p', { className: 'dsh-sd-batch-note' }, t('batchRemoveNote')) : null,
            h('div', { className: 'dsh-sd-footer' },
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn',
                autoFocus: true,
                onClick: dismiss,
              }, t('cancel')),
              h('button', {
                type: 'button',
                className: 'dsh-sd-btn',
                'data-danger': 'true',
                onClick: () => { void runBatch(request.token, items, request.remove) },
              }, request.remove ? t('cleanupActionRemove') : t('batchDelete', { n: items.length })))))
        }
      }

      return h(React.Fragment, null,
        dialogNode,
        toast !== null && h('div', { className: 'dsh-sd-toast', role: 'status', 'aria-live': 'polite' }, toast),
      )
    }

    /* ------------------------------------------------------------------ *
     * The sidebar-foot Organize action: one entry for every bulk job.
     *
     * The footer action is the only sidebar seat that receives the
     * workspace / status / session hooks, so it is the single producer: it
     * publishes an address book (every session with its owner, liveness and
     * archived state) plus the live group list into the selection store, and
     * the row checkboxes, the selection panel, the group picker and the
     * batch dialog are all consumers of that one store.
     * ------------------------------------------------------------------ */

    /** Minimal broom glyph; inline so no icon package is required. */
    function BroomIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true,
        style: { flex: 'none' },
      },
        h('path', {
          d: 'M9.6 1.7 14.3 6.4 12.6 8.1 7.9 3.4 9.6 1.7ZM6.9 4.4l4.7 4.7-1.2 1.2-1.2-.3-3.5 3.5c-.9.9-2.4.9-3.3 0-.9-.9-.9-2.4 0-3.3l3.5-3.5-.3-1.2 1.3-1.1Z',
          fill: 'currentColor',
        }))
    }

    /**
     * Sidebar-footer action. One button enters selection mode; the panel that
     * replaces it offers hand picking, whole-group picking (archived members
     * included) and, when the selection is exactly one group, removing that
     * group after a clean run. The effect below is also the single place that
     * drops selected sessions that became busy or vanished meanwhile.
     */
    function SidebarFooterAction({ wide, useWorkspaces, useSessionStatus, useSessions, ctx, t }) {
      const batchActive = React.useSyncExternalStore(selectionStore.subscribe, selectionStore.isActive)
      const workspaces = useWorkspaces((state) => (Array.isArray(state?.items) ? state.items : []))
      const archivedSessionIds = useWorkspaces((state) => state?.archivedSessionIds)
      const archivedSet = React.useMemo(
        () => new Set(Array.isArray(archivedSessionIds) ? archivedSessionIds : []),
        [archivedSessionIds],
      )
      const statuses = useSessionStatus((snapshot) => snapshot)
      const summaries = typeof useSessions === 'function'
        ? useSessions((state) => state?.byId)
        : undefined

      React.useEffect(() => {
        const owners = new Map()
        const groups = []
        for (const workspace of workspaces) {
          const workspaceTitle = workspace.title || workspace.path || workspace.workspaceId || ''
          const sessionIds = [...(workspace?.sessionIds ?? [])]
          groups.push({ workspaceId: workspace.workspaceId, title: workspaceTitle, sessionIds })
          for (const id of sessionIds) owners.set(id, { workspaceId: workspace.workspaceId, workspaceTitle })
        }
        const entries = []
        for (const summary of Object.values(summaries ?? {})) {
          if (summary === null || typeof summary !== 'object') continue
          const id = typeof summary.id === 'string' ? summary.id : ''
          if (id === '') continue
          const status = statuses instanceof Map ? statuses.get(id) : statuses?.[id]
          const busy = summary.running === true || status?.running === true ||
            (status?.pendingInteraction !== undefined && status?.pendingInteraction !== null)
          const archived = archivedSet.has(id)
          // A real user session (not a subagent child, not an untouched blank).
          const userSession = summary.origin !== 'subagent' && summary.blank !== true
          const owner = owners.get(id)
          entries.push({
            id,
            title: typeof summary.displayTitle === 'string' && summary.displayTitle !== ''
              ? summary.displayTitle
              : (typeof summary.title === 'string' && summary.title !== '' ? summary.title : t('untitledSession')),
            workspaceId: owner?.workspaceId ?? '',
            workspaceTitle: owner?.workspaceTitle ?? '',
            // A row may tick it: idle, visible, real.
            selectable: userSession && !archived && !busy,
            // No row shows a box for it; only Clean and remove group takes it along.
            carryable: summary.origin !== 'subagent' && !busy && (archived || summary.blank === true),
            archived,
            busy,
          })
        }
        selectionStore.setDirectory(entries, groups)
      }, [workspaces, statuses, summaries, archivedSet, t])

      // Hide the entry while there is nothing to organize at all.
      const owned = new Set()
      for (const workspace of workspaces) for (const id of workspace?.sessionIds ?? []) owned.add(id)
      const ungrouped = Object.values(summaries ?? {}).filter((summary) =>
        summary !== null && typeof summary === 'object' && summary.origin !== 'subagent' && owned.has(summary.id) === false).length
      const total = workspaces.reduce((count, workspace) => count + (workspace?.sessionIds?.length ?? 0), 0) + ungrouped
      if (total === 0) return null
      return h('div', {
        className: 'dsh-sd-footer-group',
        'data-wide': wide ? 'true' : 'false',
        'data-selecting': batchActive ? 'true' : 'false',
      },
        batchActive
          ? h(SidebarSelectionPanel, { wide, t })
          : h('button', {
            type: 'button',
            className: 'dsh-sd-foot',
            title: t('organizeFooterTitle'),
            'aria-label': t('organizeFooterTitle'),
            onClick: () => selectionStore.setActive(true),
          },
            h(BroomIcon),
            wide ? h('span', null, t('organizeFooter')) : null))
    }
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ensureStyles()
        const t = bindLocale(ctx)

        // The stylesheet has to go away with the plugin (same contract the
        // shipped checkers enforce on every dynamic client half).
        ctx.effect(() => () => {
          document.getElementById(STYLE_ID)?.remove()
        })

        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register(
            { name: 'sidebar.footer.action', id: 'dsh-session-clean', order: 20, label: () => t('organizeFooter') },
            (props) => h(SidebarFooterAction, { ...props, t }),
          ),
        )

        ctx.slots.inject('sidebar.workspaces.session.menu.item', () =>
          ctx.slots.register(
            { name: 'sidebar.workspaces.session.menu.item', id: 'dsh-session-clean', order: 500 },
            (props) => h(DeleteSessionMenuItem, { ...props, ctx, t }),
          ),
        )

        // The leading seat is rendered only by idle, non-archived, non-blank
        // rows — exactly the rows safe to include in a batch.
        ctx.slots.inject('sidebar.session.row.leading', () =>
          ctx.slots.register(
            { name: 'sidebar.session.row.leading', id: 'dsh-session-clean-select', order: 100 },
            (props) => h(RowSelectControl, { ...props, t }),
          ),
        )

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'dsh-session-clean' },
            () => h(DeleteSessionOverlay, { t, ctx }),
          ),
        )

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'dsh-session-clean-batch', order: 5 },
            (props) => h(BatchSelectionOverlay, { ...props, t, ctx }),
          ),
        )

      },
    }
  },
})
