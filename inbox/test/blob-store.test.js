'use strict';
// The Blob backend must stay far below the Hobby plan's 10,000 simple operations a month (it used to burn them: one blob per key, no cache, a counter write per request).
const test = require('node:test');
const assert = require('node:assert');
const Store = require('../lib/store.js');

function fakeBlob(files) {
  const f = new Map(Object.entries(files || {})); const n = { get: 0, put: 0, list: 0 }; let down = false;
  const B = {
    get: async (p) => { n.get++; if (down) throw Object.assign(new Error('store suspended'), { name: 'BlobStoreSuspendedError' }); if (!f.has(p)) throw Object.assign(new Error('not found'), { name: 'BlobNotFoundError' }); return { statusCode: 200, stream: new Response(f.get(p)).body }; },
    put: async (p, t) => { n.put++; if (down) throw new Error('store suspended'); f.set(p, t); },
    list: async () => { n.list++; if (down) throw new Error('store suspended'); return { blobs: [...f.keys()].map((pathname) => ({ pathname })), hasMore: false }; }
  };
  return { B, f, n, setDown: (v) => { down = v; } };
}
const make = (files, opts) => { const fb = fakeBlob(files); const io = Store.blobIo(fb.B); return Object.assign(fb, { io, s: Store.docStore(io, opts) }); };

test('a card list costs no blob read once warm, and one read when cold', async () => {
  const t = make({});
  await t.s.setJson('card:a', { id: 'a', status: 'pending' }); await t.s.zadd('cards', 1, 'a');
  const before = t.n.get;
  for (let i = 0; i < 50; i++) { const ids = await t.s.zrevrange('cards', 0, 199); assert.deepStrictEqual(ids, ['a']); assert.strictEqual((await t.s.mgetJson(['card:a']))[0].id, 'a'); }
  assert.strictEqual(t.n.get, before, 'fifty listings read nothing from the store');
  const cold = Store.docStore(t.io, {}); await cold.zrevrange('cards', 0, 199); await cold.mgetJson(['card:a']);
  assert.strictEqual(t.n.get, before + 1, 'a cold instance reads the one document once');
});

test('rate-limit counters never touch the store', async () => {
  const t = make({});
  for (let i = 0; i < 100; i++) await t.s.incr('rl:o:' + (i % 3), 60);
  assert.deepStrictEqual([t.n.get, t.n.put, t.n.list], [0, 0, 0]);
  assert.strictEqual(await t.s.incr('rl:x', 60), 1); assert.strictEqual(await t.s.incr('rl:x', 60), 2);
});

test('a change is one fresh read and one write (and a second one right after it reuses the copy it just wrote)', async () => {
  let now = 1e12; const t = make({}, { now: () => now });
  await t.s.setJson('k', 1);                    // first call also finds no document and imports the (empty) old layout
  now += 60000;
  const g = t.n.get, p = t.n.put;
  await t.s.setJson('card:b', { id: 'b' });
  assert.strictEqual(t.n.get - g, 1); assert.strictEqual(t.n.put - p, 1);
  await t.s.setJson('card:c', { id: 'c' });
  assert.strictEqual(t.n.get - g, 1, 'no second read within five seconds'); assert.strictEqual(t.n.put - p, 2);
});

test('the old one-blob-per-key layout is folded into the document once', async () => {
  const t = make({ 'gi/kv/card_x': JSON.stringify({ v: { id: 'x', status: 'pending' }, exp: 0 }), 'gi/z/cards': JSON.stringify({ x: 5 }), 'gi/s/set': JSON.stringify(['q']) });
  assert.strictEqual((await t.s.getJson('card:x')).id, 'x');
  assert.deepStrictEqual(await t.s.zrevrange('cards', 0, 9), ['x']);
  assert.deepStrictEqual(await t.s.smembers('set'), ['q']);
  assert.strictEqual(t.n.list, 1);
  const other = Store.docStore(t.io, {}); await other.getJson('card:x');
  assert.strictEqual(t.n.list, 1, 'the import ran once; the document exists now');
});

test('a paused store throws StoreUnavailable on changes and serves the last copy for reads', async () => {
  const t = make({}, { cacheMs: 0 });
  await t.s.setJson('card:a', { id: 'a' });
  t.setDown(true);
  assert.strictEqual((await t.s.getJson('card:a')).id, 'a', 'a stale read still works');
  await assert.rejects(() => t.s.setJson('card:z', {}), (e) => e.name === 'StoreUnavailable');
  const fresh = Store.docStore(t.io, {});
  await assert.rejects(() => fresh.getJson('card:a'), (e) => e.name === 'StoreUnavailable');
  assert.strictEqual(await fresh.incr('rl:login:x', 900), 1, 'the login limiter needs no store');
});

test('a month of normal use stays far below 10,000 operations', async () => {
  const t = make({}, { cacheMs: 45000 });
  // 30 days: 6 news runs (each posts 3 cards and reads decisions) + 1 brief + 4 owner visits (3 list calls each, 1 decision), every call on a cold instance
  let ops = 0;
  for (let day = 0; day < 30; day++) {
    for (let run = 0; run < 7; run++) { const s = Store.docStore(t.io, {}); const g = t.n.get + t.n.put + t.n.list; await s.zrevrange('cards', 0, 199); for (let c = 0; c < (run === 6 ? 1 : 3); c++) { await s.setJson('card:' + day + '-' + run + c, { id: 'c' }); await s.zadd('cards', Date.now() + c, day + '-' + run + c); } await s.setJson('brief:latest', { d: day }); ops += t.n.get + t.n.put + t.n.list - g; }
    for (let v = 0; v < 4; v++) { const s = Store.docStore(t.io, {}); const g = t.n.get + t.n.put + t.n.list; for (let c = 0; c < 3; c++) { await s.zrevrange('cards', 0, 199); await s.mgetJson(['card:x']); } await s.setJson('card:y', { v }); ops += t.n.get + t.n.put + t.n.list - g; }
  }
  assert.ok(ops < 4000, 'operations in a month: ' + ops);
});
