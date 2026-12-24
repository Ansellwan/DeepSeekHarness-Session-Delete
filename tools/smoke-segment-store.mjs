// Smoke test for the DSH 0.3+ SQLite Segment store cleanup. It builds a tiny
// schema-v3 fixture in a throwaway temp dir and checks the invariants that make
// deletion both complete and fork-safe:
//   1. the session row and its exclusive Segment/events/paths/side tables go;
//   2. a Segment still referenced by another session's path is kept;
//   3. the two append-only delete guards are restored before COMMIT;
//   4. the routing marker is removed only when it names the requested session.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eraseFromSegmentStore, eraseSegmentMarker, segmentStorePaths } from '../segment-store.js'

let DatabaseSync
try {
  ({ DatabaseSync } = await import('node:sqlite'))
} catch {
  console.log('skip: node:sqlite is not available on this Node runtime')
  process.exit(0)
}

const SESSION = 'session-11111111-1111-4111-8111-111111111111'
const OTHER = 'session-22222222-2222-4222-8222-222222222222'
const root = mkdtempSync(join(tmpdir(), 'dsh-session-clean-segments-'))
const database = join(root, 'sessions.sqlite')
const archiveDirectory = `${database}.cold`
const markerPath = join(root, `${createHash('sha256').update(SESSION).digest('hex')}.json`)

let failed = false
const check = (condition, message) => {
  if (condition) return
  failed = true
  console.error(`  ✗ ${message}`)
}

try {
  mkdirSync(archiveDirectory, { recursive: true })
  const archiveFile = join(archiveDirectory, 'cold-11.jsonl.zst')
  writeFileSync(archiveFile, 'cold archive bytes')
  writeFileSync(markerPath, JSON.stringify({ id: SESSION, database }))

  const db = new DatabaseSync(database)
  db.exec(`
    PRAGMA user_version = 3;
    CREATE TABLE sessions (
      session_key INTEGER PRIMARY KEY,
      session_id TEXT NOT NULL UNIQUE,
      head_segment_id INTEGER NOT NULL,
      header TEXT
    );
    CREATE TABLE segments (segment_id INTEGER PRIMARY KEY, parent_id INTEGER);
    CREATE TABLE events (
      event_no INTEGER PRIMARY KEY,
      segment_id INTEGER NOT NULL,
      seq INTEGER NOT NULL,
      type TEXT NOT NULL
    );
    CREATE TRIGGER events_no_delete BEFORE DELETE ON events
      BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
    CREATE TABLE segment_paths (
      segment_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      end_seq INTEGER,
      PRIMARY KEY (segment_id, member_id)
    );
    CREATE TRIGGER paths_no_delete BEFORE DELETE ON segment_paths
      BEGIN SELECT RAISE(ABORT, 'segment ancestry is immutable'); END;
    CREATE TABLE cold_segments (
      segment_id INTEGER PRIMARY KEY,
      archive TEXT NOT NULL,
      sha256 TEXT,
      bytes INTEGER
    );
    CREATE TABLE llm_calls (id INTEGER PRIMARY KEY, segment_id INTEGER);
    CREATE TABLE tool_calls (id INTEGER PRIMARY KEY, segment_id INTEGER);
    CREATE TABLE tool_results (id INTEGER PRIMARY KEY, segment_id INTEGER);
    CREATE TABLE compactions (id INTEGER PRIMARY KEY, segment_id INTEGER);
  `)

  // Target: head 11 with shared ancestor 10. Other session: head 20 with the
  // same ancestor 10. Removing the target must drop 11 only and keep 10.
  db.exec(`
    INSERT INTO sessions (session_key, session_id, head_segment_id, header)
      VALUES (1, '${SESSION}', 11, '{}'), (2, '${OTHER}', 20, '{}');
    INSERT INTO segments VALUES (10, NULL), (11, 10), (20, 10);
    INSERT INTO segment_paths VALUES (11, 10, 5), (11, 11, 7), (20, 10, 5), (20, 20, 8);
    INSERT INTO events (event_no, segment_id, seq, type)
      VALUES (1, 10, 0, 'shared'), (2, 11, 6, 'exclusive'), (3, 11, 7, 'exclusive'), (4, 20, 8, 'other');
    INSERT INTO cold_segments (segment_id, archive, sha256, bytes) VALUES (11, 'cold-11', 'abc', 18);
    INSERT INTO llm_calls VALUES (1, 10), (2, 11);
    INSERT INTO tool_calls VALUES (1, 10), (2, 11);
    INSERT INTO tool_results VALUES (1, 10), (2, 11);
    INSERT INTO compactions VALUES (1, 10), (2, 11);
  `)
  db.close()

  const paths = segmentStorePaths({ directory: root, sqlite: { path: database } }, '/unused', SESSION)
  check(paths.database === database, 'segmentStorePaths prefers persistence.sqlite.path')
  check(paths.marker === markerPath, 'segmentStorePaths derives the SHA-256 routing marker')

  const logs = []
  const result = await eraseFromSegmentStore(paths, SESSION, async (line) => { logs.push(line) })
  check(result.ok === true && result.detail === 'removed', 'exclusive Segment cleanup reports removed')
  check(result.removed.includes('segments(1)'), 'one exclusive Segment is reported')
  check(result.removed.includes(archiveFile), 'cold archive path is reported')
  check(!existsSync(archiveFile), 'cold archive file is deleted')

  const markerRemoved = await eraseSegmentMarker(paths, SESSION, async (line) => { logs.push(line) })
  check(markerRemoved.ok === true && markerRemoved.removed.length === 1 && !existsSync(markerPath), 'matching routing marker is deleted')

  const verify = new DatabaseSync(database, { readOnly: true })
  const one = (sql) => verify.prepare(sql).get()
  check(one(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).n === 0, 'target session row is deleted')
  check(one(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${OTHER}'`).n === 1, 'other session row survives')
  check(one('SELECT COUNT(*) AS n FROM segments WHERE segment_id = 11').n === 0, 'exclusive Segment row is deleted')
  check(one('SELECT COUNT(*) AS n FROM segments WHERE segment_id IN (10, 20)').n === 2, 'shared and other Segments survive')
  check(one('SELECT COUNT(*) AS n FROM events WHERE segment_id = 11').n === 0, 'exclusive events are deleted')
  check(one('SELECT COUNT(*) AS n FROM events WHERE segment_id = 10').n === 1, 'shared events survive')
  check(one('SELECT COUNT(*) AS n FROM segment_paths WHERE segment_id = 11 OR member_id = 11').n === 0, 'exclusive Segment paths leave no rows')
  check(one('SELECT COUNT(*) AS n FROM segment_paths WHERE segment_id = 20 AND member_id = 10').n === 1, 'shared path membership survives')
  check(one('SELECT COUNT(*) AS n FROM segment_paths WHERE segment_id = 20 AND member_id = 20').n === 1, 'other session path survives')
  for (const table of ['llm_calls', 'tool_calls', 'tool_results', 'compactions']) {
    check(one(`SELECT COUNT(*) AS n FROM ${table} WHERE segment_id = 11`).n === 0, `${table} rows of the exclusive Segment are deleted`)
    check(one(`SELECT COUNT(*) AS n FROM ${table} WHERE segment_id = 10`).n === 1, `${table} rows of the shared Segment survive`)
  }
  const triggers = verify.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger' AND name IN ('events_no_delete', 'paths_no_delete') ORDER BY name").all()
  check(triggers.length === 2, 'both append-only delete guards are restored')
  const integrity = verify.prepare('PRAGMA integrity_check').get()
  check(integrity.integrity_check === 'ok', 'SQLite integrity_check passes')
  verify.close()

  // The restored guards must really reject deletes.
  const guarded = new DatabaseSync(database)
  let eventsBlocked = false
  let pathsBlocked = false
  try { guarded.prepare('DELETE FROM events WHERE segment_id = 10').run() } catch { eventsBlocked = true }
  try { guarded.prepare('DELETE FROM segment_paths WHERE segment_id = 20').run() } catch { pathsBlocked = true }
  check(eventsBlocked, 'events_no_delete blocks deletes after cleanup')
  check(pathsBlocked, 'paths_no_delete blocks deletes after cleanup')
  guarded.close()

  // A second cleanup for a missing session must be a no-op.
  const missing = await eraseFromSegmentStore(paths, SESSION, async (line) => { logs.push(line) })
  check(missing.ok === true && missing.detail === 'no-row', 'cleaning an already-absent session is a successful no-op')

  // A marker that names a different session id must be left alone.
  const foreignMarker = join(root, `${createHash('sha256').update(OTHER).digest('hex')}.json`)
  writeFileSync(foreignMarker, JSON.stringify({ id: SESSION, database }))
  const kept = await eraseSegmentMarker(
    { ...paths, marker: foreignMarker },
    OTHER,
    async (line) => { logs.push(line) },
  )
  check(kept.ok === false && kept.removed.length === 0 && existsSync(foreignMarker), 'routing marker naming another session is preserved and reported')
  check(readFileSync(foreignMarker, 'utf8').includes(SESSION), 'foreign marker content is untouched')

  if (failed) process.exitCode = 1
  else console.log('segment-store smoke: pass')
} finally {
  rmSync(root, { recursive: true, force: true })
}
