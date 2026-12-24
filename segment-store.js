/**
 * SQLite Segment store cleanup for DSH 0.3+.
 *
 * DSH 0.3 persists sessions in `sessions/.segments/sessions.sqlite` plus one
 * routing record per session (`sessions/.segments/<sha256(id)>.json`) and no
 * longer only in per-session JSONL directories. A deleted session that keeps
 * its row/marker here is still returned by `sessionPersistence.list()`, which
 * is what makes it reappear in the sidebar (and land in "Ungrouped" once the
 * workspace registry no longer owns it). This module removes every row that
 * belongs to the session and only to the session: a Segment shared with a
 * forked session (its path still belongs to another session) is kept.
 *
 * The store's schema keeps `events` and `segment_paths` append-only with
 * triggers. Deleting a whole session therefore drops those two delete guards
 * inside the same write transaction and restores them byte-for-byte before
 * the commit; a rollback restores them too. Reads/list are unaffected (the
 * schema change is only visible inside the transaction until commit).
 */

import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** Tables that carry a `segment_id` reference and hold per-Segment data. */
const SEGMENT_SIDE_TABLES = ['llm_calls', 'tool_calls', 'tool_results', 'compactions']

/** Delete guards recreated verbatim after an orphan Segment is erased. */
const EVENTS_NO_DELETE = 'CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, \'events are append-only\'); END'
const PATHS_NO_DELETE = 'CREATE TRIGGER IF NOT EXISTS paths_no_delete BEFORE DELETE ON segment_paths BEGIN SELECT RAISE(ABORT, \'segment ancestry is immutable\'); END'

/**
 * @param {string} id - session id.
 * @returns {string} SHA-256 hex of the id (routing record name).
 */
const sha256 = (id) => createHash('sha256').update(id).digest('hex')

/**
 * Resolve the SQLite Segment store. Prefer the live persistence service's
 * own paths (the configured root may differ from `$DSH_HOME/sessions`); fall
 * back to the default layout.
 * @param {object|undefined} persistence - live `sessionPersistence` service.
 * @param {string} dshHome - resolved DSH home.
 * @returns {{ database: string, directory: string, marker: string, archiveDirectory: string }}
 */
export function segmentStorePaths(persistence, dshHome, sessionId) {
  const directory = typeof persistence?.directory === 'string' && persistence.directory !== ''
    ? persistence.directory
    : join(dshHome, 'sessions', '.segments')
  const database = typeof persistence?.sqlite?.path === 'string' && persistence.sqlite.path !== ''
    ? persistence.sqlite.path
    : join(directory, 'sessions.sqlite')
  return {
    directory,
    database,
    marker: join(directory, `${sha256(sessionId)}.json`),
    archiveDirectory: `${database}.cold`,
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
 * Remove every Segment-store row that belongs exclusively to one session.
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {string} sessionId - the session to erase.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @returns {Promise<{ ok: boolean, supported: boolean, removed: string[], detail: string }>}
 */
export async function eraseFromSegmentStore(paths, sessionId, log) {
  const removed = []
  if (!existsSync(paths.database)) {
    return { ok: true, supported: true, removed, detail: 'no-segment-store' }
  }

  let DatabaseSync
  try {
    ({ DatabaseSync } = await import('node:sqlite'))
  } catch (error) {
    return { ok: false, supported: false, removed, detail: `node:sqlite unavailable: ${error?.message ?? error}` }
  }

  const db = new DatabaseSync(paths.database)
  db.exec('PRAGMA busy_timeout = 5000')
  try {
    const version = db.prepare('PRAGMA user_version').get()?.user_version
    if (version !== 3) {
      return { ok: false, supported: false, removed, detail: `unsupported segment store schema version ${String(version)}` }
    }
    // Only tables actually present in this build are touched; the read
    // below tolerates a build that dropped one of the derived tables.
    const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name))
    const sideTables = SEGMENT_SIDE_TABLES.filter((name) => tables.has(name))

    let orphan = []
    let archives = []
    let sessionKey
    db.exec('BEGIN IMMEDIATE')
    try {
      const row = db.prepare('SELECT session_key, head_segment_id FROM sessions WHERE session_id = ?').get(sessionId)
      if (row === undefined) {
        db.exec('COMMIT')
      } else {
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
          const cold = db.prepare('SELECT archive FROM cold_segments WHERE segment_id = ?')
          for (const id of orphan) {
            const entry = cold.get(id)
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
        db.exec('COMMIT')
      }
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* rollback restores the delete guards */ }
      throw error
    }

    if (orphan.length > 0) {
      await log(`segment 清理: session=${sessionId} key=${sessionKey} 独占段=${orphan.length}`)
      removed.push(`segments(${orphan.length})`)
    }
    for (const archive of archives) {
      const target = join(paths.archiveDirectory, `${archive}.jsonl.zst`)
      if (!existsSync(target)) continue
      try {
        await rm(target, { force: true })
        removed.push(target)
      } catch (error) {
        await log(`segment 冷归档删除失败 ${target}: ${error?.message ?? error}`)
      }
    }
    return { ok: true, supported: true, removed, detail: orphan.length > 0 ? 'removed' : 'no-row' }
  } catch (error) {
    return { ok: false, supported: true, removed, detail: `segment cleanup failed: ${error?.message ?? error}`, error }
  } finally {
    try { db.close() } catch { /* ignore */ }
  }
}

/**
 * Remove the routing record before the database rows are touched. A record
 * that names another session/database (or cannot be read) is left alone and
 * reported as a failure so the caller can stop without orphaning the marker.
 * @param {object} paths - result of {@link segmentStorePaths}.
 * @param {string} sessionId - the session to erase.
 * @param {(line: string) => Promise<void>} log - operation log sink.
 * @returns {Promise<{ok: boolean, removed: string[], detail: string}>} outcome.
 */
export async function eraseSegmentMarker(paths, sessionId, log) {
  const removed = []
  const marker = await readMarker(paths.marker, sessionId)
  if (!marker.present) return { ok: true, removed, detail: 'no-marker' }
  if (!marker.matches) {
    await log(`segment marker 不属于该会话，跳过: ${paths.marker}`)
    return { ok: false, removed, detail: 'segment marker 不属于该会话（或无法读取）' }
  }
  try {
    await rm(paths.marker, { force: true })
    removed.push(paths.marker)
    return { ok: true, removed, detail: 'removed' }
  } catch (error) {
    await log(`segment marker 删除失败 ${paths.marker}: ${error?.message ?? error}`)
    return { ok: false, removed, detail: `segment marker cleanup failed: ${error?.message ?? error}` }
  }
}
