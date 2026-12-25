import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

process.env.SUPABASE_URL = 'https://offerline-test.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role';
process.env.XAI_API_KEY = 'test-xai';
process.env.XAI_MODEL = 'test-model';
process.env.OFFER_TOKEN_PEPPER = 'test-pepper';

const { handleBusiness, handleGetOffer, handlePaste, handleDecide, handleAccept, sendError } = await import('../offerline/server.js');

const user = '11111111-1111-4111-8111-111111111111';
const own = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const foreign = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const offerId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function response() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

async function run(fn, req) {
  const res = response();
  try { await fn(req, res); }
  catch (error) { sendError(res, error); }
  return res;
}

function hash(token) {
  return createHash('sha256').update('test-pepper\n' + token).digest('hex');
}

describe('offerline http auth', { concurrency: false }, () => {
  test('missing and rejected tokens are unauthorized before any tenant data is read', async () => {
    const urls = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response('{}', { status: 401 });
    };
    const missing = await run(handlePaste, { method: 'POST', headers: {}, body: { text: 'hello there', idempotency_key: 'abcdefgh' } });
    assert.equal(missing.statusCode, 401);
    assert.equal(missing.body.error, 'Sign in required.');
    assert.deepEqual(urls, []);

    const rejected = await run(handleBusiness, { method: 'GET', headers: { authorization: 'Bearer nope' } });
    assert.equal(rejected.statusCode, 401);
    assert.equal(urls.length, 1);
    assert.match(urls[0], /\/auth\/v1\/user$/);
    assert.equal(urls.some(url => url.includes('/rest/v1/')), false);
  });

  test('a signed-in user cannot read or decide another tenant offer', async () => {
    const calls = [];
    globalThis.fetch = async (url, options = {}) => {
      const target = String(url);
      calls.push({ target, method: options.method || 'GET' });
      if (target.includes('/auth/v1/user')) return Response.json({ id: user });
      if (target.includes('/memberships?')) return Response.json([{ business_id: own, role: 'owner' }]);
      if (target.includes('/businesses?')) return Response.json([{ id: own, name: 'A', locale: 'nl', minimum_cents: 0, currency: 'EUR' }]);
      if (target.includes('/services?')) return Response.json([]);
      if (target.includes('/modifiers?')) return Response.json([]);
      if (target.includes('/offers?')) return Response.json([{
        id: offerId, business_id: foreign, enquiry_id: offerId, status: 'pending_approval',
        version: 1, total_cents: 100, snapshot: { draft: 'secret', blockers: [] }
      }]);
      return Response.json([]);
    };
    const res = await run(handleGetOffer, { method: 'GET', headers: { authorization: 'Bearer token' }, query: { id: offerId } });
    assert.equal(res.statusCode, 404);
    assert.equal(JSON.stringify(res.body).includes('secret'), false);
    const decided = await run(handleDecide, {
      method: 'POST', headers: { authorization: 'Bearer token' }, query: { id: offerId },
      body: { action: 'approve', version: 1 }
    });
    assert.equal(decided.statusCode, 404);
    assert.equal(JSON.stringify(decided.body).includes('secret'), false);
    assert.equal(calls.some(call => call.method === 'PATCH' || call.method === 'POST'), false);
  });

  test('accept responses follow the database result and do not leak a missing offer', async () => {
    const expiredToken = 'a'.repeat(40);
    const repeatedToken = 'b'.repeat(40);
    const missingToken = 'c'.repeat(40);
    globalThis.fetch = async (url, options = {}) => {
      const target = String(url);
      if (target.includes('rpc/offerline_accept')) {
        const sent = JSON.parse(options.body).p_token_hash;
        if (sent === hash(expiredToken)) return Response.json([{ result: 'expired', offer_id: offerId, business_id: own, snapshot: { draft: 'secret' } }]);
        if (sent === hash(repeatedToken)) return Response.json([{ result: 'repeated', offer_id: offerId, business_id: own, snapshot: { draft: 'Priced lines only', lines: [], total_cents: 1000, language: 'en' } }]);
        return Response.json([{ result: 'not_found' }]);
      }
      if (target.includes('/businesses?')) return Response.json([{ name: 'Studio' }]);
      if (target.includes('/audit_log')) return Response.json([]);
      return Response.json([]);
    };
    const expired = await run(handleAccept, { method: 'POST', query: { token: expiredToken }, body: {} });
    assert.equal(expired.statusCode, 404);
    const fromBody = await run(handleAccept, { method: 'POST', body: { token: expiredToken } });
    assert.equal(fromBody.statusCode, 410);
    assert.equal(JSON.stringify(fromBody.body).includes('secret'), false);
    const repeated = await run(handleAccept, { method: 'POST', body: { token: repeatedToken } });
    assert.equal(repeated.statusCode, 200);
    assert.equal(repeated.body.status, 'accepted');
    assert.equal(repeated.body.time_reserved, false);
    assert.equal(repeated.body.emailed, false);
    const missing = await run(handleAccept, { method: 'POST', body: { token: missingToken } });
    assert.equal(missing.statusCode, 404);
  });
});
