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
    const VERSION = '1.7.0'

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
        cleanupFooter: '清理分组',
        cleanupTitle: '清理会话分组',
        cleanupDesc: '选择一个分组，删除它下面的全部会话。此操作不可恢复，运行中的会话会被整批拦下。',
        cleanupEmpty: '还没有任何带会话的分组',
        cleanupCount: '{n} 个会话',
        cleanupCountTotal: '共 {n} 个会话',
        cleanupBusyTag: '{n} 个运行中',
        cleanupAction: '清空',
        cleanupConfirmTitle: '清空「{title}」的全部会话？',
        cleanupConfirmDesc: '将永久删除该分组下的 {n} 个会话及其本地数据，删除后无法恢复。',
       cleanupBusyBlocked: '有 {n} 个会话正在运行，已整批取消：请等它们结束再来',
        cleanupPrecheckFailed: '删除前预检没通过：{detail}（整批未执行，稍后再试）',
        cleanupPrecheckUnreachable: '联系不上宿主',
       cleanupWorking: '正在删除 {done}/{total}…',
        cleanupDone: '已删除 {n} 个会话',
        cleanupPartial: '已删除 {n} 个，失败 {m} 个',
        cleanupClose: '关闭',
        cleanupActionRemove: '清空并移除分组',
        cleanupButtonHints: '「永久删除」：只删会话，分组保留\n「清空并移除分组」：会话和分组一起删',
        cleanupRemoveDone: '已清空并移除「{title}」',
        cleanupRemoveUnavailable: '当前 DSH 版本不支持移除分组，会话已清空。',
        cleanupUngrouped: '未分组',
        cleanupUngroupedHint: '不属于任何分组的会话（删掉的分组留下的、或新建时没选分组）',
        cleanupArchivedTag: '{m} 个不在列表',
        cleanupArchivedNote: '其中 {m} 个在默认视图里看不到（已归档 / 子代理等），也会一并删除。',
        batchFooter: '多选',
        batchPanelLabel: '批量选择会话',
        batchTitleEmpty: '批量选择',
        batchTitle: '已选 {n} 项',
        batchHintEmpty: '点会话前的复选框进行选择',
        batchHint: '仅删除所选会话 · 不可恢复',
        batchSelectAll: '全选当前',
        batchDeselectAll: '取消全选',
        batchSelectAllTitle: '选择当前列表中显示的 {n} 个可删会话',
        batchSelectAllDisabled: '当前没有可选的会话',
        batchClear: '清空',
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
       batchFailureTitle: '已删除 {ok} 个，{failed} 个未删除',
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
        cleanupFooter: 'Clean workspace',
        cleanupTitle: 'Clean a workspace',
        cleanupDesc: 'Pick a workspace and delete every session it owns. This cannot be undone; a batch containing any running session is refused as a whole.',
        cleanupEmpty: 'No workspace has any session yet',
        cleanupCount: '{n} sessions',
        cleanupCountTotal: '{n} sessions in total',
        cleanupBusyTag: '{n} running',
        cleanupAction: 'Clean',
        cleanupConfirmTitle: 'Delete every session in “{title}”?',
        cleanupConfirmDesc: 'This permanently deletes the {n} session(s) in that workspace and their local data. It cannot be undone.',
       cleanupBusyBlocked: '{n} session(s) are running, so the whole batch was cancelled — try again once they finish',
        cleanupPrecheckFailed: 'Pre-flight check failed: {detail} (nothing was deleted; try again later)',
        cleanupPrecheckUnreachable: 'host unreachable',
       cleanupWorking: 'Deleting {done}/{total}…',
        cleanupDone: 'Deleted {n} session(s)',
        cleanupPartial: 'Deleted {n}, {m} failed',
        cleanupClose: 'Close',
        cleanupActionRemove: 'Clean and remove group',
        cleanupButtonHints: '“Delete permanently”: sessions only, the group stays.\n“Clean and remove group”: sessions and the group go together.',
        cleanupRemoveDone: 'Cleaned and removed “{title}”',
        cleanupRemoveUnavailable: 'This DSH build cannot unregister a workspace; the sessions were cleaned.',
        cleanupUngrouped: 'Ungrouped',
        cleanupUngroupedHint: 'Sessions no workspace owns (left by a deleted group, or started without one)',
        cleanupArchivedTag: '{m} hidden',
        cleanupArchivedNote: 'This also deletes {m} entry(ies) the default view hides (archived / subagent etc.).',
        batchFooter: 'Select',
        batchPanelLabel: 'Batch select sessions',
        batchTitleEmpty: 'Select sessions',
        batchTitle: '{n} selected',
        batchHintEmpty: 'Tick the box before a session',
        batchHint: 'Deletes only the selected sessions · no undo',
        batchSelectAll: 'Select shown',
        batchDeselectAll: 'Deselect shown',
        batchSelectAllTitle: 'Select the {n} deletable sessions currently shown in the sidebar',
        batchSelectAllDisabled: 'No selectable session is currently shown',
        batchClear: 'Clear',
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
       batchFailureTitle: 'Deleted {ok}, {failed} not deleted',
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
.dsh-sd-panel { width: min(520px, calc(100vw - 48px)); max-height: min(70vh, 560px); display: flex; flex-direction: column; }
.dsh-sd-groups { overflow: auto; margin: 4px 0 12px; border-top: .5px solid var(--dsw-alias-border-l2, #333); }
.dsh-sd-group { display: flex; align-items: center; gap: 10px; padding: 9px 2px; border-bottom: .5px solid var(--dsw-alias-border-l2, #2c2c2c); }
.dsh-sd-group-main { min-width: 0; flex: 1; }
.dsh-sd-group-title { font-size: 16px; color: var(--dsw-alias-label-primary, #eee); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-group-meta { font-size: 14.5px; color: var(--dsw-alias-label-secondary, #999); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sd-count { font-size: 15px; color: var(--dsw-alias-label-secondary, #aaa); white-space: nowrap; }
.dsh-sd-mini { padding: 5px 12px; border-radius: 7px; border: .5px solid var(--dsw-alias-border-l2, #444); background: transparent; color: var(--dsw-alias-state-error-primary, #f85149); font: inherit; font-size: 15px; cursor: pointer; white-space: nowrap; }
.dsh-sd-mini:disabled { opacity: .45; cursor: default; color: var(--dsw-alias-label-secondary, #888); }
.dsh-sd-empty { padding: 14px 2px; color: var(--dsw-alias-label-secondary, #999); font-size: 15.5px; }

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
.dsh-sd-footer-group[data-wide="false"] { flex-direction: column; gap: 2px; width: auto; }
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
@media (prefers-reduced-motion: reduce) { .dsh-sd-select-panel, .dsh-sd-check, .dsh-sd-check svg, .dsh-sd-select-delete { animation: none; transition: none; } }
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
      const selected = new Set()
      const visibleRows = new Set()
      let active = false
      let directory = new Map()
      let snapshot = Object.freeze({
        active: false,
        selectedIds: [],
        selectedItems: [],
        visibleSelectableCount: 0,
        allVisibleSelected: false,
        canSelectVisible: false,
      })

      const isSelectable = (sessionId) => directory.get(sessionId)?.selectable === true
      const selectableVisible = () => [...visibleRows].filter(isSelectable)
      const notify = () => {
        for (const listener of [...listeners]) listener()
      }
      const rebuild = () => {
        const visibleIds = selectableVisible()
        const selectedItems = [...selected].map((id) => {
          const item = directory.get(id)
          return {
            id,
            title: item?.title || id,
            workspaceId: item?.workspaceId || '',
            workspaceTitle: item?.workspaceTitle || '',
          }
        })
        snapshot = {
          active,
          selectedIds: [...selected],
          selectedItems,
          visibleSelectableCount: visibleIds.length,
          allVisibleSelected: visibleIds.length > 0 && visibleIds.every((id) => selected.has(id)),
          canSelectVisible: visibleIds.length > 0,
        }
        notify()
      }
      const pruneSelected = () => {
        let changed = false
        for (const sessionId of [...selected]) {
          if (!isSelectable(sessionId)) {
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
          return directory.get(sessionId)?.title ?? ''
        },
        isSelectable(sessionId) {
          return isSelectable(sessionId)
        },
        /** @param {Array<{id: string, title?: string, workspaceId?: string, workspaceTitle?: string, selectable: boolean}>} entries */
        setDirectory(entries) {
          const next = new Map()
          for (const entry of entries) {
            if (entry && typeof entry.id === 'string') next.set(entry.id, entry)
          }
          let changed = next.size !== directory.size
          if (!changed) {
            for (const [id, entry] of next) {
              const prior = directory.get(id)
              if (!prior
                || prior.title !== entry.title
                || prior.workspaceId !== entry.workspaceId
                || prior.workspaceTitle !== entry.workspaceTitle
                || prior.selectable !== entry.selectable) {
                changed = true
                break
              }
            }
          }
          directory = next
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
          if (selected.has(sessionId)) selected.delete(sessionId)
          else selected.add(sessionId)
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
          if (selected.delete(sessionId)) rebuild()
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

    /** One pending batch-confirm request from the sidebar footer to the overlay. */
    let batchDeleteRequest = null
    const batchDeleteRequestListeners = new Set()

    function requestBatchDelete() {
      const current = selectionStore.getSnapshot()
      if (!current.active || current.selectedItems.length === 0) return
      batchDeleteRequest = {
        token: Date.now() + Math.random(),
        items: current.selectedItems.map((item) => ({ ...item })),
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
     * Sidebar selection panel. It replaces the footer buttons while selection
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
        h('div', { className: 'dsh-sd-select-hint' }, count > 0 ? t('batchHint') : t('batchHintEmpty')),
        h('div', { className: 'dsh-sd-select-row' },
          h('button', {
            type: 'button',
            className: 'dsh-sd-select-mini',
            disabled: !selection.canSelectVisible,
            title: selection.canSelectVisible
              ? t('batchSelectAllTitle', { n: selection.visibleSelectableCount })
              : t('batchSelectAllDisabled'),
            onClick: () => selectionStore.toggleVisible(),
          }, selection.allVisibleSelected ? t('batchDeselectAll') : t('batchSelectAll')),
          count > 0
            ? h('button', {
              type: 'button',
              className: 'dsh-sd-select-mini',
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

      const runBatch = async (requestToken, items) => {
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
        if (deletedOpen) {
          window.setTimeout(() => openFreshAfterBatch(ctx, preferredWorkspaceId), 0)
        }
        if (failures.length === 0) {
          selectionStore.exit()
          settleBatchDeleteRequest()
          setRun(null)
          setToast(t('batchDone', { n: ok }))
        } else {
          setRun({
            token: requestToken,
            phase: 'result',
            items,
            progress: { done: items.length, total: items.length },
            ok,
            failures,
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
          const preview = items.slice(0, 6)
          dialogNode = h('div', {
            className: 'dsh-sd-overlay dsh-sd-batch-overlay',
            role: 'presentation',
          }, h('div', {
            className: 'dsh-sd-dialog',
            role: 'dialog',
            'aria-modal': true,
            'aria-label': t('batchConfirmTitle', { n: items.length }),
          },
            h('h2', { className: 'dsh-sd-title' }, t('batchConfirmTitle', { n: items.length })),
            h('p', { className: 'dsh-sd-desc' }, t('batchConfirmDesc', { n: items.length })),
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
                onClick: () => { void runBatch(request.token, items) },
              }, t('batchDelete', { n: items.length })))))
        }
      }

      return h(React.Fragment, null,
        dialogNode,
        toast !== null && h('div', { className: 'dsh-sd-toast', role: 'status', 'aria-live': 'polite' }, toast),
      )
    }

    /* ------------------------------------------------------------------ *
     * Group cleanup (bulk delete) + the "group I just deleted" follow-up.
     *
     * Two facts shape this design:
     *   1. This DSH version has no injectable workspace-row menu, so a
     *      "delete the whole group" action cannot sit on the group header.
     *      We also never hijack the shipped Delete-workspace dialog, whose
     *      contract is "sessions stay and move to Ungrouped".
     *   2. The shell.overlay occupant does NOT receive the workspace/status
     *      hooks (only the sidebar footer action does), so the footer action
     *      is the single producer: it publishes the live workspace list and
     *      the session statuses into a tiny module bridge, and the overlay
     *      panel is a pure consumer of that bridge.
     * ------------------------------------------------------------------ */

    const cleanupBridge = {
      /** @type {boolean} manual panel visibility */
      open: false,
      /** @type {Array<{workspaceId: string, title?: string, path?: string, sessionIds: string[]}>} */
      workspaces: [],
      /** @type {Map<string, object> | Record<string, object> | null} */
      statuses: null,
      /** @type {string[]} sessions owned by no workspace (the "Ungrouped" bucket) */
      ungroupedSessionIds: [],
    }
    const cleanupBridgeListeners = new Set()

    /** @param {Partial<typeof cleanupBridge>} patch - fields to merge. */
    function publishCleanup(patch) {
      Object.assign(cleanupBridge, patch)
      for (const listener of cleanupBridgeListeners) listener()
    }

    function useCleanupBridge() {
      const [value, setValue] = React.useState(cleanupBridge)
      React.useEffect(() => {
        const listener = () => setValue({ ...cleanupBridge })
        cleanupBridgeListeners.add(listener)
        return () => cleanupBridgeListeners.delete(listener)
      }, [])
      return value
    }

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
     * Sidebar-footer action. It is the only seat with the workspace/status
     * hooks, so it (a) opens the manual panel, (b) publishes the data that
     * panel renders, and (c) notices a workspace that disappeared and files
     * the "clean the spilled sessions?" follow-up.
     */
    function CleanupFooterAction({ wide, useWorkspaces, useSessionStatus, useSessions, ctx, t }) {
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
      // Sessions owned by no workspace are what the sidebar shows as
      // "Ungrouped"; subagent children never belong in that bucket.
      const owned = new Set()
      for (const workspace of workspaces) for (const id of workspace?.sessionIds ?? []) owned.add(id)
      const ungroupedSessionIds = Object.values(summaries ?? {})
        .filter((summary) => summary !== null && typeof summary === 'object' &&
          summary.origin !== 'subagent' && owned.has(summary.id) === false)
        .map((summary) => summary.id)
      /** @param {string} sessionId - id to classify. @returns {boolean} hidden inside a workspace row. */
      const isArchived = (sessionId) => archivedSet.has(sessionId)
      /** @param {string} sessionId - id to classify. @returns {boolean} a subagent child, not a user row. */
      const isSubagent = (sessionId) => summaries?.[sessionId]?.origin === 'subagent'
      /** @param {string[]} sessionIds - a group's members. @returns {{visible: number, archived: number}} */
      const splitCount = (sessionIds) => {
        let visible = 0
        let archived = 0
        for (const sessionId of sessionIds) {
          if (isArchived(sessionId)) archived += 1
          else if (isSubagent(sessionId)) archived += 1
          else visible += 1
        }
        return { visible, archived }
      }
      const ungroupedSplit = splitCount(ungroupedSessionIds)
      const total = workspaces.reduce((count, workspace) => count + (workspace?.sessionIds?.length ?? 0), 0) +
        ungroupedSessionIds.length

      // Publish the metadata the row checkboxes and batch dialog need. This
      // is also the single place that removes selected sessions that became
      // busy, archived, or disappeared while selection mode was active.
      React.useEffect(() => {
        const owners = new Map()
        for (const workspace of workspaces) {
          const workspaceTitle = workspace.title || workspace.path || workspace.workspaceId || ''
          for (const id of workspace?.sessionIds ?? []) {
            owners.set(id, { workspaceId: workspace.workspaceId, workspaceTitle })
          }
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
          const owner = owners.get(id)
          entries.push({
            id,
            title: typeof summary.displayTitle === 'string' && summary.displayTitle !== ''
              ? summary.displayTitle
              : (typeof summary.title === 'string' && summary.title !== '' ? summary.title : t('untitledSession')),
            workspaceId: owner?.workspaceId ?? '',
            workspaceTitle: owner?.workspaceTitle ?? '',
            selectable: summary.origin !== 'subagent' && summary.blank !== true && !archived && !busy,
          })
        }
        selectionStore.setDirectory(entries)
      }, [workspaces, statuses, summaries, archivedSet, t])

      // Publish the live view for the overlay panel (it has no hooks).
      React.useEffect(() => {
        publishCleanup({
          workspaces: workspaces.map((workspace) => {
            const sessionIds = [...(workspace.sessionIds ?? [])]
            return {
              workspaceId: workspace.workspaceId,
              title: workspace.title,
              path: workspace.path,
              sessionIds,
              ...splitCount(sessionIds),
            }
          }),
          statuses,
          ungroupedSessionIds,
          ungroupedVisible: ungroupedSplit.visible,
          ungroupedArchived: ungroupedSplit.archived,
        })
      }, [workspaces, statuses, summaries])

      if (total === 0) return null
      return h('div', {
        className: 'dsh-sd-footer-group',
        'data-wide': wide ? 'true' : 'false',
        'data-selecting': batchActive ? 'true' : 'false',
      },
        batchActive
          ? h(SidebarSelectionPanel, { wide, t })
          : h(React.Fragment, null,
            h('button', {
              type: 'button',
              className: 'dsh-sd-foot',
              title: t('batchFooter'),
              'aria-label': t('batchFooter'),
              onClick: () => {
                publishCleanup({ open: false })
                selectionStore.setActive(true)
              },
            },
              h(BatchIcon),
              wide ? h('span', null, t('batchFooter')) : null),
            h('button', {
              type: 'button',
              className: 'dsh-sd-foot',
              title: t('cleanupFooter'),
              'aria-label': t('cleanupFooter'),
              onClick: () => {
                selectionStore.exit()
                publishCleanup({ open: true })
              },
            },
              h(BroomIcon),
              wide ? h('span', null, t('cleanupFooter')) : null)),
      )
    }

    /**
     * Overlay side of the group cleanup: the manual group list, the
     * "the group you deleted left N sessions behind" follow-up, one shared
     * serial runner (with the whole-batch idle gate), and the result toast.
     */
    function CleanupPanel({ t, ctx }) {
      const bridge = useCleanupBridge()
      const [target, setTarget] = React.useState(null)
      const [progress, setProgress] = React.useState(null)
      const [error, setError] = React.useState(null)
      const [toast, setToast] = React.useState(null)

      React.useEffect(() => {
        if (toast === null) return
        const timer = window.setTimeout(() => setToast(null), 3600)
        return () => window.clearTimeout(timer)
      }, [toast])

      React.useEffect(() => {
        if (!bridge.open) {
          setTarget(null)
          setProgress(null)
          setError(null)
        }
      }, [bridge.open])

      /** @param {string} sessionId - id to classify. @returns {boolean} busy. */
      const isBusy = (sessionId) => {
        const statuses = bridge.statuses
        const status = statuses instanceof Map ? statuses.get(sessionId) : statuses?.[sessionId]
        return status?.running === true ||
          (status?.pendingInteraction !== undefined && status?.pendingInteraction !== null)
      }

      /** Refresh the client session list so deleted rows cannot linger. */
      const refreshSessions = () => {
        try {
          const sessions = ctx?.get?.('sessions')
          const refreshed = sessions?.refresh?.()
          if (refreshed && typeof refreshed.catch === 'function') refreshed.catch(() => {})
        } catch {
          // Refresh is a convenience.
        }
      }

      /**
       * Land in the first remaining workspace after its group got deleted.
       * `openWorkspace` reuses/creates a blank session there and switches the
       * main view, which is what "进入第一个还活着的分组" means.
       * @param {string} removedWorkspaceId - the group that just vanished.
       */
      const openFirstAliveWorkspace = (removedWorkspaceId) => {
        const alive = (bridge.workspaces ?? []).filter((workspace) => workspace.workspaceId !== removedWorkspaceId)
        const first = alive[0]
        if (first === undefined) return
        try {
          const uiWorkspace = ctx?.get?.('uiWorkspace')
          if (typeof uiWorkspace?.openWorkspace === 'function') uiWorkspace.openWorkspace(first.workspaceId)
        } catch {
          // Navigation is best effort.
        }
      }

      /**
       * Delete one batch serially behind the whole-batch idle gate.
       * @param {string[]} sessionIds - every member to delete.
       * @returns {Promise<{ok: number, failed: number, openDeleted: boolean} | null>} null when refused.
       */
      const deleteBatch = async (sessionIds) => {
        setError(null)
        // Read the main-view retain counts BEFORE deleting: an unload clears
        // them, so afterwards there is no way to tell whether the conversation
        // on screen was part of this batch.
        const openDeleted = sessionIds.some((sessionId) => {
          try {
            const sessions = ctx?.get?.('sessions')
            return (sessions?.retainInfo?.(sessionId)?.getSnapshot?.()?.retainedBy?.mainView ?? 0) > 0
          } catch {
            return false
          }
        })
        try {
          const query = sessionIds.map((sessionId) => encodeURIComponent(sessionId)).join(',')
          const precheck = await fetch(`/_dsh-session-clean/precheck?sessionIds=${query}`, {
            credentials: 'same-origin',
          }).then((response) => response.json()).catch(() => ({}))
         if (precheck?.ok !== true) {
            // Only a real busy report says "running"; a 400 (over the limit,
            // bad id) or an unreachable host must not masquerade as one.
            setError(Array.isArray(precheck?.busy)
              ? t('cleanupBusyBlocked', { n: precheck.busy.length })
              : t('cleanupPrecheckFailed', { detail: precheck?.error ?? t('cleanupPrecheckUnreachable') }))
           return null
         }
          let ok = 0
          let failed = 0
          setProgress({ done: 0, total: sessionIds.length })
          for (let index = 0; index < sessionIds.length; index += 1) {
            try {
              const response = await fetch('/_dsh-session-clean/delete', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ sessionId: sessionIds[index] }),
              })
              const payload = await response.json().catch(() => ({}))
              // A partly-landed delete (Segment store / payload / still live) is a failure here too.
              if (response.ok && payload?.ok === true && degradedDeleteOutcome(payload) === null) ok += 1
              else failed += 1
            } catch {
              failed += 1
            }
            setProgress({ done: index + 1, total: sessionIds.length })
          }
          refreshSessions()
          setProgress(null)
          setToast(failed === 0 ? t('cleanupDone', { n: ok }) : t('cleanupPartial', { n: ok, m: failed }))
          return { ok, failed, openDeleted }
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
          setProgress(null)
          return null
        }
      }

      /** Manual panel: clean one live workspace. */
      const cleanWorkspace = async (workspace) => {
        const result = await deleteBatch([...(workspace?.sessionIds ?? [])])
        if (result === null) return
        setTarget(null)
        if (result.failed === 0) publishCleanup({ open: false })
        // The workspace still exists, so land in a fresh session of it rather
        // than staying on the transcript we just deleted.
        if (result.openDeleted) {
          try {
            const uiWorkspace = ctx?.get?.('uiWorkspace')
            if (typeof uiWorkspace?.startSession === 'function') uiWorkspace.startSession(workspace.workspaceId)
          } catch {
            // Navigation is best effort.
          }
        }
      }

      /**
       * Manual panel: clean the Ungrouped bucket (sessions no workspace owns).
       * There is no workspace to land in, so the view falls back to the first
       * remaining workspace.
       */
      const cleanUngrouped = async (sessionIds) => {
        const result = await deleteBatch([...sessionIds])
        if (result === null) return
        setTarget(null)
        if (result.failed === 0) publishCleanup({ open: false })
        if (result.openDeleted) openFirstAliveWorkspace('')
      }

      /**
       * Clean one workspace AND unregister the group in one pass — the panel's
       * "thorough" action. The group removal reuses the shipped
       * workspaces.delete, so the sidebar bookkeeping is exactly what the
       * official action would have done; the difference is that the sessions
       * are gone first instead of spilling into Ungrouped.
       * @param {{workspaceId: string, title?: string, path?: string, sessionIds: string[]}} workspace - target group.
       */
      const cleanWorkspaceAndRemove = async (workspace) => {
        const result = await deleteBatch([...(workspace?.sessionIds ?? [])])
        if (result === null) return
        // A partial batch keeps its group: the sessions that failed are still
        // registered to it, and removing the group would spill them into
        // Ungrouped while the toast claims a thorough clean. deleteBatch has
        // already said "n deleted, m failed"; leave that message standing.
        if (result.failed > 0) {
          setTarget(null)
          if (result.openDeleted) openFirstAliveWorkspace(workspace.workspaceId)
          return
        }
        let removed = false
        try {
          const workspaces = ctx?.get?.('workspaces')
          if (typeof workspaces?.delete === 'function') {
            await workspaces.delete(workspace.workspaceId)
            removed = true
          } else {
            setError(t('cleanupRemoveUnavailable'))
          }
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
        }
        setTarget(null)
        if (removed) {
          publishCleanup({ open: false })
          setToast(t('cleanupRemoveDone', { title: workspace.title || workspace.path || workspace.workspaceId }))
        }
        if (result.openDeleted || removed) openFirstAliveWorkspace(workspace.workspaceId)
      }

      const groups = (bridge.workspaces ?? []).filter((workspace) => (workspace?.sessionIds?.length ?? 0) > 0)
      const ungroupedIds = (bridge.ungroupedSessionIds ?? []).filter((sessionId) => typeof sessionId === 'string')
      const showUngrouped = ungroupedIds.length > 0
      const toastNode = toast !== null ? h('div', { className: 'dsh-sd-toast' }, toast) : null

      if (!bridge.open) return toastNode

      return h(React.Fragment, null,
        h('div', { className: 'dsh-sd-overlay', role: 'presentation' },
          h('div', {
            className: 'dsh-sd-dialog dsh-sd-panel',
            role: 'dialog', 'aria-modal': true, 'aria-label': t('cleanupTitle'),
          },
            target === null
              ? h(React.Fragment, null,
                h('h2', { className: 'dsh-sd-title' }, t('cleanupTitle')),
                h('p', { className: 'dsh-sd-desc' }, t('cleanupDesc')),
                progress !== null ? h('p', { className: 'dsh-sd-note' }, t('cleanupWorking', progress)) : null,
                error !== null ? h('p', { className: 'dsh-sd-warn' }, error) : null,
                h('div', { className: 'dsh-sd-groups' },
                  groups.length === 0
                    ? h('div', { className: 'dsh-sd-empty' }, t('cleanupEmpty'))
                    : groups.map((workspace) => {
                      const count = workspace?.sessionIds?.length ?? 0
                      const busy = (workspace?.sessionIds ?? []).filter(isBusy).length
                      return h('div', { className: 'dsh-sd-group', key: workspace.workspaceId },
                        h('div', { className: 'dsh-sd-group-main' },
                          h('div', { className: 'dsh-sd-group-title' }, workspace.title || workspace.path || workspace.workspaceId),
                          h('div', { className: 'dsh-sd-group-meta' }, workspace.path ?? ''),
                        ),
                        h('span', { className: 'dsh-sd-count' },
                          // Hidden members are part of the batch the dialog
                          // will delete, so spell out the total instead of
                          // showing "0 sessions" for an archive-only group.
                          (workspace.archived ?? 0) > 0
                            ? t('cleanupCountTotal', { n: count })
                            : t('cleanupCount', { n: workspace.visible ?? count }),
                          (workspace.archived ?? 0) > 0
                            ? ` · ${t('cleanupArchivedTag', { m: workspace.archived })}`
                            : '',
                          busy > 0 ? ` · ${t('cleanupBusyTag', { n: busy })}` : ''),
                        h('button', {
                          type: 'button',
                          className: 'dsh-sd-mini',
                          disabled: busy > 0 || progress !== null,
                          title: busy > 0 ? t('cleanupBusyBlocked', { n: busy }) : undefined,
                          onClick: () => { setError(null); setTarget(workspace) },
                        }, t('cleanupAction')),
                      )
                    }),
                ),
                // "Ungrouped" is a sidebar bucket, not a workspace: sessions
                // spilled from a deleted group (or created outside any
                // workspace) live there and nothing else can clear them.
                showUngrouped
                  ? h('div', { className: 'dsh-sd-groups' },
                    h('div', { className: 'dsh-sd-group', key: 'dsh-sd-ungrouped' },
                      h('div', { className: 'dsh-sd-group-main' },
                        h('div', { className: 'dsh-sd-group-title' }, t('cleanupUngrouped')),
                        h('div', { className: 'dsh-sd-group-meta' }, t('cleanupUngroupedHint')),
                      ),
                      h('span', { className: 'dsh-sd-count' },
                        (bridge.ungroupedArchived ?? 0) > 0
                          ? t('cleanupCountTotal', { n: ungroupedIds.length })
                          : t('cleanupCount', { n: bridge.ungroupedVisible ?? ungroupedIds.length }),
                        (bridge.ungroupedArchived ?? 0) > 0
                          ? ` · ${t('cleanupArchivedTag', { m: bridge.ungroupedArchived })}`
                          : '',
                        (() => {
                          const busy = ungroupedIds.filter(isBusy).length
                          return busy > 0 ? ` · ${t('cleanupBusyTag', { n: busy })}` : ''
                        })()),
                      h('button', {
                        type: 'button',
                        className: 'dsh-sd-mini',
                        disabled: ungroupedIds.filter(isBusy).length > 0 || progress !== null,
                        title: ungroupedIds.filter(isBusy).length > 0
                          ? t('cleanupBusyBlocked', { n: ungroupedIds.filter(isBusy).length })
                          : undefined,
                        onClick: () => {
                          setError(null)
                          setTarget({ ungrouped: true, title: t('cleanupUngrouped'), sessionIds: ungroupedIds })
                        },
                      }, t('cleanupAction')),
                    ),
                  )
                  : null,
                h('div', { className: 'dsh-sd-footer' },
                  h('button', {
                    type: 'button', className: 'dsh-sd-btn',
                    onClick: () => publishCleanup({ open: false }),
                  }, t('cleanupClose')),
                ),
              )
              : h(React.Fragment, null,
                h('h2', { className: 'dsh-sd-title' },
                  t('cleanupConfirmTitle', { title: target.title || target.path || target.workspaceId || '' })),
                h('p', { className: 'dsh-sd-desc' }, t('cleanupConfirmDesc', { n: target?.sessionIds?.length ?? 0 })),
                target?.ungrouped === true
                  ? ((bridge.ungroupedArchived ?? 0) > 0
                    ? h('p', { className: 'dsh-sd-note' }, t('cleanupArchivedNote', { m: bridge.ungroupedArchived }))
                    : null)
                  : ((target?.archived ?? 0) > 0
                    ? h('p', { className: 'dsh-sd-note' }, t('cleanupArchivedNote', { m: target.archived }))
                    : null),
                progress !== null ? h('p', { className: 'dsh-sd-note' }, t('cleanupWorking', progress)) : null,
                error !== null ? h('p', { className: 'dsh-sd-warn' }, error) : null,
                target?.ungrouped === true
                  ? null
                  : h('p', { className: 'dsh-sd-note' }, t('cleanupButtonHints')),
                h('div', { className: 'dsh-sd-footer' },
                  h('button', {
                    type: 'button', className: 'dsh-sd-btn', disabled: progress !== null,
                    onClick: () => { if (progress === null) { setTarget(null); setError(null) } },
                  }, t('cancel')),
                  target?.ungrouped === true
                    ? null
                    : h('button', {
                      type: 'button', className: 'dsh-sd-btn', disabled: progress !== null,
                      onClick: () => { if (progress === null) void cleanWorkspaceAndRemove(target) },
                    }, progress !== null ? t('deleting') : t('cleanupActionRemove')),
                  h('button', {
                    type: 'button', className: 'dsh-sd-btn', 'data-danger': true, disabled: progress !== null,
                    onClick: () => {
                      if (progress !== null) return
                      if (target?.ungrouped === true) void cleanUngrouped(target.sessionIds ?? [])
                      else void cleanWorkspace(target)
                    },
                  }, progress !== null ? t('deleting') : t('confirmAction')),
                ),
              ),
          ),
        ),
        toastNode,
      )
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
            { name: 'sidebar.footer.action', id: 'dsh-session-clean', order: 20, label: () => t('cleanupFooter') },
            (props) => h(CleanupFooterAction, { ...props, t }),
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

        // Cleanup panel rides its own overlay cell (order 10) so it sits above
        // the per-session dialog layer and reads as a separate surface.
        // NOTE: the owner passes the standard hooks (`useWorkspaces`,
        // `useSessionStatus`, …) as props — they must be forwarded.
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'dsh-session-clean-cleanup', order: 10 },
            (props) => h(CleanupPanel, { ...props, t, ctx }),
          ),
        )
      },
    }
  },
})
