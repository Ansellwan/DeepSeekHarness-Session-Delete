// Smoke test for the DSH 0.3+ SQLite Segment store cleanup. It builds tiny
// schema-v3 fixtures in throwaway temp dirs and checks the invariants that make
// deletion complete, fork-safe and backend-agnostic:
//   1. the session row and its exclusive Segment/events/paths/side tables go;
//   2. a Segment still referenced by another session's path is kept;
//   3. the two append-only delete guards are restored before COMMIT;
//   4. a routing marker is removed only when it names the requested session;
//   5. a JSONL profile (no SQLite provider) is recognised and left untouched;
//   6. an unknown schema is refused before anything is touched;
//   7. a failed transaction puts the routing marker back.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eraseFromSegmentStore, eraseSegmentMarker, eraseSegmentSession, segmentStorePaths } from '../segment-store.js'

let DatabaseSync
try {
  ({ DatabaseSync } = await import('node:sqlite'))
} catch {
  console.log('skip: node:sqlite is not available on this Node runtime')
  process.exit(0)
}

const SESSION = 'session-11111111-1111-4111-8111-111111111111'
const OTHER = 'session-22222222-2222-4222-8222-222222222222'
/** `PRAGMA application_id` DSH 0.3.0-rc.5 writes into the store header (`DSPC`). */
const APPLICATION_ID = 0x44535043
const markerName = (id) => `${createHash('sha256').update(id).digest('hex')}.json`
const noop = async () => {}

let failed = false
const check = (condition, message) => {
  if (condition) return
  failed = true
  console.error(`  ✗ ${message}`)
}

/** Every temp dir created below, removed at the end whatever the outcome. */
const roots = []
const tempDir = (tag) => {
  const dir = mkdtempSync(join(tmpdir(), `dsh-session-clean-segments-${tag}-`))
  roots.push(dir)
  return dir
}

/** The tables and both delete guards the cleanup touches, as DSH 0.3.0-rc.5 lays them out (simplified). */
const SCHEMA_SQL = `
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
    PRAGMA application_id = ${APPLICATION_ID};
  `

/** Target: head 11 with shared ancestor 10. Other session: head 20 with the same ancestor 10. */
const ROWS_SQL = `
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
  `

/**
 * A fresh two-session store (the shape described above) in its own temp dir:
 * the SQLite provider's paths, a routing marker for the target written the way
 * the provider writes it, and a cold archive for Segment 11.
 */
const buildStore = (tag) => {
  const root = tempDir(tag)
  const database = join(root, 'sessions.sqlite')
  const archiveDirectory = `${database}.cold`
  mkdirSync(archiveDirectory, { recursive: true })
  writeFileSync(join(archiveDirectory, 'cold-11.jsonl.zst'), 'cold archive bytes')
  const marker = join(root, markerName(SESSION))
  writeFileSync(marker, JSON.stringify({ id: SESSION, database }) + '\n')
  const db = new DatabaseSync(database)
  db.exec(SCHEMA_SQL)
  db.exec(ROWS_SQL)
  db.close()
  return {
    root,
    database,
    archiveDirectory,
    marker,
    paths: segmentStorePaths({ directory: root, sqlite: { path: database } }, '/unused', SESSION),
  }
}

try {
  // Removing the target must drop 11 only and keep 10.
  const s = buildStore('base')
  const root = s.root
  const database = s.database
  const archiveDirectory = s.archiveDirectory
  const markerPath = s.marker
  const archiveFile = join(archiveDirectory, 'cold-11.jsonl.zst')
  const paths = s.paths

  const header = new DatabaseSync(database, { readOnly: true })
  check(header.prepare('PRAGMA user_version').get().user_version === 3, 'fixture writes schema version 3')
  check(header.prepare('PRAGMA application_id').get().application_id === APPLICATION_ID, 'fixture writes the DSH application id')
  header.close()

  const logs = []
  const result = await eraseFromSegmentStore(paths, SESSION, async (line) => { logs.push(line) })
  check(result.ok === true && result.detail === 'removed', 'exclusive Segment cleanup reports removed')
  check(result.backend === 'sqlite', 'rows-only cleanup names the sqlite backend')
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
  const foreignMarker = join(root, markerName(OTHER))
  writeFileSync(foreignMarker, JSON.stringify({ id: SESSION, database }))
  const kept = await eraseSegmentMarker(
    { ...paths, marker: foreignMarker },
    OTHER,
    async (line) => { logs.push(line) },
  )
  check(kept.ok === false && kept.removed.length === 0 && existsSync(foreignMarker), 'routing marker naming another session is preserved and reported')
  check(readFileSync(foreignMarker, 'utf8').includes(SESSION), 'foreign marker content is untouched')

  // ---- JSONL profile: recognised, and nothing is touched ------------------
  {
    const empty = tempDir('jsonl')
    const before = readdirSync(empty)
    const jsonl = segmentStorePaths({ root: '/x' }, '/unused', SESSION)
    check(jsonl.providerKnown === true && jsonl.sqliteEnabled === false, 'a service without sqlite.path is a JSONL profile')
    const outcome = await eraseSegmentSession({ ...jsonl, directory: empty, marker: join(empty, markerName(SESSION)) }, SESSION, noop)
    check(outcome.ok === true && outcome.supported === true && outcome.backend === 'jsonl' && outcome.detail === 'not-enabled' && outcome.removed.length === 0,
      `JSONL profile reports not-enabled: ${JSON.stringify(outcome)}`)
    check(JSON.stringify(readdirSync(empty)) === JSON.stringify(before), 'JSONL profile leaves the store directory untouched')

    check(segmentStorePaths(undefined, '/unused', SESSION).providerKnown === false, 'a missing service is not mistaken for a known backend')
    const unknown = await eraseSegmentSession(segmentStorePaths(undefined, empty, SESSION), SESSION, noop)
    check(unknown.ok === true && unknown.backend === 'unknown' && unknown.detail === 'no-segment-store',
      `an unknown service without a store is a no-op: ${JSON.stringify(unknown)}`)
    check(JSON.stringify(readdirSync(empty)) === JSON.stringify(before), 'an unknown service leaves the directory untouched')
  }

  // ---- the Host entry point: marker, rows and archive go in one call ------
  {
    const ok = buildStore('ok')
    const outcome = await eraseSegmentSession(ok.paths, SESSION, noop)
    check(outcome.ok === true && outcome.supported === true && outcome.backend === 'sqlite' && outcome.detail === 'removed',
      `eraseSegmentSession reports a removed store: ${JSON.stringify(outcome)}`)
    check(!existsSync(ok.marker) && !existsSync(`${ok.marker}.deleting`), 'routing marker and tombstone are both gone')
    check(outcome.removed.includes(ok.marker) && outcome.removed.includes('segments(1)')
      && outcome.removed.includes(join(ok.archiveDirectory, 'cold-11.jsonl.zst')),
      `removed lists marker, Segment count and archive: ${outcome.removed.join(' | ')}`)
    const verify = new DatabaseSync(ok.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 0, 'target session row is deleted')
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${OTHER}'`).get().n === 1, 'other session row survives')
    check(verify.prepare('SELECT COUNT(*) AS n FROM events WHERE segment_id = 11').get().n === 0, 'exclusive events are deleted')
    verify.close()
  }

  // ---- locked database: the marker goes back, nothing else moves ----------
  {
    const locked = buildStore('locked')
    const original = readFileSync(locked.marker)
    const blocker = new DatabaseSync(locked.database)
    blocker.exec('BEGIN IMMEDIATE')
    let outcome
    try {
      outcome = await eraseSegmentSession(locked.paths, SESSION, noop, { busyTimeoutMs: 50 })
    } finally {
      blocker.exec('ROLLBACK')
      blocker.close()
    }
    check(outcome.ok === false && outcome.supported === true && outcome.detail.includes('database is locked'),
      `a locked database fails the cleanup: ${outcome.detail}`)
    check(existsSync(locked.marker) && Buffer.compare(readFileSync(locked.marker), original) === 0, 'the routing marker is restored byte for byte')
    check(!existsSync(`${locked.marker}.deleting`) && outcome.removed.length === 0, 'no tombstone and nothing removed survive the failure')
    const verify = new DatabaseSync(locked.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 1, 'the session row is untouched')
    verify.close()
    const retry = await eraseSegmentSession(locked.paths, SESSION, noop)
    check(retry.ok === true && retry.detail === 'removed' && !existsSync(locked.marker), 'retrying after the lock is released succeeds')
  }

  // ---- unknown schema: refused before anything is touched -----------------
  {
    const schema = buildStore('schema')
    const sqlPath = (file) => `'${file.replace(/\\/g, '/').replace(/'/g, "''")}'`
    const copy = join(schema.root, 'copy.sqlite')
    const source = new DatabaseSync(schema.database)
    source.exec(`VACUUM INTO ${sqlPath(copy)}`)
    source.close()
    const migrated = new DatabaseSync(copy)
    migrated.exec('PRAGMA user_version = 2')
    migrated.close()
    const outcome = await eraseSegmentSession({ ...schema.paths, database: copy, archiveDirectory: `${copy}.cold` }, SESSION, noop)
    check(outcome.ok === false && outcome.supported === false && outcome.detail === 'unsupported segment store schema version 2',
      `an unknown schema version is refused: ${outcome.detail}`)
    check(existsSync(schema.marker) && !existsSync(`${schema.marker}.deleting`), 'an unknown schema leaves the routing marker alone')
    let verify = new DatabaseSync(copy, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 1, 'an unknown schema leaves the rows alone')
    verify.close()

    const foreign = join(schema.root, 'foreign.sqlite')
    const again = new DatabaseSync(schema.database)
    again.exec(`VACUUM INTO ${sqlPath(foreign)}`)
    again.close()
    const other = new DatabaseSync(foreign)
    other.exec('PRAGMA application_id = 0')
    other.close()
    const alien = await eraseSegmentSession({ ...schema.paths, database: foreign, archiveDirectory: `${foreign}.cold` }, SESSION, noop)
    check(alien.ok === false && alien.supported === false && alien.detail === 'unsupported segment store application id 0x0',
      `a foreign database is refused: ${alien.detail}`)
  }

  // ---- database gone: only the routing marker can go ----------------------
  {
    const dir = tempDir('nodb')
    const gone = join(dir, 'sessions.sqlite')
    const store = segmentStorePaths({ directory: dir, sqlite: { path: gone } }, '/unused', SESSION)
    const marker = join(dir, markerName(SESSION))
    writeFileSync(marker, JSON.stringify({ id: SESSION, database: gone }) + '\n')
    const outcome = await eraseSegmentSession(store, SESSION, noop)
    check(outcome.ok === true && outcome.backend === 'sqlite' && outcome.detail === 'no-segment-store' && outcome.removed.join() === marker && !existsSync(marker),
      `a marker without its database is removed: ${JSON.stringify(outcome)}`)
    const again = await eraseSegmentSession(store, SESSION, noop)
    check(again.ok === true && again.detail === 'no-segment-store' && again.removed.length === 0, 'a missing store without a marker is a clean no-op')
  }

  // ---- tombstone left by an interrupted attempt: resumed and swept --------
  {
    const stale = buildStore('tombstone')
    rmSync(stale.marker)
    writeFileSync(`${stale.marker}.deleting`, 'interrupted')
    const outcome = await eraseSegmentSession(stale.paths, SESSION, noop)
    check(outcome.ok === true && outcome.detail === 'removed' && !existsSync(`${stale.marker}.deleting`),
      `a stale tombstone is resumed and swept: ${JSON.stringify(outcome)}`)
    check(!outcome.removed.includes(stale.marker) && outcome.removed.includes('segments(1)'), 'a stale tombstone does not count as a removed marker')
    const verify = new DatabaseSync(stale.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 0, 'the rows go on the resumed attempt')
    verify.close()
  }

  // ---- marker gone, rows still there --------------------------------------
  {
    const bare = buildStore('nomarker')
    rmSync(bare.marker)
    const outcome = await eraseSegmentSession(bare.paths, SESSION, noop)
    check(outcome.ok === true && outcome.backend === 'sqlite' && outcome.detail === 'removed' && outcome.removed.length === 2,
      `rows without a marker are still erased: ${JSON.stringify(outcome)}`)
    const verify = new DatabaseSync(bare.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 0, 'the session row is deleted without a marker')
    verify.close()
  }

  // ---- a build without the cold archive table is still cleaned -----------
  {
    const warm = buildStore('warm')
    const drop = new DatabaseSync(warm.database)
    drop.exec('DROP TABLE cold_segments')
    drop.close()
    const outcome = await eraseSegmentSession(warm.paths, SESSION, noop)
    check(outcome.ok === true && outcome.detail === 'removed' && !existsSync(warm.marker),
      `a store without cold_segments is cleaned: ${JSON.stringify(outcome)}`)
    const verify = new DatabaseSync(warm.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 0, 'the session row is deleted without cold_segments')
    verify.close()
  }

  // ---- profile switched back to JSONL: the record still routes to SQLite ---
  {
    // The SQLite days left `<root>/.segments/` behind; the provider is JSONL
    // again, so only its `root` is known and the default layout must find them.
    const home = tempDir('back-to-jsonl')
    const segments = join(home, '.segments')
    mkdirSync(`${segments}/sessions.sqlite.cold`, { recursive: true })
    const database = join(segments, 'sessions.sqlite')
    const marker = join(segments, markerName(SESSION))
    writeFileSync(marker, JSON.stringify({ id: SESSION, database }) + '\n')
    const seed = new DatabaseSync(database)
    seed.exec(SCHEMA_SQL)
    seed.exec(ROWS_SQL)
    seed.close()
    const paths = segmentStorePaths({ root: home }, '/unused', SESSION)
    check(paths.providerKnown === true && paths.sqliteEnabled === false, 'a provider without sqlite.path is JSONL after the switch back')
    check(paths.marker === marker && paths.database === database, 'the default layout finds the record and store left by SQLite')
    const outcome = await eraseSegmentSession(paths, SESSION, noop)
    check(outcome.ok === true && outcome.supported === true && outcome.backend === 'sqlite' && outcome.detail === 'removed',
      `a record left by SQLite is erased under a JSONL provider: ${JSON.stringify(outcome)}`)
    check(!existsSync(marker) && !existsSync(`${marker}.deleting`), 'marker and tombstone are both gone after the switch back')
    check(outcome.removed.includes(marker) && outcome.removed.includes('segments(1)'),
      `removed lists the marker and the Segment count: ${outcome.removed.join(' | ')}`)
    const verify = new DatabaseSync(database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 0, 'the session row is deleted after the switch back')
    verify.close()
  }

  // ---- marker naming another session: nothing is touched ------------------
  {
    const foreign = buildStore('foreign')
    rmSync(foreign.marker)
    writeFileSync(foreign.marker, JSON.stringify({ id: OTHER, database: foreign.database }) + '\n')
    const outcome = await eraseSegmentSession(foreign.paths, SESSION, noop)
    check(outcome.ok === false && outcome.supported === true && outcome.removed.length === 0 && outcome.detail === 'segment marker 不属于该会话（或无法读取）',
      `a marker naming another session is refused: ${JSON.stringify(outcome)}`)
    check(existsSync(foreign.marker) && !existsSync(`${foreign.marker}.deleting`), 'the foreign marker stays in place')
    const verify = new DatabaseSync(foreign.database, { readOnly: true })
    check(verify.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE session_id = '${SESSION}'`).get().n === 1, 'the rows behind a foreign marker are untouched')
    verify.close()
  }

  if (failed) process.exitCode = 1
  else console.log('segment-store smoke: pass')
} finally {
  for (const root of roots) rmSync(root, { recursive: true, force: true })
}
