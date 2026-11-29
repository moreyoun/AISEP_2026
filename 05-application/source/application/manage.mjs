// Operator management commands for the Galaxy application.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase, createBackupAtPath, DATABASE_FILE} from './database.mjs';
import {createLocalUser} from './authentication.mjs';

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));
function value(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}
function requireAbsolute(name) {
  const item = value(name);
  if (!item || !path.isAbsolute(item)) throw new Error(`${name} must be an absolute path`);
  return path.resolve(item);
}
function readStdin() {
  return fs.readFileSync(0, 'utf8').replace(/\r?\n$/u, '');
}
function main() {
  const command = process.argv[2];
  const dataDir = requireAbsolute('--data-dir');
  if (command === 'migrate') {
    const db = openDatabase(dataDir);
    db.close();
    process.stdout.write(JSON.stringify({ok:true, schema:'galaxy-database-ready/1', file:path.join(dataDir, DATABASE_FILE)}) + '\n');
    return;
  }
  if (command === 'backup') {
    const output = requireAbsolute('--output');
    if (output.startsWith(APP_ROOT + path.sep)) throw new Error('Backup output must be outside the application package');
    const db = openDatabase(dataDir);
    try { createBackupAtPath(db, output); } finally { db.close(); }
    process.stdout.write(JSON.stringify({ok:true, schema:'galaxy-backup-ready/1', output}) + '\n');
    return;
  }
  if (command === 'restore') {
    const input = requireAbsolute('--input');
    if (input.startsWith(APP_ROOT + path.sep)) throw new Error('Restore input must be outside the application package');
    if (!fs.existsSync(input)) throw new Error('Restore input was not found');
    const check = new DatabaseSync(input, {readOnly:true});
    try {
      const names = new Set(check.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
      for (const required of ['aisep_auth_users','galaxy_runtime','native_entity_0','galaxy_migrations']) {
        if (!names.has(required)) throw new Error('Restore input is missing required table: ' + required);
      }
    } finally { check.close(); }
    fs.mkdirSync(dataDir, {recursive:true, mode:0o700});
    const target = path.join(dataDir, DATABASE_FILE);
    const previousBackup = path.join(dataDir, 'application.before-restore.sqlite');
    if (fs.existsSync(target)) fs.copyFileSync(target, previousBackup);
    for (const suffix of ['-wal','-shm']) { const sidecar = target + suffix; if (fs.existsSync(sidecar)) fs.unlinkSync(sidecar); }
    fs.copyFileSync(input, target);
    const db = openDatabase(dataDir);
    db.close();
    process.stdout.write(JSON.stringify({ok:true, schema:'galaxy-restore-ready/1', input, previousBackup}) + '\n');
    return;
  }
  if (command === 'create-user') {
    const username = value('--username');
    const rolesText = value('--roles');
    if (!username || !rolesText) throw new Error('create-user requires --username and --roles');
    if (!process.argv.includes('--password-stdin')) throw new Error('create-user requires --password-stdin so the password is not placed in process arguments');
    const password = readStdin();
    const roleIds = rolesText.split(',').map(item => item.trim()).filter(Boolean);
    const db = openDatabase(dataDir);
    try {
      const user = createLocalUser(db, username, password, roleIds);
      process.stdout.write(JSON.stringify({ok:true, schema:'galaxy-user-created/1', principal:user}) + '\n');
    } finally { db.close(); }
    return;
  }
  throw new Error('Usage: node application/manage.mjs migrate|backup|restore|create-user --data-dir <directory> [...]');
}
try { main(); } catch (error) { process.stderr.write(String(error?.message ?? error) + '\n'); process.exit(1); }




