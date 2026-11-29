// Galaxy application persistence. SQLite is the durable owner of native state.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {emptyWorld} from './domain.mjs';

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DATABASE_FILE = 'application.sqlite';
export const SOURCE_INPUT_HASH = '6b92c981c98f3fb1d586bc747fb8230a6939fae6c254d369c65d6dea65588464';
export const MIGRATIONS = Object.freeze([
  {id:'aisep-auth', file:'000-auth.sql'},
  {id:'galaxy-domain-001', file:'001-galaxy.sql'},
]);
export const WORLD_COLUMNS = Object.freeze(Object.keys(emptyWorld()));

export function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}
export function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(item => canonicalJson(item)).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}
export function nowIso() {
  return new Date().toISOString();
}
export function requireAbsoluteDataDir(dataDir) {
  if (typeof dataDir !== 'string' || !dataDir || !path.isAbsolute(dataDir)) {
    throw new Error('--data-dir must be an absolute external directory');
  }
  const resolved = path.resolve(dataDir);
  if (resolved === APP_ROOT || resolved.startsWith(APP_ROOT + path.sep)) {
    throw new Error('--data-dir must be outside the immutable application package');
  }
  fs.mkdirSync(resolved, {recursive:true, mode:0o700});
  return resolved;
}
function migrationSql(name) {
  return fs.readFileSync(path.join(APP_ROOT, 'migrations', name), 'utf8');
}
function tableExists(db, name) {
  return Boolean(db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name=?").get(name));
}
export function applyMigrations(db) {
  if (!tableExists(db, 'galaxy_migrations')) {
    const pending = [];
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const migration of MIGRATIONS) {
        const bytes = migrationSql(migration.file);
        db.exec(bytes);
        pending.push({id:migration.id, checksum:sha256(bytes)});
        if (tableExists(db, 'galaxy_migrations')) break;
      }
      if (!tableExists(db, 'galaxy_migrations')) throw new Error('Migration tracking table was not created');
      for (const migration of pending) {
        db.prepare('INSERT INTO galaxy_migrations (migration_id, checksum, applied_at) VALUES (?, ?, ?)')
          .run(migration.id, migration.checksum, nowIso());
      }
      db.exec('COMMIT');
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }
  const applied = new Map();
  for (const row of db.prepare('SELECT migration_id, checksum FROM galaxy_migrations ORDER BY migration_id').all()) {
    applied.set(row.migration_id, row.checksum);
  }
  for (const migration of MIGRATIONS) {
    const bytes = migrationSql(migration.file);
    const checksum = sha256(bytes);
    if (applied.has(migration.id)) {
      if (applied.get(migration.id) !== checksum) throw new Error(`Migration checksum mismatch: ${migration.id}`);
      continue;
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(bytes);
      db.prepare('INSERT INTO galaxy_migrations (migration_id, checksum, applied_at) VALUES (?, ?, ?)')
        .run(migration.id, checksum, nowIso());
      db.exec('COMMIT');
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }
  const runtime = db.prepare("SELECT 1 AS present FROM galaxy_runtime WHERE id='current'").get();
  if (!runtime) {
    const state = emptyWorld();
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('INSERT INTO galaxy_runtime (id, revision, source_input_hash) VALUES (?, ?, ?)')
        .run('current', 0, SOURCE_INPUT_HASH);
      const names = WORLD_COLUMNS.map((_, index) => `"${WORLD_COLUMNS[index]}"`).join(', ');
      const marks = WORLD_COLUMNS.map(() => '?').join(', ');
      db.prepare(`INSERT INTO native_entity_0 (entity_id, revision, ${names}) VALUES (?, ?, ${marks})`)
        .run('entity.inspection', 0, ...WORLD_COLUMNS.map(id => JSON.stringify(state[id])));
      db.exec('COMMIT');
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }
  const initialVersion = db.prepare('SELECT 1 AS present FROM galaxy_state_versions WHERE revision=0').get();
  if (!initialVersion) {
    db.prepare('INSERT INTO galaxy_state_versions (revision, state_json, actor_id, operation_id, basis_hash, recorded_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(0, JSON.stringify(readWorld(db)), 'system', 'system.initialize', sha256('galaxy:initial-state'), nowIso());
  }
}
export function openDatabase(dataDir) {
  const directory = requireAbsoluteDataDir(dataDir);
  const db = new DatabaseSync(path.join(directory, DATABASE_FILE));
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
  applyMigrations(db);
  return db;
}
export function readRevision(db) {
  const row = db.prepare("SELECT revision FROM galaxy_runtime WHERE id='current'").get();
  if (!row) throw new Error('Runtime state is not initialized');
  return Number(row.revision);
}
export function readWorld(db) {
  const row = db.prepare('SELECT * FROM native_entity_0 WHERE entity_id=?').get('entity.inspection');
  if (!row) throw new Error('Native entity state is not initialized');
  const world = {};
  for (const id of WORLD_COLUMNS) world[id] = JSON.parse(row[id]);
  return world;
}
export function readSnapshot(db) {
  return {revision:readRevision(db), world:readWorld(db)};
}
export function withinTransaction(db, callback) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}
export function writeState(db, revision, world, actorId, operationId, basisHash, recordedAt) {
  const names = WORLD_COLUMNS.map((_, index) => `"${WORLD_COLUMNS[index]}"=?`).join(', ');
  db.prepare(`UPDATE galaxy_runtime SET revision=? WHERE id='current'`).run(revision);
  db.prepare(`UPDATE native_entity_0 SET revision=?, ${names} WHERE entity_id='entity.inspection'`)
    .run(revision, ...WORLD_COLUMNS.map(id => JSON.stringify(world[id])));
  db.prepare('INSERT INTO galaxy_state_versions (revision, state_json, actor_id, operation_id, basis_hash, recorded_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(revision, JSON.stringify(world), actorId, operationId, basisHash, recordedAt);
}
export function insertAudit(db, event) {
  db.prepare('INSERT INTO galaxy_audit_events (event_id, actor_id, operation_id, subject_id, prior_revision, resulting_revision, basis_hash, correlation_id, outcome, details_json, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(event.eventId, event.actorId, event.operationId, event.subjectId, event.priorRevision,
      event.resultingRevision, event.basisHash, event.correlationId, event.outcome,
      JSON.stringify(event.details ?? {}), event.recordedAt);
}
export function getReceipt(db, principalId, operationId, targetNamespace, idempotencyKey) {
  return db.prepare('SELECT * FROM galaxy_request_receipts WHERE principal_id=? AND operation_id=? AND target_namespace=? AND idempotency_key=?')
    .get(principalId, operationId, targetNamespace, idempotencyKey);
}
export function putReceipt(db, receipt) {
  db.prepare('INSERT INTO galaxy_request_receipts (principal_id, operation_id, target_namespace, idempotency_key, payload_sha256, status_code, response_json, resulting_revision, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(receipt.principalId, receipt.operationId, receipt.targetNamespace, receipt.idempotencyKey,
      receipt.payloadSha256, receipt.statusCode, JSON.stringify(receipt.response), receipt.resultingRevision, receipt.recordedAt);
}
export function updateReceipt(db, receipt) {
  db.prepare('UPDATE galaxy_request_receipts SET status_code=?, response_json=?, resulting_revision=?, recorded_at=? WHERE principal_id=? AND operation_id=? AND target_namespace=? AND idempotency_key=?')
    .run(receipt.statusCode, JSON.stringify(receipt.response), receipt.resultingRevision, receipt.recordedAt,
      receipt.principalId, receipt.operationId, receipt.targetNamespace, receipt.idempotencyKey);
}
export function findUserByUsername(db, username) {
  return db.prepare('SELECT * FROM aisep_auth_users WHERE username=?').get(username);
}
export function findUserById(db, userId) {
  return db.prepare('SELECT * FROM aisep_auth_users WHERE user_id=?').get(userId);
}
export function insertUser(db, user) {
  db.prepare('INSERT INTO aisep_auth_users (user_id, username, password_hash, password_salt, role_ids_json, disabled) VALUES (?, ?, ?, ?, ?, 0)')
    .run(user.userId, user.username, user.passwordHash, user.passwordSalt, JSON.stringify(user.roleIds));
}
export function createBackupAtPath(db, output) {
  if (typeof output !== 'string' || !path.isAbsolute(output)) throw new Error('--output must be an absolute external file path');
  const parent = path.dirname(output);
  fs.mkdirSync(parent, {recursive:true});
  if (fs.existsSync(output)) fs.unlinkSync(output);
  const escaped = output.replaceAll("'", "''");
  db.exec("VACUUM INTO '" + escaped + "'");
  return output;
}





