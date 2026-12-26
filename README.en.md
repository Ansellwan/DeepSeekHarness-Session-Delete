# DeepSeekHarness Session Delete

[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/ansellwan/deepseekharness-session-delete)
[![npm](https://img.shields.io/npm/v/dsh-session-clean?label=npm)](https://www.npmjs.com/package/dsh-session-clean)
[![downloads](https://img.shields.io/npm/dm/dsh-session-clean?label=downloads)](https://www.npmjs.com/package/dsh-session-clean)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

[Changelog](CHANGELOG.md) · [Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [简体中文](README.md)

DeepSeek Harness can archive, rename and fork a conversation — but it cannot **delete** one. This plugin fills the gap: single deletes that are real, batch deletes, and a whole workspace cleaned out in one go.

## Three entry points, one for every delete

| You want to… | Click | What happens |
|---|---|---|
| Delete one session | the row's `⋯` → **Delete session** | one confirmation, data included; a running session greys out by itself |
| Delete several at once | **Organize** at the sidebar foot → tick → **Delete N** | exactly the ticked ones go, after a whole-batch pre-flight |
| Empty a whole workspace | **Organize** → Pick by group → **Clean and remove group** | archived sessions included, then the group is unregistered |

Why it is safe to trust: a confirmation in front of every delete; running sessions cannot be touched; a delete that did not fully land is reported, never dressed up as success; no network, no telemetry.

<img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png" width="260" alt="Delete session in the session menu"> <img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-menu.png" width="260" alt="The Pick by group menu">
<img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-group.png" width="260" alt="The panel with a whole group selected"> <img src="https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-remove-confirm.png" width="260" alt="The Clean and remove group confirmation">

## Install

Tested on both the desktop app and the browser form (`dsh web`). **Restart DSH** afterwards (the desktop build has no hot reload; for `dsh web`, restart the process).

```bash
# Desktop app
dsh plugin --profile desktop add dsh-session-clean

# Browser form (dsh web)
dsh plugin --profile web add dsh-session-clean

# Straight from GitHub (when you want the latest commit)
dsh plugin --profile desktop add github:Ansellwan/DeepSeekHarness-Session-Delete
```

Upgrades need an explicit version (`add` does not upgrade by itself); uninstalling is one command:

```bash
dsh plugin --profile desktop add dsh-session-clean@<version>   # upgrade
dsh plugin --profile desktop remove dsh-session-clean         # uninstall
```

## Delete one session

Hover a session row, open `⋯`, and the red **Delete session** is the last item (after pin / rename / fork / archive).

- It greys out by itself while that session is busy (replying, or waiting for your approval or answer); wait for it to stop.
- Archived sessions can be deleted too — clearing the archive out is the main reason people install this.
- One confirmation dialog says exactly what goes. The session you are viewing can be deleted as well; the view then moves to a fresh session in the same workspace.
- It deletes for real: the row, its registration and its data on disk. If a full delete is not possible this time, the plugin hides the session for now and **tells you so** — it never pretends.

![Delete session in the session menu](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo.png) ![Confirmation dialog](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-confirm.png)

## Batch tidy-up

Click **Organize** at the sidebar foot to enter batch selection mode. Every deletable session gets a rounded checkbox before its title, and selected rows receive a quiet danger tint. Running, waiting-for-input and archived rows keep their native status dots and never show a checkbox. The expanded sidebar footer becomes the selection panel in place, so it never covers the message composer.

![The Organize entry at the sidebar foot](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-entry.png)

1. **Open the panel.** With nothing ticked it only says 'Tick the box before a session'; the delete button stays disabled.

   ![The panel with nothing selected](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-empty.png)

2. **Tick the sessions to delete.** Ticked the wrong row? Untick it. **Deselect** clears every tick. The panel shows **N selected** live and the button becomes **Delete N**.

   ![Three sessions ticked](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-batch.png)

3. **Confirm once.** The confirmation lists the selected titles and their workspaces — past six rows the list scrolls inside the box, so every selected session can be reviewed — and calls out the open session explicitly. `Esc` or **Cancel** closes it.

   ![The delete confirmation](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm.png) ![Ten selected: the list scrolls inside the box, scrollbar on the right](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-confirm-scroll.png)

4. **Done.** The whole-batch pre-flight runs first — any running member cancels everything — then the delete endpoint serially with a progress bar; successful rows leave the selection immediately, failures list their exact reasons and stay selected. A toast reports 'Deleted N sessions' and the panel closes.

   ![The completion toast](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-done.png)

**Pick by group ▾** is a small menu:

- Its first item, **Select shown N**, picks the deletable sessions currently rendered in the list: it spans every group, and skips rows collapsed under 'show N more' as well as running sessions. Once everything shown is ticked it flips to **Deselect shown**.
- Below that, every workspace gets a row: the number is its deletable count (collapsed rows included, running ones excluded); 'M hidden' marks archived sessions — **Delete N leaves them alone; only Clean and remove group deletes them**; 'N running' means the group has busy sessions and cannot be picked whole.
- Clicking a group selects the whole group; clicking again drops it.

![The Pick by group menu: select shown, each workspace's deletable count, the archived hint](https://raw.githubusercontent.com/Ansellwan/DeepSeekHarness-Session-Delete/main/docs/demo-organize-menu.png)

In the narrow rail the panel collapses to a count badge that exits batch mode on click.

## Clean and remove group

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

## What deleting actually does

1. **The data is gone for good.** Unlike archive, there is no undo and no recycle bin.
2. **Sessions that are open right now can be deleted too.** The row disappears from the sidebar immediately — no restart, and refreshing the page does not bring it back. If it was the conversation you were looking at, the view moves on to a fresh session in the same workspace.
3. **If a full delete is not possible**, the plugin only hides the session for now and tells you so. It never pretends to have deleted something it could not.

| | |
|---|---|
| ✅ Deleted | The conversation itself; its row and exclusive Segments/events in the DSH 0.3+ SQLite Segment store (Segments shared with a fork are kept) and its routing marker; cached title / outline / token stats; oversized tool output spilled to disk; and its entries in the sidebar bookkeeping (grouping, pin, archive) |
| ❌ Left alone | Attachments under `~/.dsh/attachments/` — they are stored by content hash and can be shared by several conversations, so deleting one session's copy could damage another conversation |
| ❌ Left alone | This plugin's own log (`~/.dsh/logs/session-delete.log`) — it records what was deleted |
| ❌ Left alone | Copies that other plugins make into their own databases |

Until the DSH process exits, an empty session object stays in memory — DSH offers no official way to clear it. It no longer shows up in any list, and it is gone after a restart.

## FAQ

- **Can I get a deleted session back?** No. There is no undo.
- **Can I delete a session that is replying right now?** No — the action is blocked until it stops, and it tells you why.
- **It said "hidden for now" — what does that mean?** That DSH build does not allow a full removal, so the plugin hid the session instead of lying to you. The row disappears for good after you restart DSH.
- **What if I delete the session I am looking at?** It works; the view moves to a fresh session in the same workspace, so you are not left on an empty page.
- **Why does Delete N leave archived sessions alone?** On purpose: what you cannot see does not ride along with a batch — you delete exactly what you ticked. To clear archived sessions too, use **Clean and remove group**; its confirmation names the count.
- **Can it damage another conversation?** No. Only files belonging to the target sessions are touched.
- **Do I have to restart after deleting?** No.
- **Does it talk to the internet?** No network calls, no telemetry.

## Compatibility

| | |
|---|---|
| DeepSeek Harness | `0.2.0-rc.2` tested at launch; `0.2.2-rc.5` — the author's daily driver; `0.3.0-rc.5` — the 1.8.0 Organize entry, tested on desktop and web |
| Profile | **desktop and the browser form (`dsh web`) are both tested and supported.** Older builds are expected to work but were not individually tested — feedback welcome |
| Node | ≥ 18 (ships with the DSH runtime) |
| Capability class | UI & experience |

**Storage backends.** DSH keeps sessions as JSONL by default; a profile that explicitly enables `@deepseek-ai/dsh-session-persistence-sqlite` stores them in a SQLite Segment store instead. Both are supported and told apart automatically at delete time — nothing to configure:

- **SQLite not enabled (default):** only the session directory, its cache record and its spilled files are deleted; no Segment store file is touched.
- **SQLite enabled:** the session's rows, exclusive Segments and routing marker are removed on top (Segments shared with a fork are kept).
- **Unknown store schema** (e.g. DSH changed the layout after an upgrade): the store is not touched at all and you are told; delete again once the plugin supports that schema.
- **The store step fails** (file in use, database locked): the routing marker is put back unchanged, the session stays in the list, and deleting it again later works.
- **A data file cannot be deleted:** it is reported on its own and does not count as success — in batch delete too.

Two limits: several DSH processes writing the same storage directory at once (e.g. the desktop app and `dsh web` together) are not supported; profiles that share one sessions directory must use the same storage backend and the same plugin version.

## Permissions & privacy

- Opens one **local-only** HTTP route inside your own DSH process, behind DSH's own connection trust check — outside connections cannot reach it.
- Deletes only the target sessions' own data: `~/.dsh/sessions/…`, their rows in `~/.dsh/sessions/.segments/sessions.sqlite`, `~/.dsh/storages/session_projcache/…`, and their spilled-output folders inside the temp directory.
- No network calls, no telemetry, no external services.

## Technical notes (for developers)

- **Client half (`client.js`)**
  - Registers an `order: 500` row in the official slot list `sidebar.workspaces.session.menu.item` — the same list as the built-in pin=100 / rename=200 / fork=300 / archive=400; a supported extension point.
  - Busy state comes from the host-injected `useSessionStatus` snapshot; the confirmation dialog lives in the frame-wide `shell.overlay` slot, so closing the menu cannot kill it.
  - Renders a rounded checkbox through `sidebar.session.row.leading` on idle, non-archived, non-blank rows; running rows keep the native status dot.
  - Only the sidebar foot action has `useSessions` / `useWorkspaces` / `useSessionStatus`, so it publishes every session's selectability (tickable / taken only by Clean and remove group / busy) plus the live group list into one module-level selection store read by the row checkboxes, the selection panel and the group menu.
  - A group pick selects only the tickable members — archived and blank sessions stay out, so **Delete N** deletes exactly N; the selection counts as one whole group only when it covers every tickable member and nothing in the group is running, which is when **Clean and remove group** appears. That action alone takes the archived and blank members as extras (named in its confirmation).
  - Execution reuses the existing `/_dsh-session-clean/delete` route serially behind the `/precheck` whole-batch gate; every session keeps its own transaction and failure boundary, and failures stay selected with their reasons. The group is unregistered through the shipped `workspaces.delete` only after a fully clean run.
  - Depends on `sidebar.session.row.leading`; older DSH builds without that slot simply do not mount the multi-select controls, and single delete keeps working.
- **Host half (`index.js`)**
  - Registers a private `/_dsh-session-clean` route that re-probes the session before deleting.
  - Deletion runs in a fixed order:
    1. Unload the session from the Host's live store.
    2. Remove it from the workspace registry (global archive / pinned sets + each workspace's session list).
    3. Erase the durable files (log directory, `session_projcache` record, spill directory).
    4. On DSH 0.3+, clean the SQLite Segment store (`segment-store.js`): preflight the store (`user_version` / `application_id`) and touch nothing when it is not a schema this plugin knows; rename the matching SHA-256 routing marker to a tombstone, then inside one transaction delete the session row and its exclusive Segments / `events` / derived tables / `segment_paths` / cold archive and restore the temporarily dropped delete guards; after the commit the tombstone goes, and a failed transaction renames the marker back. A profile that never enabled SQLite skips this step entirely. Cleanup failures are returned in the response instead of being reported as a clean delete.
  - Registry writes go through the same open storage-domain handle the registry itself holds — writes persist and emit the change event the sidebar refreshes from.
- **Unloading a resident session** uses the framework's own teardown primitive, `SessionStore.liveEntryFor(session).detach()` — the same `store.delete` + `session/disposed` an owner's unload performs. That event is what the session controller turns into `api-session/removed`, which makes the browser drop the row for real and closes the session's log writer, so the transcript cannot be re-persisted. `liveEntryFor` / `detachEntered` are internal (absent from the generated API catalog), so each step is capability-probed; any failure falls back to a reported hide instead of a silent lie.
- **Why the projection cache is handled separately**: it is a write-back, self-healing cache whose real table is `sessions`, keyed by the full session id. The key must be deleted through the active domain — deleting the file alone is not enough, the in-memory row remains and the next checkpoint writes the file back.
- **Upgrade safety**: does not modify `app.asar` and does not patch any official loader entry.

## License

MIT

---

<div align="center">

[Changelog](CHANGELOG.md) · [Feedback](https://github.com/Ansellwan/DeepSeekHarness-Session-Delete/issues) · [简体中文](README.md)

</div>
