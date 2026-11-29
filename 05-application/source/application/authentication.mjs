// Independent local accounts, server sessions and CSRF checks.
import crypto from 'node:crypto';
import {ROLE_IDS} from './domain.mjs';
import {findUserByUsername, findUserById} from './database.mjs';

export const SESSION_COOKIE = 'galaxy_session';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SCRYPT_KEYLEN = 64;

export function hashToken(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}
export function createPasswordHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  if (typeof password !== 'string' || password.length < 12) throw new Error('Password must contain at least 12 characters');
  const hash = crypto.scryptSync(password, Buffer.from(salt, 'hex'), SCRYPT_KEYLEN).toString('hex');
  return {salt, hash};
}
export function verifyPassword(password, user) {
  try {
    if (!user || user.disabled) return false;
    const expected = Buffer.from(user.password_hash, 'hex');
    const actual = crypto.scryptSync(String(password), Buffer.from(user.password_salt, 'hex'), SCRYPT_KEYLEN);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
export function validateRoles(roleIds) {
  if (!Array.isArray(roleIds) || roleIds.length === 0) throw new Error('At least one adopted role is required');
  const unique = [...new Set(roleIds)];
  for (const role of unique) if (!ROLE_IDS.includes(role)) throw new Error('Unsupported role: ' + role);
  return unique;
}
export function createLocalUser(db, username, password, roleIds) {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_.@-]{1,80}$/u.test(username)) throw new Error('Username must use 1-80 safe ASCII characters');
  if (findUserByUsername(db, username)) throw new Error('Username already exists');
  const roles = validateRoles(roleIds);
  const {salt, hash} = createPasswordHash(password);
  const userId = 'user_' + crypto.randomBytes(12).toString('hex');
  db.prepare('INSERT INTO aisep_auth_users (user_id, username, password_hash, password_salt, role_ids_json, disabled) VALUES (?, ?, ?, ?, ?, 0)')
    .run(userId, username, hash, salt, JSON.stringify(roles));
  return {userId, username, roles};
}
export function issueSession(db, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrfToken = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('DELETE FROM aisep_auth_sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO aisep_auth_sessions (token_hash, user_id, csrf_hash, expires_at) VALUES (?, ?, ?, ?)')
    .run(hashToken(token), userId, hashToken(csrfToken), expiresAt);
  return {token, csrfToken, expiresAt, cookieValue:token + '.' + csrfToken};
}
export function sessionCookie(value, secure = false) {
  const parts = [`${SESSION_COOKIE}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
export function expiredSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
}
export function parseCookies(header) {
  const result = {};
  if (typeof header !== 'string') return result;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}
export function resolveSession(db, request) {
  const cookies = parseCookies(request.headers.cookie);
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  const [token, csrfToken] = raw.split('.');
  if (!token || !csrfToken) return null;
  const row = db.prepare('SELECT s.token_hash, s.csrf_hash, s.expires_at, u.user_id, u.username, u.role_ids_json, u.disabled FROM aisep_auth_sessions s JOIN aisep_auth_users u ON u.user_id=s.user_id WHERE s.token_hash=?').get(hashToken(token));
  if (!row || row.disabled || Number(row.expires_at) <= Date.now()) return null;
  if (hashToken(csrfToken) !== row.csrf_hash) return null;
  let roles;
  try { roles = JSON.parse(row.role_ids_json); } catch { return null; }
  if (!Array.isArray(roles)) return null;
  return {tokenHash:row.token_hash, userId:row.user_id, username:row.username, actorId:row.user_id, roles, csrfToken, expiresAt:Number(row.expires_at)};
}
export function principalOf(session) {
  return session ? {actorId:session.actorId, roles:[...session.roles]} : null;
}
export function csrfMatches(session, request) {
  const supplied = request.headers['x-csrf-token'];
  return Boolean(session && typeof supplied === 'string' && supplied.length > 0 && hashToken(supplied) === hashToken(session.csrfToken));
}
export function revokeSession(db, session) {
  if (session) db.prepare('DELETE FROM aisep_auth_sessions WHERE token_hash=?').run(session.tokenHash);
}
export function findEnabledUser(db, userId) {
  const user = findUserById(db, userId);
  return user && !user.disabled ? user : null;
}
