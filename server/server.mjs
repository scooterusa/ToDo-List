// Self-hosted replacement for the Cloudflare Worker: serves the built app AND the sync API.
// Same origin => no CORS or Access headers needed by the browser/glasses.
// Env: PORT (8080), DATA_DIR (/data), ALLOWED_KEYS (optional, comma-separated).
import {createServer} from 'node:http';
import {mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, statSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';

const PORT = Number(process.env.PORT || 8080);
const DATA = process.env.DATA_DIR || '/data';
const WEB = process.env.WEB_DIR || '/app/dist';
const ALLOWED = process.env.ALLOWED_KEYS ? process.env.ALLOWED_KEYS.split(',').map(k => k.trim()).filter(Boolean) : null;
const KEY_RE = /^[A-Za-z0-9]{20,35}$/;
const MAX_BODY = 1_000_000;
mkdirSync(DATA, {recursive: true});

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon'};
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-Match, CF-Access-Client-Id, CF-Access-Client-Secret',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
};
const send = (res, status, body, headers = {}) => { res.writeHead(status, {'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...headers}); res.end(body); };
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), {...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store'});

async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw new Error('too large'); chunks.push(c); }
  return Buffer.concat(chunks).toString();
}

async function api(req, res) {
  const key = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!KEY_RE.test(key) || (ALLOWED && !ALLOWED.includes(key))) return json(res, 401, {error: 'unauthorized'});
  const file = join(DATA, `${key}.json`);
  const stored = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {rev: 0, doc: null};
  if (req.method === 'GET') return json(res, 200, stored);
  if (req.method === 'PUT') {
    if (Number(req.headers['if-match']) !== stored.rev) return json(res, 409, stored);
    let doc;
    try { ({doc} = JSON.parse(await readBody(req))); } catch { return json(res, 400, {error: 'bad body'}); }
    if (!doc || !Array.isArray(doc.categories)) return json(res, 400, {error: 'bad body'});
    const next = {rev: stored.rev + 1, doc};
    writeFileSync(file + '.tmp', JSON.stringify(next)); renameSync(file + '.tmp', file); // atomic
    return json(res, 200, {rev: next.rev});
  }
  return json(res, 405, {error: 'method not allowed'});
}

function serveStatic(req, res, pathname) {
  let rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  if (rel.includes('..')) return send(res, 400, 'bad request');
  let file = join(WEB, rel);
  const isFile = p => existsSync(p) && statSync(p).isFile();
  if (!isFile(file)) file = join(WEB, rel.startsWith('manage') ? 'manage.html' : 'index.html'); // SPA fallback (e.g. /key/XXXX)
  const type = TYPES[extname(file)] || 'application/octet-stream';
  const cache = file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  send(res, 200, readFileSync(file), {'Content-Type': type, 'Cache-Control': cache});
}

createServer(async (req, res) => {
  try {
    const {pathname} = new URL(req.url, 'http://x');
    if (req.method === 'OPTIONS') return send(res, 204, '', cors);
    if (pathname === '/api/list' || pathname === '/list') return await api(req, res);
    if (pathname === '/healthz') return send(res, 200, 'ok');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed');
    return serveStatic(req, res, pathname);
  } catch (e) {
    return send(res, 500, 'server error');
  }
}).listen(PORT, () => console.log(`to-do server on :${PORT}, data in ${DATA}`));
