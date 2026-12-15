import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleBatches } from '../server/batches.mjs';
import { openMarketDatabase } from '../server/sqlite.mjs';

const seller = 'a'.repeat(48);
const visitor = 'b'.repeat(48);
const other = 'c'.repeat(48);
const uid = () => crypto.randomUUID();
const future = minutes => new Date(Date.now() + minutes * 60000).toISOString();

function batch(overrides = {}) {
  return { action: 'create', id: uid(), shop: 'Family test stall', title: 'Fresh regag',
    place: 'Mezaira’a', minimum: 6, capacity: 8, cents: 500, deadline: future(30), pickupAt: future(60), ...overrides };
}
function reserve(batchId, qty = 1) {
  return { action: 'reserve', id: uid(), batch: batchId, qty };
}
const decide = (id, decision) => ({ action: 'decide', batch: id, decision });
async function call(db, token, data) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const request = new Request('https://example.invalid/api/batches', {
    method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined,
  });
  const r = await handleBatches(request, db);
  return { code: r.status, body: await r.json() };
}

test('the sixth portion creates one seller request and the owner confirms it once', async t => {
  const db = openMarketDatabase();
  t.after(() => db.close());
  const offer = batch();
  assert.deepEqual((await call(db, undefined)).body, { batches: [], inbox: [] });
  assert.equal((await call(db, seller, offer)).code, 201);
  assert.equal((await call(db, seller, offer)).code, 200);
  assert.equal((await call(db, other, offer)).code, 409);
  assert.equal((await call(db, seller, { ...offer, cents: 999 })).code, 409);

  for (let i = 0; i < 5; i++) assert.equal((await call(db, uid(), reserve(offer.id))).code, 201);
  let state = (await call(db, seller)).body;
  assert.equal(state.batches[0].reserved, 5);
  assert.equal(state.batches[0].status, 'open');
  assert.deepEqual(state.inbox, []);
  assert.equal((await call(db, seller, decide(offer.id, 'confirm'))).code, 409);
  const sixth = reserve(offer.id);
  assert.equal((await call(db, visitor, sixth)).code, 201);
  assert.equal((await call(db, visitor, sixth)).code, 200);
  assert.equal((await call(db, other, sixth)).code, 409);
  assert.equal((await call(db, visitor, { ...sixth, qty: 2 })).code, 409);
  state = (await call(db, seller)).body;
  assert.equal(state.inbox.length, 1);
  assert.equal(state.inbox[0].batchId, offer.id);
  assert.equal(state.batches[0].status, 'awaiting');
  assert.equal(state.batches[0].reserved, 6);
  assert.equal(state.batches[0].available, 2);
  assert.equal(state.batches[0].mine, true);
  assert.equal(state.batches[0].myReserved, 0);

  const customer = (await call(db, visitor)).body;
  assert.equal(customer.batches[0].myReserved, 1);
  assert.equal(customer.batches[0].mine, false);
  assert.ok(!('owner' in customer.batches[0]));
  assert.deepEqual(customer.inbox, []);
  assert.equal((await call(db, visitor, decide(offer.id, 'confirm'))).code, 403);
  assert.equal((await call(db, seller, decide(offer.id, 'confirm'))).body.batch.status, 'confirmed');
  assert.equal((await call(db, seller, decide(offer.id, 'confirm'))).code, 200);
  assert.equal((await call(db, seller, decide(offer.id, 'decline'))).code, 409);
  assert.deepEqual((await call(db, seller)).body.inbox, []);
  assert.equal((await call(db, visitor, reserve(offer.id, 2))).body.batch.available, 0);
  assert.equal((await call(db, visitor, reserve(offer.id))).code, 409);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM q_batch_requests').first().n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM q_orders').first().n, 0);
});

test('separate SQLite connections cannot oversell concurrent reservations or recreate the request', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'qafilah-batch-'));
  const filename = join(directory, 'shared.sqlite');
  const left = openMarketDatabase(filename), right = openMarketDatabase(filename);
  t.after(() => { left.close(); right.close(); rmSync(directory, { recursive: true, force: true }); });
  const offer = batch({ capacity: 6 });
  assert.equal((await call(left, seller, offer)).code, 201);
  assert.equal((await call(right, visitor, reserve(offer.id, 5))).code, 201);
  const ids = [reserve(offer.id), reserve(offer.id)];
  const pair = await Promise.all(ids.map((r, i) => call(i ? left : right, i ? visitor : other, r)));
  assert.deepEqual(pair.map(r => r.code).sort(), [201, 409]);
  const winner = pair.findIndex(r => r.code === 201);
  assert.equal((await call(left, winner ? visitor : other, ids[winner])).code, 200);
  const state = (await call(right, seller)).body;
  assert.equal(state.inbox.length, 1);
  assert.equal(state.batches[0].available, 0);
  assert.equal(state.batches[0].reserved, 6);
});

test('failure to enqueue seller approval rolls back the triggering reservation', async t => {
  const db = openMarketDatabase();
  t.after(() => db.close());
  const offer = batch({ minimum: 1 });
  await call(db, seller, offer);
  db.prepare("CREATE TRIGGER simulated_queue_error BEFORE INSERT ON q_batch_requests BEGIN SELECT RAISE(ABORT, 'test'); END").run();
  const hold = reserve(offer.id);
  assert.equal((await call(db, visitor, hold)).code, 503);
  assert.equal((await call(db, seller)).body.batches[0].reserved, 0);
  db.prepare('DROP TRIGGER simulated_queue_error').run();
  assert.equal((await call(db, visitor, hold)).body.batch.status, 'awaiting');
});

test('deadlines close reservations, allow an earned confirmation until pickup, and preserve retry semantics', async t => {
  const db = openMarketDatabase();
  t.after(() => db.close());
  const tooSmall = batch(), ready = batch({ minimum: 1 });
  await call(db, seller, tooSmall);
  await call(db, seller, ready);
  const held = reserve(ready.id);
  await call(db, visitor, held);
  db.prepare('UPDATE q_batches SET deadline=?').bind(future(-1)).run();
  const state = (await call(db, seller)).body;
  assert.equal(state.batches.find(b => b.id === tooSmall.id).status, 'expired');
  assert.equal(state.batches.find(b => b.id === ready.id).status, 'awaiting');
  assert.equal(state.batches.find(b => b.id === ready.id).available, 0);
  assert.equal((await call(db, visitor, reserve(ready.id))).code, 409);
  assert.equal((await call(db, visitor, held)).code, 200);
  assert.equal((await call(db, seller, decide(tooSmall.id, 'confirm'))).code, 409);
  assert.equal((await call(db, seller, decide(ready.id, 'confirm'))).code, 200);
  db.prepare('UPDATE q_batches SET deadline=?,pickup_at=? WHERE id=?').bind(future(-3), future(-2), ready.id).run();
  assert.equal((await call(db, visitor)).body.batches.find(b => b.id === ready.id).status, 'expired');
});

test('decline closes the batch for visitors, keeps existing participants informed and does not create a sale', async t => {
  const db = openMarketDatabase();
  t.after(() => db.close());
  const offer = batch({ minimum: 1 });
  await call(db, seller, offer);
  await call(db, visitor, reserve(offer.id));
  assert.equal((await call(db, other, decide(offer.id, 'decline'))).code, 403);
  const stopped = await call(db, seller, decide(offer.id, 'decline'));
  assert.equal(stopped.body.batch.status, 'declined');
  assert.equal(stopped.body.batch.available, 0);
  assert.equal((await call(db, seller, decide(offer.id, 'decline'))).code, 200);
  assert.equal((await call(db, other, reserve(offer.id))).code, 409);
  assert.equal((await call(db, other)).body.batches.length, 0);
  assert.equal((await call(db, visitor)).body.batches[0].status, 'declined');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM q_orders').first().n, 0);
});

test('validates quantities, prices, public pickup details, and absolute UTC/AED inputs', async t => {
  const db = openMarketDatabase();
  t.after(() => db.close());
  const initial = batch();
  assert.equal((await call(db, undefined, initial)).code, 403);
  const invalid = [{ minimum: 0 }, { minimum: 9 }, { capacity: 1.5 }, { cents: 0 }, { place: '' },
    { deadline: '2099-02-30T16:00:00+04:00' }, { deadline: '2099-12-09T16:00' }, { deadline: future(-1) },
    { deadline: future(120), pickupAt: future(90) }];
  for (const options of invalid) assert.equal((await call(db, seller, { ...initial, ...options })).code, 400);
  const zoned = batch({ deadline: '2099-12-09T15:45:00+04:00', pickupAt: '2099-12-09T16:00:00+04:00' });
  const saved = await call(db, seller, zoned);
  assert.equal(saved.body.batch.pickupAt, '2099-12-09T12:00:00.000Z');
  assert.equal((await call(db, visitor, reserve(zoned.id, 0))).code, 400);
  const crossOrigin = new Request('https://example.invalid/api/batches', { method:'POST',
    headers:{Authorization:'Bearer '+seller,Origin:'https://outside.invalid'},body:JSON.stringify(zoned) });
  assert.equal((await handleBatches(crossOrigin,db)).status, 403);
});
