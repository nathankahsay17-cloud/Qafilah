const idPattern = /^[a-z\d-]{16,80}$/i;
const tokenPattern = /^Bearer ([a-f\d-]{32,100})$/i;
const validId = value => typeof value === 'string' && idPattern.test(value);
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', Vary: 'Authorization' } });
}
const error = (message, status = 400) => json({ error: message }, status);

async function sessionHash(request) {
  const match = tokenPattern.exec(request.headers.get('Authorization') || '');
  if (!match) return '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(match[1]));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function label(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  return s.length <= max && !/[\u0000-\u001f\u007f]/u.test(s) ? s : '';
}

// Store all instants in the same UTC representation so SQLite and D1 compare them identically.
function timestamp(value) {
  if (typeof value !== 'string') return '';
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!parts) return '';
  const [, year, month, day, hour, minute, second] = parts;
  if (+month < 1 || +month > 12 || +day < 1 || +day > new Date(Date.UTC(+year, +month, 0)).getUTCDate() ||
      +hour > 23 || +minute > 59 || +(second || 0) > 59) return '';
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
}

const sumReserved = 'COALESCE((SELECT SUM(r.qty) FROM q_batch_reservations r WHERE r.batch = b.id), 0)';
const projection = `
    SELECT b.id, b.owner, b.shop, b.title, b.place, b.minimum, b.capacity, b.cents,
           b.deadline, b.pickup_at AS pickupAt, b.decision, q.requested_at AS requestedAt,
           ${sumReserved} AS reserved,
           COALESCE((SELECT SUM(r.qty) FROM q_batch_reservations r WHERE r.batch = b.id AND r.visitor = ?), 0) AS myReserved
    FROM q_batches b
    LEFT JOIN q_batch_requests q ON q.batch = b.id`;

function present(raw, viewer, now) {
  const { owner, decision, ...batch } = raw;
  let status = decision;
  if (decision !== 'declined' && (batch.pickupAt <= now || (decision === 'open' && batch.deadline <= now && !batch.requestedAt))) {
    status = 'expired';
  } else if (decision === 'open' && batch.requestedAt) {
    status = 'awaiting';
  }
  const remaining = Math.max(0, batch.capacity - batch.reserved);
  const available = now < batch.deadline && (decision === 'open' || decision === 'confirmed') ? remaining : 0;
  return { ...batch, mine: Boolean(viewer && viewer === owner), status, remaining, available };
}

function fetchBatch(db, id, viewer) {
  return db.prepare(projection + ' WHERE b.id = ?').bind(viewer, id).first();
}

async function list(db, viewer, now) {
  const upcoming = db.prepare(projection + `
     WHERE (b.pickup_at > ? AND b.decision <> 'declined') OR b.owner = ?
       OR EXISTS (SELECT 1 FROM q_batch_reservations r WHERE r.batch = b.id AND r.visitor = ?)
     ORDER BY (b.pickup_at > ?) DESC, b.pickup_at DESC, b.id
     LIMIT 400`).bind(viewer, now, viewer, viewer, now).all();
  const pending = viewer ? db.prepare(`
     SELECT q.batch AS batchId, q.requested_at AS requestedAt
     FROM q_batch_requests q JOIN q_batches b ON b.id = q.batch
     WHERE b.owner = ? AND b.decision = 'open' AND b.pickup_at > ?
     ORDER BY q.requested_at DESC LIMIT 400`).bind(viewer, now).all() : { results: [] };
  const [all, requests] = await Promise.all([upcoming, pending]);
  return json({ batches: all.results.map(r => present(r, viewer, now)), inbox: requests.results });
}

async function create(db, data, viewer, now) {
  const { id, minimum, capacity, cents } = data;
  const shop = label(data.shop, 80), title = label(data.title, 100), place = label(data.place, 100);
  const deadline = timestamp(data.deadline), pickupAt = timestamp(data.pickupAt);
  if (!validId(id) || !shop || !title || !place || !integer(minimum, 1, 10000) || !integer(capacity, minimum, 10000) ||
      !integer(cents, 1, 10000000) || !deadline || !pickupAt || pickupAt < deadline) {
    return error('Check the batch name, stall, pickup, minimum, capacity, price and times.');
  }
  const fields = { shop, title, place, minimum, capacity, cents, deadline, pickupAt };
  const insert = await db.prepare(`
    INSERT INTO q_batches(id,owner,shop,title,place,minimum,capacity,cents,deadline,pickup_at,created_at)
    SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ? > ?
    ON CONFLICT(id) DO NOTHING`).bind(id, viewer, shop, title, place, minimum, capacity, cents, deadline, pickupAt,
      now, deadline, now).run();
  const row = await fetchBatch(db, id, viewer);
  if (!row) return error('Use a future reservation deadline and pickup time.');
  if (row.owner !== viewer || !Object.entries(fields).every(([k, v]) => row[k] === v)) {
    return error('This batch ID already belongs to a different offer.', 409);
  }
  return json({ batch: present(row, viewer, now) }, insert.meta.changes ? 201 : 200);
}

async function reserve(db, data, viewer, now) {
  const { id, batch, qty } = data;
  if (!validId(id) || !validId(batch) || !integer(qty, 1, 10000)) return error('Select a batch and a positive number of portions.');
  const reservePortions = db.prepare(`
    INSERT INTO q_batch_reservations(id,batch,visitor,qty,created_at)
    SELECT ?,b.id,?,?,? FROM q_batches b
    WHERE b.id = ? AND b.decision <> 'declined' AND b.deadline > ?
      AND b.capacity - ${sumReserved} >= ?
    ON CONFLICT(id) DO NOTHING`).bind(id, viewer, qty, now, batch, now, qty);
  const requestConfirmation = db.prepare(`
    INSERT INTO q_batch_requests(batch,requested_at)
    SELECT b.id,? FROM q_batches b
    WHERE b.id = ? AND b.decision = 'open' AND ${sumReserved} >= b.minimum
      AND EXISTS (SELECT 1 FROM q_batch_reservations r WHERE r.id = ? AND r.batch = b.id AND r.visitor = ?)
    ON CONFLICT(batch) DO NOTHING`).bind(now, batch, id, viewer);
  // Both writes commit or roll back together. The condition reads the capacity inside the write.
  const [written] = await db.batch([reservePortions, requestConfirmation]);
  const reservation = await db.prepare('SELECT batch,visitor,qty FROM q_batch_reservations WHERE id = ?').bind(id).first();
  const row = await fetchBatch(db, batch, viewer);
  if (!row) return error('Batch was not found.', 404);
  if (!reservation) return error('Reservations are closed or there are too few portions remaining.', 409);
  if (reservation.batch !== batch || reservation.visitor !== viewer || reservation.qty !== qty) return error('Reservation ID conflict.', 409);
  return json({ batch: present(row, viewer, now), reservationId: id }, written.meta.changes ? 201 : 200);
}

async function decide(db, data, viewer, now) {
  const { batch, decision } = data;
  if (!validId(batch) || !['confirm', 'decline'].includes(decision)) return error('Choose confirm or decline for a batch.');
  const result = decision === 'confirm' ? 'confirmed' : 'declined';
  await db.prepare(`
    UPDATE q_batches SET decision = ?, decided_at = ?
    WHERE id = ? AND owner = ? AND decision = 'open' AND pickup_at > ?
      AND (EXISTS (SELECT 1 FROM q_batch_requests q WHERE q.batch = q_batches.id) OR (? = 'declined' AND deadline > ?))
    `).bind(result, now, batch, viewer, now, result, now).run();
  const row = await fetchBatch(db, batch, viewer);
  if (!row || row.owner !== viewer) return error('Only this batch’s seller can make that decision.', 403);
  if (row.decision !== result) return error('The minimum has not been reached, the window has closed, or the seller already decided.', 409);
  return json({ batch: present(row, viewer, now) });
}

export async function handleBatches(request, db) {
  if (!db) return error('The shared batch service is temporarily unavailable.', 503);
  try {
    const viewer = await sessionHash(request), now = new Date().toISOString();
    if (request.method === 'GET') return await list(db, viewer, now);
    if (request.method !== 'POST') return error('Unsupported method.', 405);
    const origin = request.headers.get('Origin');
    if (origin && origin !== new URL(request.url).origin) return error('Invalid request origin.', 403);
    if (!viewer) return error('A browser session is required.', 403);
    const raw = await request.text();
    if (raw.length > 12000) return error('Request too large.', 413);
    let data;
    try { data = JSON.parse(raw); } catch { return error('Invalid JSON.'); }
    switch (data?.action) {
      case 'create': return await create(db, data, viewer, now);
      case 'reserve': return await reserve(db, data, viewer, now);
      case 'decide': return await decide(db, data, viewer, now);
      default: return error('Unknown batch action.');
    }
  } catch {
    return error('The shared batch service is temporarily unavailable. Please retry.', 503);
  }
}
