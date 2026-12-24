/**
 * SQLite Segment store cleanup for DSH 0.3+.
 *
 * DSH 0.3 ships an opt-in SQLite persistence provider. A profile that selects
 * it keeps sessions in `sessions/.segments/sessions.sqlite` plus one routing
 * record per session (`sessions/.segments/<sha256(id)>.json`); the built-in
 * profiles stay on per-session JSONL directories and have no Segment store at
 * all. A deleted session that keeps its row/record here is still returned by
 * `sessionPersistence.list()`, which is what makes it reappear in the sidebar
 * (and land in "Ungrouped" once the workspace registry no longer owns it).
 * This module removes every row that belongs to the session and only to the
 * session: a Segment shared with a forked session (its path still belongs to
 * another session) is kept.
 *
 * Order matters. A routing record whose row is gone makes `list()` fail for
 * EVERY session, so nothing in the database is touched before the record is
 * set aside: it is renamed to a tombstone first and put back when the
 * transaction fails. The store's schema keeps `events` and `segment_paths`
 * append-only with triggers. Deleting a whole session therefore drops those
 * two delete guards inside the same write transaction and restores them before
 * the commit; a rollback restores them too. Reads/list are unaffected (the
 * schema change is only visible inside the transaction until commit).
 */

import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** Tables that carry a `segment_id` reference and hold per-Segment data. */
const SEGMENT_SIDE_TABLES = ['llm_calls', 'tool_calls', 'tool_results', 'compactions']

/** Delete guards recreated verbatim after an orphan Segment is erased. */
const EVENTS_NO_DELETE = 'CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, \'events are append-only\'); END'
const PATHS_NO_DELETE = 'CREATE TRIGGER IF NOT EXISTS paths_no_delete BEFORE DELETE ON segment_paths BEGIN SELECT RAISE(ABORT, \'segment ancestry is immutable\'); END'

/** Schema version DSH 0.3.0-rc.5 writes into `PRAGMA user_version`. */
const SCHEMA_VERSION = 3

/** Application id DSH writes into the store header (ASCII `DSPC`). */
const APPLICATION_ID = 0x44535043

/** Suffix of the routing record while the rows it routes are being erased. */
const TOMBSTONE_SUFFIX = '.deleting'

/** How long a database locked by another writer is waited for, in milliseconds. */
const BUSY_TIMEOUT_MS = 5000

/**
 * @param {string} id - session id.
 * @returns {string} SHA-256 hex of the id (routing record name).
 */
const sha256 = (id) => createHash('sha256').update(id).digest('hex')

/**
 * @param {unknown} value - candidate path.
 * @returns {string|undefined} the value when it is a non-empty string.
 */
const text = (value) => (typeof value === 'string' && value !== '' ? value : undefined)

/**
 * Resolve the SQLite Segment store. Prefer the live persistence service's
 * own paths (the configured root may differ from `$DSH_HOME/sessions`); fall
 * back to the default layout under the provider's root, or under the DSH home.
 *
 * The two flags name the backend in effect. The SQLite provider exposes
 * `sqlite.path` (plus `directory` and `rootPath`); the JSONL provider only
 * exposes `root`, so a service without `sqlite.path` is a JSONL profile.
 * @param {object|undefined} persistence - live `sessionPersistence` service.
 * @param {string} dshHome - resolved DSH home.
 * @param {string} sessionId - a `session-<uuid>` id.
 * @returns {{ database: string, directory: string, marker: string, archiveDirectory: string, providerKnown: boolean, sqliteEnabled: boolean }}
 */
export function segmentStorePaths(persistence, dshHome, sessionId) {
  const providerKnown = persistence !== null && persistence !== undefined
  const sqliteEnabled = text(persistence?.sqlite?.path) !== undefined
  const sessions = text(persistence?.root) ?? text(persistence?.rootPath) ?? join(dshHome, 'sessions')
  const directory = text(persistence?.directory) ?? join(sessions, '.segments')
  const database = text(persistence?.sqlite?.path) ?? join(directory, 'sessions.sqlite')
  return {
    directory,
    database,
    marker: join(directory, `${sha256(sessionId)}.json`),
    archiveDirectory: `${database}.cold`,
    providerKnown,
    sqliteEnabled,
  }
}

/** Read a routing record and report whether it really names this session. */
async function readMarker(markerPath, sessionId) {
  try {
    const parsed = JSON.parse(await readFile(markerPath, 'utf8'))
    return { present: true, matches: parsed?.id === sessionId, database: parsed?.database }
  } catch {
    return { present: existsSync(markerPath), matches: false }
  }
}

/**
 * Import `node:sqlite` lazily: a runtime without it must still load this
 * module, it just cannot erase a Segment store.
 * @returns {Promise<{ DatabaseSync?: Function, error?: unknown }>} the constructor, or the import error.
 */
async function loadDatabaseSync() {
  try {
    return { DatabaseSync: (await import('node:sqlite')).DatabaseSync }
  } catch (error) {
    return { error }
  }
}

/**
 * Refuse a store this module does not know how to erase. Only the schema DSH
 * 0.3.0-rc.5 writes is touched: a future version may move or split rows.
 * @param {object} db - open connection.
 * @returns {string|null} the refusal reason, or null for a known store.
 */
function unsupportedReason(db) {
  const version = db.prepare('PRAGMA user_version').get()?.user_version
  if (version !== SCHEMA_VERSION) return `unsupported segment store schema version ${String(version)}`
  const applicationId = db.prepare('PRAGMA application_id').get()?.application_id
  if (applicationId !== APPLICATION_ID) {
    return `unsupported segment store application id 0x${Number(applicationId).toString(16)}`
  }
  return null
}

/**
 * Open the store and preflight it. Nothing is written: an absent database, a
 * runtime without `node:sqlite` and an unknown schema all resolve here,
 * before the caller touches a single row.
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {{ busyTimeoutMs?: number }} options - caller overrides.
 * @returns {Promise<{ state: string, supported: boolean, detail: string, db?: object }>} `ready` carries the
 *   open connection; every other state has already closed it.
 */
async function openKnownStore(paths, options) {
  if (!existsSync(paths.database)) return { state: 'no-store', supported: true, detail: 'no-segment-store' }
  const { DatabaseSync, error } = await loadDatabaseSync()
  if (error !== undefined) {
    return { state: 'unavailable', supported: false, detail: `node:sqlite unavailable: ${error?.message ?? error}` }
  }
  let db
  try {
    db = new DatabaseSync(paths.database)
  } catch (openError) {
    return { state: 'failed', supported: true, detail: `segment cleanup failed: ${openError?.message ?? openError}` }
  }
  const refuse = (state, supported, detail) => {
    try { db.close() } catch { /* the connection is being discarded anyway */ }
    return { state, supported, detail }
  }
  const timeout = options?.busyTimeoutMs
  try {
    db.exec(`PRAGMA busy_timeout = ${Number.isFinite(timeout) && timeout >= 0 ? Math.trunc(timeout) : BUSY_TIMEOUT_MS}`)
    const refusal = unsupportedReason(db)
    if (refusal !== null) return refuse('unsupported', false, refusal)
  } catch (preflightError) {
    return refuse('failed', true, `segment cleanup failed: ${preflightError?.message ?? preflightError}`)
  }
  return { state: 'ready', supported: true, detail: 'ready', db }
}

/**
 * Delete the session's rows through an open, preflighted connection.
 * @param {object} db - open connection that passed {@link unsupportedReason}.
 * @param {string} sessionId - the session to erase.
 * @returns {{ orphan: number[], archives: string[], sessionKey?: number }} the Segments erased and the
 *   cold archives they named.
 */
function deleteSessionRows(db, sessionId) {
  // Only tables actually present in this build are touched; the read
  // below tolerates a build that dropped one of the derived tables.
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name))
  const sideTables = SEGMENT_SIDE_TABLES.filter((name) => tables.has(name))

  let orphan = []
  const archives = []
  let sessionKey
  db.exec('BEGIN IMMEDIATE')
  try {
    const row = db.prepare('SELECT session_key, head_segment_id FROM sessions WHERE session_id = ?').get(sessionId)
    if (row !== undefined) {
      sessionKey = row.session_key
      const candidateIds = db.prepare('SELECT member_id AS id FROM segment_paths WHERE segment_id = ?')
        .all(row.head_segment_id).map((entry) => entry.id)
      // Removing the session row first makes its head Segment first-class
      // garbage; membership in any other remaining session's path decides
      // whether a Segment is shared.
      db.prepare('DELETE FROM sessions WHERE session_id = ?').run(sessionId)
      const used = db.prepare(`SELECT 1 AS x FROM segment_paths p
        JOIN sessions s ON s.head_segment_id = p.segment_id
        WHERE p.member_id = ? LIMIT 1`)
      orphan = candidateIds.filter((id) => used.get(id) === undefined).sort((a, b) => b - a)
      if (orphan.length > 0) {
        // Cold archives are optional: a build without the table keeps none.
        const cold = tables.has('cold_segments')
          ? db.prepare('SELECT archive FROM cold_segments WHERE segment_id = ?')
          : undefined
        for (const id of orphan) {
          const entry = cold?.get(id)
          if (entry?.archive !== undefined) archives.push(entry.archive)
        }
        db.exec('DROP TRIGGER IF EXISTS events_no_delete')
        db.exec('DROP TRIGGER IF EXISTS paths_no_delete')
        for (const id of orphan) {
          for (const name of sideTables) db.prepare(`DELETE FROM "${name}" WHERE segment_id = ?`).run(id)
          if (tables.has('cold_segments')) db.prepare('DELETE FROM cold_segments WHERE segment_id = ?').run(id)
          db.prepare('DELETE FROM events WHERE segment_id = ?').run(id)
        }
        // A Segment's path rows go with it, as do rows of any other head
        // whose ancestor it was (none remain by the orphan test).
        for (const id of orphan) {
          db.prepare('DELETE FROM segment_paths WHERE segment_id = ?').run(id)
          db.prepare('DELETE FROM segment_paths WHERE member_id = ?').run(id)
        }
        // Child ids are always greater than their parent's (AUTOINCREMENT
        // insertion order), so descending id deletes children before parents.
        for (const id of orphan) db.prepare('DELETE FROM segments WHERE segment_id = ?').run(id)
        db.exec(EVENTS_NO_DELETE)
        db.exec(PATHS_NO_DELETE)
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    try { db.exec('ROLLBACK') } catch { /* rollback restores the delete guards */ }
    throw error
  }
  return { orphan, archives, sessionKey }
}

/**
 * Remove the cold archives of the erased Segments once their rows are
 * committed. A failure only leaves a file behind, so it is logged, not reported.
 * @param {string} archiveDirectory - `<database>.cold`.
 * @param {string[]} archives - archive names named by the erased Segments.
 * @param {string[]} removed - collects the files that did go.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @returns {Promise<void>}
 */
async function removeArchives(archiveDirectory, archives, removed, log) {
  for (const archive of archives) {
    const target = join(archiveDirectory, `${archive}.jsonl.zst`)
    if (!existsSync(target)) continue
    try {
      await rm(target, { force: true })
      removed.push(target)
    } catch (error) {
      await log(`segment 冷归档删除失败 ${target}: ${error?.message ?? error}`)
    }
  }
}

/**
 * Shape a non-`ready` {@link openKnownStore} result like a cleanup outcome.
 * Only an absent store counts as success: there was nothing to erase.
 * @param {object} store - the non-`ready` result.
 * @param {string[]} removed - paths removed so far.
 * @param {string} backend - backend to name in the result.
 * @returns {{ ok: boolean, supported: boolean, backend: string, removed: string[], detail: string }}
 */
const refusedOutcome = (store, removed, backend) => ({
  ok: store.state === 'no-store',
  supported: store.supported,
  backend,
  removed,
  detail: store.detail,
})

/**
 * Erase one session from the Segment store, whatever backend the profile
 * uses. This is the entry the Host calls; it decides from the live provider
 * and the routing record whether there is anything to do:
 *
 *   * JSONL profile without a routing record: nothing is opened or written;
 *   * a record that names another session (or cannot be read) is left alone;
 *   * an unknown schema is refused before anything is touched;
 *   * otherwise the record is set aside as a tombstone, the rows go in one
 *     transaction, and the record is put back when that transaction fails —
 *     a record whose row is gone breaks `list()` for every session.
 *
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {string} sessionId - the session to erase.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @param {{ busyTimeoutMs?: number }} [options] - `busyTimeoutMs` overrides the lock wait (tests).
 * @returns {Promise<{ ok: boolean, supported: boolean, backend: string, removed: string[], detail: string }>} outcome.
 */
export async function eraseSegmentSession(paths, sessionId, log, options = {}) {
  const marker = await readMarker(paths.marker, sessionId)
  if (marker.present && !marker.matches) {
    await log(`segment marker 不属于该会话，跳过: ${paths.marker}`)
    return { ok: false, supported: true, backend: 'sqlite', removed: [], detail: 'segment marker 不属于该会话（或无法读取）' }
  }
  // A routing record means the session lives in SQLite whatever the profile
  // says now (it may have been switched back to JSONL in the meantime).
  const backend = marker.present || paths.sqliteEnabled ? 'sqlite' : paths.providerKnown ? 'jsonl' : 'unknown'
  if (!marker.present && paths.providerKnown && !paths.sqliteEnabled) {
    return { ok: true, supported: true, backend, removed: [], detail: 'not-enabled' }
  }

  const tombstone = `${paths.marker}${TOMBSTONE_SUFFIX}`
  const removed = []
  if (!existsSync(paths.database)) {
    // Without its database the record routes to nothing, and that is exactly
    // the state `list()` refuses, so the record goes even though no row can.
    if (marker.present) {
      try {
        await rm(paths.marker, { force: true })
        removed.push(paths.marker)
      } catch (error) {
        return { ok: false, supported: true, backend, removed, detail: `segment marker cleanup failed: ${error?.message ?? error}` }
      }
    }
    return { ok: true, supported: true, backend, removed, detail: 'no-segment-store' }
  }

  const store = await openKnownStore(paths, options)
  if (store.state !== 'ready') return refusedOutcome(store, removed, backend)
  const { db } = store
  try {
    if (marker.present) {
      try {
        await rename(paths.marker, tombstone)
      } catch (error) {
        return { ok: false, supported: true, backend, removed, detail: `segment marker cleanup failed: ${error?.message ?? error}` }
      }
    }
    // A tombstone without its record is what an interrupted earlier attempt
    // leaves behind; its rows are still here, so this run simply continues.
    let erased
    try {
      erased = deleteSessionRows(db, sessionId)
    } catch (error) {
      // The rows are exactly as they were (the transaction rolled back), so the
      // record returns to its own name and the session stays listed for a retry.
      let restored = !marker.present
      let restoreError
      if (marker.present) {
        try {
          await rename(tombstone, paths.marker)
          restored = true
        } catch (renameError) {
          restored = false
          restoreError = renameError
        }
      }
      return {
        ok: false,
        supported: true,
        backend,
        removed: restored ? removed : [...removed, paths.marker],
        detail: `segment cleanup failed: ${error?.message ?? error}`
          + (restored ? '；marker 已恢复' : `；marker 恢复失败: ${restoreError?.message ?? restoreError}`),
      }
    }
    if (existsSync(tombstone)) {
      removed.push(...(marker.present ? [paths.marker] : []))
      try {
        await rm(tombstone, { force: true })
      } catch (error) {
        // Harmless (the provider ignores names that do not end in `.json`), and
        // the next attempt sweeps it; still worth a line in the log.
        await log(`segment 墓碑删除失败 ${tombstone}: ${error?.message ?? error}`)
      }
    }
    if (erased.orphan.length > 0) {
      await log(`segment 清理: session=${sessionId} key=${erased.sessionKey} 独占段=${erased.orphan.length}`)
      removed.push(`segments(${erased.orphan.length})`)
    }
    await removeArchives(paths.archiveDirectory, erased.archives, removed, log)
    return { ok: true, supported: true, backend, removed, detail: erased.orphan.length > 0 ? 'removed' : 'no-row' }
  } finally {
    try { db.close() } catch { /* ignore */ }
  }
}

/**
 * Remove every Segment-store row that belongs exclusively to one session.
 * Rows only: the caller manages the routing record. The Host itself uses
 * {@link eraseSegmentSession}; this stays exported for direct use and tests.
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {string} sessionId - the session to erase.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @returns {Promise<{ ok: boolean, supported: boolean, backend: string, removed: string[], detail: string }>}
 */
export async function eraseFromSegmentStore(paths, sessionId, log) {
  const removed = []
  const store = await openKnownStore(paths, {})
  if (store.state !== 'ready') return refusedOutcome(store, removed, 'sqlite')
  const { db } = store
  try {
    const erased = deleteSessionRows(db, sessionId)
    if (erased.orphan.length > 0) {
      await log(`segment 清理: session=${sessionId} key=${erased.sessionKey} 独占段=${erased.orphan.length}`)
      removed.push(`segments(${erased.orphan.length})`)
    }
    await removeArchives(paths.archiveDirectory, erased.archives, removed, log)
    return { ok: true, supported: true, backend: 'sqlite', removed, detail: erased.orphan.length > 0 ? 'removed' : 'no-row' }
  } catch (error) {
    return { ok: false, supported: true, backend: 'sqlite', removed, detail: `segment cleanup failed: ${error?.message ?? error}`, error }
  } finally {
    try { db.close() } catch { /* ignore */ }
  }
}

/**
 * Remove the routing record before the database rows are touched. A record
 * that names another session/database (or cannot be read) is left alone and
 * reported as a failure so the caller can stop without orphaning the marker.
 * Rows only in the other direction: the caller deletes them. The Host itself
 * uses {@link eraseSegmentSession}; this stays exported for direct use and tests.
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {string} sessionId - the session to erase.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @returns {Promise<{ ok: boolean, backend: string, removed: string[], detail: string }>} outcome.
 */
export async function eraseSegmentMarker(paths, sessionId, log) {
  const removed = []
  const marker = await readMarker(paths.marker, sessionId)
  if (!marker.present) return { ok: true, backend: 'sqlite', removed, detail: 'no-marker' }
  if (!marker.matches) {
    await log(`segment marker 不属于该会话，跳过: ${paths.marker}`)
    return { ok: false, backend: 'sqlite', removed, detail: 'segment marker 不属于该会话（或无法读取）' }
  }
  try {
    await rm(paths.marker, { force: true })
    removed.push(paths.marker)
    return { ok: true, backend: 'sqlite', removed, detail: 'removed' }
  } catch (error) {
    await log(`segment marker 删除失败 ${paths.marker}: ${error?.message ?? error}`)
    return { ok: false, backend: 'sqlite', removed, detail: `segment marker cleanup failed: ${error?.message ?? error}` }
  }
}
