'use strict';

// Three interchangeable backends behind one small interface:
//   Upstash Redis (REST)  when UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_URL/TOKEN) are set
//   Vercel Blob (private) when BLOB_READ_WRITE_TOKEN is set (one document, cached: see docStore below)
//   memory                for tests and local runs
// This is a one-person tool: the Blob backend keeps the whole state in one small JSON document, which is fine for one owner and one agent.

const URL_VARS = ['UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL'];
const TOKEN_VARS = ['UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN'];
const pick = (names) => { for (const n of names) if (process.env[n]) return process.env[n]; return ''; };
const safe = (k) => String(k).replace(/[^a-zA-Z0-9._-]/g, '_');

function memoryPrim() {
  const m = new Map();
  return { async read(p) { return m.has(p) ? m.get(p) : null; }, async write(p, s) { m.set(p, s); }, async remove(p) { m.delete(p); } };
}

// ---- Vercel Blob backend: ONE document ("gi/state.json") holds every key, so a request costs at most one read and one write.
// History: the first version stored every key as its own blob and bypassed the cache (useCache:false). A card list read one blob per card and every request
// counted a rate-limit counter with a read and a write, which used up the Hobby plan's 10,000 simple operations a month (Dec 2026) and paused the store.
// Now: reads come from memory for CACHE_MS and cost one blob read when stale or cold; a change is read-fresh, applied and written (one read, one write);
// the rate-limit counters ("rl:" keys) live in memory only and never touch the store; a failing store throws StoreUnavailable (the API answers 503) and
// reads fall back to the last copy this instance saw.
const CACHE_MS = 45000;
const FRESH_MS = 5000;
const DOC_PATH = 'gi/state.json';

class StoreUnavailable extends Error {
  constructor(why) { super('store unavailable'); this.name = 'StoreUnavailable'; this.why = why; }
}

const emptyDoc = () => ({ v: 2, kv: {}, z: {}, s: {} });

// The blob I/O. io.load(fresh) -> doc (importing the old one-blob-per-key layout once if no document exists yet), io.save(doc). io.ops counts reads and writes.
function blobIo(B) {
  const ops = { get: 0, put: 0, list: 0 };
  const notFound = (e) => /not.?found/i.test(String(e && (e.name + ' ' + e.message)));
  const getText = async (path, fresh) => {
    ops.get++;
    const r = await B.get(path, fresh ? { access: 'private', useCache: false } : { access: 'private' }).catch((e) => { if (notFound(e)) return null; throw e; });
    if (!r || r.statusCode !== 200) return null;
    return new Response(r.stream).text();
  };
  const put = async (path, text) => { ops.put++; await B.put(path, text, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 }); };
  // one-time: fold the old per-key blobs (gi/kv/..., gi/z/..., gi/s/...) into the document
  async function importLegacy() {
    const doc = emptyDoc();
    let cursor;
    do {
      ops.list++;
      const page = await B.list({ prefix: 'gi/', limit: 1000, cursor: cursor });
      for (const b of page.blobs) {
        const m = /^gi\/(kv|z|s)\/(.+)$/.exec(b.pathname);
        if (!m) continue;
        const text = await getText(b.pathname, true);
        if (text === null) continue;
        try { doc[m[1]][m[2]] = JSON.parse(text); } catch (e) { /* skip a damaged file */ }
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    await put(DOC_PATH, JSON.stringify(doc));
    return doc;
  }
  return {
    ops: ops,
    async load(fresh) {
      const text = await getText(DOC_PATH, fresh);
      if (text !== null) { try { const d = JSON.parse(text); if (d && d.kv) return d; } catch (e) { /* fall through to a new document */ } }
      return importLegacy();
    },
    async save(doc) { await put(DOC_PATH, JSON.stringify(doc)); }
  };
}

// The same small interface as the other backends, on top of io.load / io.save. opts.cacheMs, opts.now for tests.
function docStore(io, opts) {
  opts = opts || {};
  const cacheMs = opts.cacheMs === undefined ? CACHE_MS : opts.cacheMs;
  const clock = opts.now || Date.now;
  let cache = null, at = 0;
  const counters = new Map();   // "rl:" keys: best effort, per instance, never stored
  const wrap = async (f) => { try { return await f(); } catch (e) { if (e && e.name === 'StoreUnavailable') throw e; throw new StoreUnavailable(String(e && e.name || 'error')); } };
  async function view() {
    if (cache && clock() - at < cacheMs) return cache;
    try { cache = await io.load(false); at = clock(); return cache; } catch (e) {
      if (cache) return cache;   // a failing store: the last copy this instance saw
      throw new StoreUnavailable(String(e && e.name || 'error'));
    }
  }
  async function change(fn) {
    // right after our own write (a card post followed by another) the cached copy is the newest one: skip the extra read
    const doc = cache && clock() - at < FRESH_MS ? cache : await wrap(() => io.load(true));
    const out = fn(doc);
    const now = clock();
    for (const k of Object.keys(doc.kv)) { const e = doc.kv[k]; if (e && e.exp && e.exp < now) delete doc.kv[k]; }
    await wrap(() => io.save(doc));
    cache = doc; at = clock();
    return out;
  }
  const live = (e) => (e && !(e.exp && e.exp < clock()) ? e.v : null);
  return {
    persistent: true,
    ops: () => Object.assign({}, io.ops),
    async getJson(key) { const d = await view(); const v = live(d.kv[safe(key)]); return v === undefined ? null : v; },
    async setJson(key, val, ttl) { return change((d) => { d.kv[safe(key)] = { v: val, exp: ttl ? clock() + ttl * 1000 : 0 }; }); },
    async del(key) { return change((d) => { delete d.kv[safe(key)]; }); },
    async incr(key, ttl) {
      if (/^rl:/.test(key)) {
        let e = counters.get(key);
        if (!e || (e.exp && e.exp < clock())) e = { v: 0, exp: ttl ? clock() + ttl * 1000 : 0 };
        e.v++; counters.set(key, e);
        if (counters.size > 500) for (const [k, x] of counters) if (x.exp && x.exp < clock()) counters.delete(k);
        return e.v;
      }
      return change((d) => { const k = safe(key); let e = d.kv[k]; if (!e || (e.exp && e.exp < clock())) e = { v: 0, exp: ttl ? clock() + ttl * 1000 : 0 }; e.v = Number(e.v) + 1; d.kv[k] = e; return e.v; });
    },
    async zadd(key, score, member) { return change((d) => { const z = d.z[safe(key)] || (d.z[safe(key)] = {}); z[member] = Number(score); }); },
    async zrem(key, member) { return change((d) => { const z = d.z[safe(key)]; if (z) delete z[member]; }); },
    async zrevrange(key, from, to) { const d = await view(); const z = d.z[safe(key)] || {}; const m = Object.keys(z).sort((a, b) => z[b] - z[a]); return m.slice(Number(from), Number(to) < 0 ? undefined : Number(to) + 1); },
    async mgetJson(keys) { const d = await view(); return keys.map((k) => { const v = live(d.kv[safe(k)]); return v === undefined ? null : v; }); },
    async sadd(key, m) { return change((d) => { const k = safe(key); const s = new Set(d.s[k] || []); s.add(m); d.s[k] = [...s]; }); },
    async srem(key, m) { return change((d) => { const k = safe(key); const s = new Set(d.s[k] || []); s.delete(m); d.s[k] = [...s]; }); },
    async smembers(key) { const d = await view(); return d.s[safe(key)] || []; }
  };
}

// the in-memory backend (tests, local runs): one entry per key, no persistence
function emulated(prim, persistent) {
  const rd = async (p, d) => { const s = await prim.read(p); if (s === null) return d; try { return JSON.parse(s); } catch (e) { return d; } };
  const wr = (p, v) => prim.write(p, JSON.stringify(v));
  return {
    persistent: persistent,
    async getJson(key) { const e = await rd('kv/' + safe(key), null); if (!e) return null; if (e.exp && e.exp < Date.now()) return null; return e.v; },
    async setJson(key, val, ttl) { return wr('kv/' + safe(key), { v: val, exp: ttl ? Date.now() + ttl * 1000 : 0 }); },
    async del(key) { return prim.remove('kv/' + safe(key)); },
    async incr(key, ttl) {
      const p = 'kv/' + safe(key); let e = await rd(p, null);
      if (!e || (e.exp && e.exp < Date.now())) e = { v: 0, exp: ttl ? Date.now() + ttl * 1000 : 0 };
      e.v = Number(e.v) + 1; await wr(p, e); return e.v;
    },
    async zadd(key, score, member) { const p = 'z/' + safe(key); const z = await rd(p, {}); z[member] = Number(score); return wr(p, z); },
    async zrem(key, member) { const p = 'z/' + safe(key); const z = await rd(p, {}); delete z[member]; return wr(p, z); },
    async zrevrange(key, from, to) { const z = await rd('z/' + safe(key), {}); const s = Object.keys(z).sort((a, b) => z[b] - z[a]); return s.slice(Number(from), Number(to) < 0 ? undefined : Number(to) + 1); },
    async mgetJson(keys) { return Promise.all(keys.map((k) => this.getJson(k))); },
    async sadd(key, m) { const p = 's/' + safe(key); const s = new Set(await rd(p, [])); s.add(m); return wr(p, [...s]); },
    async srem(key, m) { const p = 's/' + safe(key); const s = new Set(await rd(p, [])); s.delete(m); return wr(p, [...s]); },
    async smembers(key) { return rd('s/' + safe(key), []); }
  };
}

function redis(url, token) {
  const exec = async (args) => {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error('store error');
    return j.result;
  };
  const K = (s) => 'gi:' + s;
  return {
    persistent: true,
    async getJson(key) { const v = await exec(['GET', K(key)]); if (v === null || v === undefined) return null; try { return JSON.parse(v); } catch (e) { return null; } },
    async setJson(key, val, ttl) { return ttl ? exec(['SET', K(key), JSON.stringify(val), 'EX', ttl]) : exec(['SET', K(key), JSON.stringify(val)]); },
    async del(key) { return exec(['DEL', K(key)]); },
    async incr(key, ttl) { const n = await exec(['INCR', K(key)]); if (n === 1 && ttl) await exec(['EXPIRE', K(key), ttl]); return n; },
    async zadd(key, score, member) { return exec(['ZADD', K(key), score, member]); },
    async zrem(key, member) { return exec(['ZREM', K(key), member]); },
    async zrevrange(key, from, to) { return exec(['ZREVRANGE', K(key), from, to]); },
    async mgetJson(keys) { if (!keys.length) return []; const r = await exec(['MGET'].concat(keys.map(K))); return r.map((v) => { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }); },
    async sadd(key, m) { return exec(['SADD', K(key), m]); },
    async srem(key, m) { return exec(['SREM', K(key), m]); },
    async smembers(key) { return exec(['SMEMBERS', K(key)]); }
  };
}

function create() {
  const url = pick(URL_VARS); const token = pick(TOKEN_VARS);
  if (url && token) return Object.assign(redis(url, token), { backend: 'upstash' });
  if (process.env.BLOB_READ_WRITE_TOKEN) return Object.assign(docStore(blobIo(require('@vercel/blob'))), { backend: 'blob' });
  return Object.assign(emulated(memoryPrim(), false), { backend: 'memory' });
}

module.exports = { create, emulated, memoryPrim, docStore, blobIo, StoreUnavailable, CACHE_MS };
