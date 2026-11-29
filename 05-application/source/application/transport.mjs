// Bounded HTTP transport helpers for the Galaxy application.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const WEB_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web');
const CONTENT_TYPES = Object.freeze({
  '.html':'text/html; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.woff2':'font/woff2',
  '.png':'image/png', '.json':'application/json; charset=utf-8', '.txt':'text/plain; charset=utf-8',
});
export class HttpError extends Error {
  constructor(status, code, message, currentRevision = null, bodyStatus = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.currentRevision = currentRevision;
    this.bodyStatus = bodyStatus;
  }
}
export function sendJson(response, statusCode, body, extraHeaders = {}) {
  const bytes = Buffer.from(JSON.stringify(body));
  response.writeHead(statusCode, {'content-type':'application/json; charset=utf-8', 'content-length':bytes.length, 'cache-control':'no-store', ...extraHeaders});
  response.end(bytes);
}
export function sendError(response, error) {
  const currentRevision = Number.isSafeInteger(error.currentRevision) ? error.currentRevision : null;
  sendJson(response, error.status || 500, {
    status:error.bodyStatus ?? (error.status === 401 ? 'denied' : error.status === 409 ? 'stale' : error.status === 403 ? 'denied' : 'error'),
    code:error.code || 'internal-error',
    message:error.message || 'Request failed',
    currentRevision,
  });
}
export function readJsonBody(request, maximumBytes = 16 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const declared = request.headers['content-length'];
    if (declared && (!/^[0-9]+$/u.test(declared) || Number(declared) > maximumBytes)) {
      reject(new HttpError(413, 'invalid-input', 'Request body is too large'));
      request.resume();
      return;
    }
    const chunks = [];
    let total = 0;
    request.on('data', chunk => {
      total += chunk.length;
      if (total > maximumBytes) {
        reject(new HttpError(413, 'invalid-input', 'Request body is too large'));
        request.destroy();
        return;
      }
      chunks.push(Buffer.from(chunk));
    });
    request.on('end', () => {
      try {
        const text = Buffer.concat(chunks, total).toString('utf8');
        const value = text.length ? JSON.parse(text) : {};
        resolve(value);
      } catch {
        reject(new HttpError(400, 'invalid-input', 'Request body must be valid JSON'));
      }
    });
    request.on('error', reject);
  });
}
export function staticFile(relativePath) {
  const normalized = path.normalize(relativePath).replace(/^([.][.][/\\])+/u, '');
  const filePath = path.join(WEB_ROOT, normalized);
  if (!filePath.startsWith(WEB_ROOT + path.sep) && filePath !== path.join(WEB_ROOT, 'index.html')) return null;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return null;
    return {path:filePath, stat, contentType:CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream'};
  } catch {
    return null;
  }
}
export function sendStatic(response, requestPath) {
  const target = requestPath === '/' ? 'index.html' : requestPath.replace(/^[/\\]+/u, '');
  const file = staticFile(target);
  if (!file) return false;
  response.writeHead(200, {'content-type':file.contentType, 'content-length':file.stat.size, 'cache-control':'no-cache', 'x-content-type-options':'nosniff'});
  fs.createReadStream(file.path).pipe(response);
  return true;
}
export function parseRevisionHeader(value) {
  if (typeof value !== 'string') return null;
  const match = /^(?:W\/)?"?([0-9]+)"?$/u.exec(value.trim());
  if (!match) return null;
  const revision = Number(match[1]);
  return Number.isSafeInteger(revision) && revision >= 0 ? revision : null;
}
export function methodNotAllowed(response, allow) {
  sendJson(response, 405, {status:'error', code:'invalid-input', message:'Method not allowed', currentRevision:null}, {allow});
}

