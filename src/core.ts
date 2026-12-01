// Shared data model, merge logic, sync client and store.
// Used by both the glasses app (index.html) and the phone/computer manager (manage.html).

export type Item = {id: string; text: string; done: boolean; createdAt: number; updatedAt: number; deleted?: boolean};
export type Category = {id: string; name: string; createdAt: number; updatedAt: number; deleted?: boolean; items: Item[]};
export type Doc = {categories: Category[]};
export type SyncCfg = {url: string; cfId?: string; cfSecret?: string};
export type SyncState = 'off' | 'syncing' | 'ok' | 'error';
export type Snap = {doc: Doc; cfg: SyncCfg; sync: SyncState; key: string};

const DOC_KEY = 'todo.doc.v2.';
const CFG_KEY = 'todo.sync.v2';
const USER_KEY = 'todo.key.v1';
const DEFAULT_SYNC_URL: string = import.meta.env.VITE_SYNC_URL ?? '';

// Access key: 20-35 letters/digits, case-sensitive. It is added to the address once
// (…/?key=XXXX) and is also the name the data is stored under on the sync server.
export const KEY_RE = /^[A-Za-z0-9]{20,35}$/;
export const isValidKey = (k: string) => KEY_RE.test(k);
function keyFromLocation(): string | null {
  const q = new URLSearchParams(location.search);
  const m = location.pathname.match(/\/key\/([^/]+)\/?$/);
  const cands = [q.get('key'), q.get(''), m ? decodeURIComponent(m[1]) : null]; // ?key=X, ?=X, /key/X
  return cands.find((v): v is string => !!v && isValidKey(v)) ?? null;
}
const TOMBSTONE_MS = 30 * 24 * 60 * 60 * 1000;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const now = () => Date.now();

// ---------- merge (per-record, newest edit wins, deletes are tombstones) ----------
function mergeById<T extends {id: string; updatedAt: number}>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const o = m.get(x.id);
    if (!o || x.updatedAt > o.updatedAt) m.set(x.id, x);
  }
  return [...m.values()];
}
const byCreated = (x: {createdAt: number; id: string}, y: {createdAt: number; id: string}) =>
  x.createdAt - y.createdAt || (x.id < y.id ? -1 : 1);

export function mergeDocs(a: Doc, b: Doc): Doc {
  const cutoff = now() - TOMBSTONE_MS;
  const live = <T extends {deleted?: boolean; updatedAt: number}>(x: T) => !x.deleted || x.updatedAt > cutoff;
  const ids = new Set([...a.categories, ...b.categories].map(c => c.id));
  const categories: Category[] = [];
  for (const id of ids) {
    const ca = a.categories.find(c => c.id === id);
    const cb = b.categories.find(c => c.id === id);
    const win = !ca ? cb! : !cb ? ca : cb.updatedAt > ca.updatedAt ? cb : ca;
    const items = mergeById(ca?.items ?? [], cb?.items ?? []).filter(live).sort(byCreated);
    if (live(win)) categories.push({...win, items});
  }
  return {categories: categories.sort(byCreated)};
}
const norm = (d: Doc) => JSON.stringify(mergeDocs(d, {categories: []}));

export const visibleCategories = (d: Doc) => d.categories.filter(c => !c.deleted);
export const visibleItems = (c: Category) => c.items.filter(i => !i.deleted);

// ---------- sync client (talks to worker/worker.js) ----------
const syncUrl = (c: SyncCfg) => c.url || DEFAULT_SYNC_URL;
const active = (s: Snap) => !!(s.key && syncUrl(s.cfg));
const endpoint = (c: SyncCfg) => syncUrl(c).replace(/\/+$/, '') + '/list';

async function syncOnce(cfg: SyncCfg, key: string, local: Doc): Promise<Doc> {
  const headers: Record<string, string> = {Authorization: `Bearer ${key}`};
  // Optional Cloudflare Access service token (only needed if the API sits behind Access).
  if (cfg.cfId && cfg.cfSecret) {
    headers['CF-Access-Client-Id'] = cfg.cfId;
    headers['CF-Access-Client-Secret'] = cfg.cfSecret;
  }
  let doc = local;
  for (let attempt = 0; attempt < 3; attempt++) {
    const g = await fetch(endpoint(cfg), {headers});
    if (!g.ok) throw new Error(`GET ${g.status}`);
    const remote = (await g.json()) as {rev: number; doc: Doc | null};
    const remoteDoc = remote.doc ?? {categories: []};
    doc = mergeDocs(doc, remoteDoc);
    if (norm(doc) === norm(remoteDoc)) return doc;
    const p = await fetch(endpoint(cfg), {
      method: 'PUT',
      headers: {...headers, 'Content-Type': 'application/json', 'If-Match': String(remote.rev)},
      body: JSON.stringify({doc}),
    });
    if (p.ok) return doc;
    if (p.status !== 409) throw new Error(`PUT ${p.status}`);
  }
  throw new Error('conflict');
}

// ---------- store ----------
function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

let snap: Snap = {doc: {categories: []}, cfg: {url: ''}, sync: 'off', key: ''};
const subs = new Set<() => void>();
const emit = (p: Partial<Snap>) => {
  snap = {...snap, ...p};
  subs.forEach(f => f());
};
export const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const getSnap = () => snap;

let debounce: number | undefined;
let poll: number | undefined;
let inflight = false;
let again = false;

export async function runSync() {
  if (!active(snap)) return emit({sync: 'off'});
  if (inflight) {
    again = true;
    return;
  }
  inflight = true;
  emit({sync: 'syncing'});
  try {
    const merged = await syncOnce(snap.cfg, snap.key, snap.doc);
    const doc = mergeDocs(snap.doc, merged);
    if (norm(doc) !== norm(snap.doc)) save(DOC_KEY + snap.key, doc);
    emit({doc: norm(doc) === norm(snap.doc) ? snap.doc : doc, sync: 'ok'});
  } catch {
    emit({sync: 'error'});
  } finally {
    inflight = false;
    if (again) {
      again = false;
      scheduleSync();
    }
  }
}
function scheduleSync() {
  window.clearTimeout(debounce);
  debounce = window.setTimeout(runSync, 600);
}
function startPolling() {
  stopPolling();
  poll = window.setInterval(runSync, 20000);
}
function stopPolling() {
  window.clearInterval(poll);
  poll = undefined;
}

function stripKeyFromAddress() {
  const path = location.pathname.replace(/\/+key(\/[^/]*)?\/?$/, '/');
  history.replaceState(null, '', path + location.hash);
}
function loadKey(key: string) {
  const doc = key ? mergeDocs(load<Doc>(DOC_KEY + key, {categories: []}), {categories: []}) : {categories: []};
  emit({key, doc, sync: 'off'});
  runSync();
}

let started = false;
export function initStore() {
  if (started) return;
  started = true;
  const cfg = load<SyncCfg>(CFG_KEY, {url: ''});
  snap = {...snap, cfg: {url: cfg.url ?? '', cfId: cfg.cfId, cfSecret: cfg.cfSecret}};
  const fromUrl = keyFromLocation();
  if (fromUrl) {
    save(USER_KEY, fromUrl);
    stripKeyFromAddress();
  }
  const stored = fromUrl ?? load<string>(USER_KEY, '');
  snap = {...snap, key: isValidKey(stored) ? stored : ''};
  if (snap.key) snap = {...snap, doc: mergeDocs(load<Doc>(DOC_KEY + snap.key, {categories: []}), {categories: []})};
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      startPolling();
      runSync();
    } else stopPolling();
  });
  if (document.visibilityState === 'visible') startPolling();
  runSync();
}

/** Enter a key by hand. Returns false if it is not 20-35 letters/digits. */
export function setKey(k: string): boolean {
  const key = k.trim();
  if (!isValidKey(key)) return false;
  save(USER_KEY, key);
  loadKey(key);
  return true;
}
export function forgetKey() {
  save(USER_KEY, '');
  loadKey('');
}

function mutate(fn: (d: Doc) => Doc) {
  if (!snap.key) return;
  const doc = fn(snap.doc);
  save(DOC_KEY + snap.key, doc);
  emit({doc});
  if (active(snap)) scheduleSync();
}
const mapCat = (d: Doc, cid: string, fn: (c: Category) => Category): Doc => ({
  categories: d.categories.map(c => (c.id === cid ? fn(c) : c)),
});

export function addCategory(name: string) {
  const n = name.trim();
  if (!n) return;
  mutate(d => ({categories: [...d.categories, {id: uid(), name: n, createdAt: now(), updatedAt: now(), items: []}]}));
}
export function deleteCategories(ids: string[]) {
  mutate(d => ({categories: d.categories.map(c => (ids.includes(c.id) ? {...c, deleted: true, updatedAt: now()} : c))}));
}
export function addItem(cid: string, text: string) {
  const t = text.trim();
  if (!t) return;
  mutate(d => mapCat(d, cid, c => ({...c, items: [...c.items, {id: uid(), text: t, done: false, createdAt: now(), updatedAt: now()}]})));
}
export function toggleItem(cid: string, iid: string) {
  mutate(d => mapCat(d, cid, c => ({...c, items: c.items.map(i => (i.id === iid ? {...i, done: !i.done, updatedAt: now()} : i))})));
}
export function deleteItems(cid: string, ids: string[]) {
  mutate(d => mapCat(d, cid, c => ({...c, items: c.items.map(i => (ids.includes(i.id) ? {...i, deleted: true, updatedAt: now()} : i))})));
}

export function setSyncCfg(p: Partial<SyncCfg>) {
  const cfg = {...snap.cfg, ...p};
  save(CFG_KEY, cfg);
  emit({cfg});
  runSync();
}
export const setSyncUrl = (url: string) => setSyncCfg({url: url.trim()});
export const syncReady = (s: Snap) => active(s);
export const hasDefaultSyncUrl = DEFAULT_SYNC_URL !== '';
