import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const root = new URL('..', import.meta.url).pathname;
const userA = '11111111-1111-4111-8111-111111111111';
const userB = '22222222-2222-4222-8222-222222222222';
const businessA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const businessB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function boot() {
  const db = new PGlite();
  await db.exec(`
    create schema if not exists auth;
    create table auth.users (id uuid primary key);
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant anon, authenticated, service_role to postgres;
    grant usage on schema public to anon, authenticated, service_role;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);
  const sql = readFileSync(join(root, 'supabase/offerline.sql'), 'utf8').replace(/create extension if not exists pgcrypto;\s*/i, '');
  await db.exec(sql);
  await db.exec(`
    insert into auth.users (id) values ('${userA}'), ('${userB}');
    insert into public.businesses (id, owner_id, name) values
      ('${businessA}', '${userA}', 'Studio A'),
      ('${businessB}', '${userB}', 'Studio B');
    insert into public.memberships (business_id, user_id, role) values
      ('${businessA}', '${userA}', 'owner'),
      ('${businessB}', '${userB}', 'owner');
    insert into public.enquiries (business_id, raw_text, idempotency_key, status) values
      ('${businessA}', 'enquiry a', 'key-aaaa', 'extracted'),
      ('${businessB}', 'enquiry b', 'key-bbbb', 'extracted');
  `);
  return db;
}

async function asRole(db, role, subject) {
  await db.exec('reset role');
  if (subject) await db.query("select set_config('request.jwt.claim.sub', $1, false)", [subject]);
  else await db.query("select set_config('request.jwt.claim.sub', '', false)");
  await db.exec('set role ' + role);
}

test('anon cannot read Offerline tables or call claim and accept', async () => {
  const db = await boot();
  await asRole(db, 'anon');
  await assert.rejects(() => db.query('select * from public.offers'), /permission denied/i);
  await assert.rejects(() => db.query('select * from public.enquiries'), /permission denied/i);
  await assert.rejects(() => db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'abcdefgh', 'text']), /permission denied/i);
  await assert.rejects(() => db.query('select * from public.offerline_accept($1)', ['hash']), /permission denied/i);
  await assert.rejects(() => db.query("select public.offerline_save_card($1, 0, '[]'::jsonb, '[]'::jsonb)", [businessA]), /permission denied/i);
  await db.close();
});

test('an authenticated member sees only their own tenant and cannot write', async () => {
  const db = await boot();
  await db.query(`
    insert into public.offers (business_id, enquiry_id, snapshot, token_hash)
    select business_id, id, '{"draft":"secret"}'::jsonb, 'hash-' || idempotency_key
    from public.enquiries
  `);
  await asRole(db, 'authenticated', userA);
  const own = await db.query('select raw_text from public.enquiries');
  assert.deepEqual(own.rows.map(row => row.raw_text), ['enquiry a']);
  const foreign = await db.query('select id from public.businesses where id = $1', [businessB]);
  assert.equal(foreign.rows.length, 0);
  const offers = await db.query('select token_hash from public.offers');
  assert.deepEqual(offers.rows.map(row => row.token_hash), ['hash-key-aaaa']);
  const hidden = await db.query("select snapshot->>'draft' as draft from public.offers where token_hash = 'hash-key-bbbb'");
  assert.equal(hidden.rows.length, 0);
  await assert.rejects(() => db.query(
    'insert into public.enquiries (business_id, raw_text, idempotency_key) values ($1, $2, $3)',
    [businessA, 'nope', 'key-cccc']
  ), /permission denied/i);
  await assert.rejects(() => db.query("update public.offers set status = 'accepted'"), /permission denied/i);
  await db.close();
});

test('one idempotency key creates one enquiry even when two claims overlap', async () => {
  const db = await boot();
  await asRole(db, 'service_role');
  const [first, second] = await Promise.all([
    db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'samekey01', 'black golf saturday']),
    db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'samekey01', 'black golf saturday'])
  ]);
  const claimed = [first.rows[0].claimed, second.rows[0].claimed].sort();
  assert.deepEqual(claimed, [false, true]);
  assert.equal(first.rows[0].enquiry_id, second.rows[0].enquiry_id);
  const count = await db.query("select count(*)::int as n from public.enquiries where idempotency_key = 'samekey01'");
  assert.equal(count.rows[0].n, 1);
  const status = await db.query("select status from public.enquiries where idempotency_key = 'samekey01'");
  assert.equal(status.rows[0].status, 'extracting');
  const enquiryId = first.rows[0].enquiry_id;
  await db.query(
    'insert into public.offers (business_id, enquiry_id, snapshot) values ($1, $2, $3::jsonb)',
    [businessA, enquiryId, '{"lines":[]}']
  );
  await assert.rejects(() => db.query(
    'insert into public.offers (business_id, enquiry_id, snapshot) values ($1, $2, $3::jsonb)',
    [businessA, enquiryId, '{"lines":[]}']
  ), /duplicate key/i);
  await db.query(
    'insert into public.extractions (enquiry_id, business_id, model, payload) values ($1, $2, $3, $4::jsonb)',
    [enquiryId, businessA, 'test-model', '{}']
  );
  await assert.rejects(() => db.query(
    'insert into public.extractions (enquiry_id, business_id, model, payload) values ($1, $2, $3, $4::jsonb)',
    [enquiryId, businessA, 'test-model', '{}']
  ), /duplicate key/i);
  const again = await db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'samekey01', 'different text']);
  assert.equal(again.rows[0].claimed, false);
  assert.equal(again.rows[0].enquiry_id, enquiryId);
  await db.close();
});

test('accept is single-use, a repeat is reported, and an expired offer is not accepted', async () => {
  const db = await boot();
  await db.exec('reset role');
  await db.query(`
    insert into public.offers (business_id, enquiry_id, status, version, total_cents, snapshot, token_hash, expires_at)
    select $1, id, 'approved', 2, 1000, '{"lines":[{"kind":"priced"}]}'::jsonb, 'hash-live', now() + interval '1 day'
    from public.enquiries where business_id = $1 limit 1
  `, [businessA]);
  await db.query(`
    insert into public.offers (business_id, enquiry_id, status, version, total_cents, snapshot, token_hash, expires_at)
    select $1, id, 'approved', 2, 1000, '{"lines":[]}'::jsonb, 'hash-old', now() - interval '1 minute'
    from public.enquiries where business_id = $1 and idempotency_key = 'key-bbbb'
  `, [businessB]);
  await db.query(`
    insert into public.enquiries (business_id, raw_text, idempotency_key, status)
    values ($1, 'later', 'key-cccc', 'extracted')
  `, [businessA]);
  await db.query(`
    insert into public.offers (business_id, enquiry_id, status, version, total_cents, snapshot, token_hash, expires_at)
    select $1, id, 'pending_approval', 1, 1000, '{"lines":[]}'::jsonb, 'hash-closed', now() + interval '1 day'
    from public.enquiries where idempotency_key = 'key-cccc'
  `, [businessA]);
  await asRole(db, 'service_role');
  const [left, right] = await Promise.all([
    db.query("select * from public.offerline_accept('hash-live')"),
    db.query("select * from public.offerline_accept('hash-live')")
  ]);
  assert.deepEqual([left.rows[0].result, right.rows[0].result].sort(), ['accepted', 'repeated']);
  const stored = await db.query("select status from public.offers where token_hash = 'hash-live'");
  assert.equal(stored.rows[0].status, 'accepted');
  const expired = await db.query("select * from public.offerline_accept('hash-old')");
  assert.equal(expired.rows[0].result, 'expired');
  const still = await db.query("select status from public.offers where token_hash = 'hash-old'");
  assert.equal(still.rows[0].status, 'approved');
  const closed = await db.query("select * from public.offerline_accept('hash-closed')");
  assert.equal(closed.rows[0].result, 'not_open');

  await db.query(`
    insert into public.enquiries (business_id, raw_text, idempotency_key, status)
    values ($1, 'empty offer', 'key-empty', 'extracted')
  `, [businessA]);
  await db.query(`
    insert into public.offers (business_id, enquiry_id, status, version, total_cents, snapshot, token_hash, expires_at)
    select $1, id, 'approved', 2, 0, '{"lines":[]}'::jsonb, 'hash-empty', now() + interval '1 day'
    from public.enquiries where idempotency_key = 'key-empty'
  `, [businessA]);
  const empty = await db.query("select * from public.offerline_accept('hash-empty')");
  assert.equal(empty.rows[0].result, 'not_open');
  const emptyStatus = await db.query("select status from public.offers where token_hash = 'hash-empty'");
  assert.equal(emptyStatus.rows[0].status, 'approved');
  const closedStatus = await db.query("select status from public.offers where token_hash = 'hash-closed'");
  assert.equal(closedStatus.rows[0].status, 'pending_approval');
  await db.close();
});

test('a stale or unfinished enquiry is continued instead of duplicated', async () => {
  const db = await boot();
  await asRole(db, 'service_role');
  const continued = await db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'key-aaaa', 'replacement text']);
  assert.equal(continued.rows[0].claimed, true);
  const stored = await db.query("select count(*)::int as n, min(raw_text) as raw_text from public.enquiries where idempotency_key = 'key-aaaa'");
  assert.equal(stored.rows[0].n, 1);
  assert.equal(stored.rows[0].raw_text, 'enquiry a');

  await db.query("update public.enquiries set status = 'extracting', claimed_at = now() where idempotency_key = 'key-aaaa'");
  const fresh = await db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'key-aaaa', 'enquiry a']);
  assert.equal(fresh.rows[0].claimed, false);

  await db.query("update public.enquiries set status = 'extracting', claimed_at = now() - interval '2 minutes' where idempotency_key = 'key-aaaa'");
  const stale = await db.query('select * from public.offerline_claim_enquiry($1,$2,$3)', [businessA, 'key-aaaa', 'enquiry a']);
  assert.equal(stale.rows[0].claimed, true);
  assert.equal(stale.rows[0].enquiry_id, continued.rows[0].enquiry_id);
  const after = await db.query("select count(*)::int as n from public.enquiries where business_id = $1 and idempotency_key = 'key-aaaa'", [businessA]);
  assert.equal(after.rows[0].n, 1);
  await db.close();
});

test('unknown cannot be stored as a service code and the sql applies twice', async () => {
  const db = await boot();
  await asRole(db, 'service_role');
  await assert.rejects(() => db.query(
    'insert into public.services (business_id, code, name, unit, price_cents) values ($1, $2, $3, $4, $5)',
    [businessA, 'unknown', 'Mystery', 'job', 100]
  ), /check constraint|unknown/i);
  await db.exec('reset role');
  const sql = readFileSync(join(root, 'supabase/offerline.sql'), 'utf8').replace(/create extension if not exists pgcrypto;\s*/i, '');
  await db.exec(sql);
  const still = await db.query('select count(*)::int as n from public.enquiries');
  assert.equal(still.rows[0].n, 2);
  await db.close();
});

test('a failed card save keeps the previous services, minimum and modifiers', async () => {
  const db = await boot();
  await asRole(db, 'service_role');
  const services = JSON.stringify([{ code: 'valet', name: 'Valet', unit: 'job', price_cents: 7900, max_qty: 1, active: true }]);
  const modifiers = JSON.stringify([{ code: 'weekend', name: 'Weekend', kind: 'fixed', amount: 2000, applies_to: '*', active: true }]);
  await db.query('select public.offerline_save_card($1, 5000, $2::jsonb, $3::jsonb)', [businessA, services, modifiers]);
  await assert.rejects(() => db.query('select public.offerline_save_card($1, 9000, $2::jsonb, $3::jsonb)', [
    businessA,
    JSON.stringify([{ code: 'unknown', name: 'Mystery', unit: 'job', price_cents: 100, max_qty: 1, active: true }]),
    '[]'
  ]), /Invalid service|check constraint|unknown/i);
  const minimum = await db.query('select minimum_cents from public.businesses where id = $1', [businessA]);
  assert.equal(minimum.rows[0].minimum_cents, 5000);
  const stored = await db.query('select code, active from public.services where business_id = $1 order by code', [businessA]);
  assert.deepEqual(stored.rows, [{ code: 'valet', active: true }]);
  const mods = await db.query('select code from public.modifiers where business_id = $1', [businessA]);
  assert.deepEqual(mods.rows.map(row => row.code), ['weekend']);
  await db.query("select public.offerline_save_card($1, 0, $2::jsonb, '[]'::jsonb)", [
    businessA,
    JSON.stringify([{ code: 'call', name: 'Call', unit: 'job', price_cents: 2000, max_qty: 1, active: true }])
  ]);
  const after = await db.query('select code, active from public.services where business_id = $1 order by code', [businessA]);
  assert.deepEqual(after.rows, [{ code: 'call', active: true }, { code: 'valet', active: false }]);
  const gone = await db.query('select count(*)::int as n from public.modifiers where business_id = $1', [businessA]);
  assert.equal(gone.rows[0].n, 0);
  await db.close();
});

test('deleting an enquiry removes its offer and extraction and leaves the other tenant', async () => {
  const db = await boot();
  const ids = await db.query('select id, business_id, idempotency_key from public.enquiries');
  const own = ids.rows.find(row => row.idempotency_key === 'key-aaaa');
  const other = ids.rows.find(row => row.idempotency_key === 'key-bbbb');
  await db.query("insert into public.offers (business_id, enquiry_id, snapshot) values ($1, $2, '{}'::jsonb)", [own.business_id, own.id]);
  await db.query("insert into public.extractions (enquiry_id, business_id, model, payload) values ($1, $2, $3, '{}'::jsonb)", [own.id, own.business_id, 'test']);
  await asRole(db, 'authenticated', userA);
  await assert.rejects(() => db.query('delete from public.enquiries where id = $1', [own.id]), /permission denied/i);
  await asRole(db, 'service_role');
  await db.query('delete from public.enquiries where id = $1', [own.id]);
  const offer = await db.query('select count(*)::int as n from public.offers where enquiry_id = $1', [own.id]);
  const extraction = await db.query('select count(*)::int as n from public.extractions where enquiry_id = $1', [own.id]);
  const kept = await db.query('select count(*)::int as n from public.enquiries where id = $1', [other.id]);
  assert.equal(offer.rows[0].n, 0);
  assert.equal(extraction.rows[0].n, 0);
  assert.equal(kept.rows[0].n, 1);
  await db.close();
});
