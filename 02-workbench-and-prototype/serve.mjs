import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const uiRoot = path.join(root, 'source', 'agent-v1', 'ui');
const portArg = process.argv.indexOf('--port');
const port = portArg >= 0 ? Number(process.argv[portArg + 1]) : 8080;
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Use --port followed by a valid local port.');
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, {'Allow': 'GET, HEAD'}); response.end(); return;
  }
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    let base = uiRoot;
    let relative = pathname.replace(/^\/+/, '');
    if (pathname === '/' || pathname === '/index.html') {base = root; relative = 'index.html';}
    else if (pathname.startsWith('/standalone-prototype/')) {base = root;}
    else if (pathname.startsWith('/ui/')) relative = pathname.slice('/ui/'.length);
    if (relative.endsWith('/')) relative += 'index.html';
    const target = path.resolve(base, relative);
    const boundary = path.relative(base, target);
    if (boundary.startsWith('..') || path.isAbsolute(boundary)) {
      response.writeHead(403); response.end('Access denied.'); return;
    }
    const content = await fs.readFile(target);
    response.writeHead(200, {'Content-Type': types[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'});
    response.end(request.method === 'HEAD' ? undefined : 'Not included. Source-standard PDFs and page previews are optional; see OPTIONAL-SOURCES.md.');
  }
});
server.listen(port, '127.0.0.1', () => {
  console.log(`UI review bundle: http://127.0.0.1:${server.address().port}/`);
});
