import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

process.env.SUPABASE_URL = 'https://offerline-test.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role';
process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
process.env.CLOUDFLARE_API_TOKEN = 'test-cloudflare-token';
process.env.OFFERLINE_CLOUDFLARE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
process.env.OFFER_TOKEN_PEPPER = 'test-pepper';

const {
  CLOUDFLARE_TIMEOUT_MS, AUTH_TIMEOUT_MS, DATA_TIMEOUT_MS, FUNCTION_MAX_DURATION_S, pasteBudgetMs, handlePaste, sendError
} = await import('../offerline/server.js');
const { supabaseTargetStatus } = await import('./offerline-supabase-guard.js');
const configHandler = (await import('../api/offerline/config.js')).default;

const root = new URL('..', import.meta.url).pathname;

test('Offerline config refuses to fall back to the production Supabase project', () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  try {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
    const missing = response();
    configHandler({}, missing);
    assert.equal(missing.statusCode, 503);
    assert.equal(JSON.stringify(missing.body).includes('hhlgruvqbxzdtktlhhrt'), false);

    process.env.SUPABASE_URL = 'https://offerline-test.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
    const configured = response();
    configHandler({}, configured);
    assert.equal(configured.statusCode, 200);
    assert.equal(configured.body.url, 'https://offerline-test.supabase.co');
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = previousKey;
  }
});

test('the paste timeout sum fits the Pro function limit, and there is only one model call', () => {
  const route = readFileSync(join(root, 'api/offerline/enquiries.js'), 'utf8');
  const server = readFileSync(join(root, 'offerline/server.js'), 'utf8');
  const sql = readFileSync(join(root, 'supabase/offerline.sql'), 'utf8');
  const config = readFileSync(join(root, 'api/offerline/config.js'), 'utf8');
  const maxDuration = Number(route.match(/maxDuration:\s*(\d+)/)[1]);
  assert.equal(maxDuration, FUNCTION_MAX_DURATION_S);
  assert.equal(FUNCTION_MAX_DURATION_S, 60);
  assert.ok(FUNCTION_MAX_DURATION_S <= 800);
  assert.equal(pasteBudgetMs(), AUTH_TIMEOUT_MS + 9 * DATA_TIMEOUT_MS + CLOUDFLARE_TIMEOUT_MS);
  assert.ok(FUNCTION_MAX_DURATION_S * 1000 >= pasteBudgetMs() + 10000);
  assert.equal(server.includes('https://hhlgruvqbxzdtktlhhrt.supabase.co'), false);
  assert.equal(config.includes('https://hhlgruvqbxzdtktlhhrt.supabase.co'), false);
  assert.equal(server.split('https://api.cloudflare.com/client/v4/accounts/').length - 1, 1);
  assert.match(sql, /interval '90 seconds'/);
  assert.equal(supabaseTargetStatus('https://hhlgruvqbxzdtktlhhrt.supabase.co'), 'production');
  assert.equal(supabaseTargetStatus('https://example-test.supabase.co'), 'separate');
  assert.equal(supabaseTargetStatus(''), 'missing');
});

test('this branch does not change the existing site, Cloudflare Workers AI routes or leads schema', () => {
  const changed = execSync('git diff --name-only 6048cd81139d5c01997ace55fa174cc43cdfc630', { cwd: root, encoding: 'utf8' })
    .trim().split('\n').filter(Boolean);
  const forbidden = path => path === 'index.html'
    || path.startsWith('nl/')
    || path === 'demos.html'
    || path === 'demos.js'
    || path === 'demos.css'
    || path.startsWith('frontier-')
    || path.startsWith('api/frontier-')
    || path === 'supabase/setup.sql'
    || path === 'supabase/analytics.sql'
    || path === 'supabase/registered-accounts.sql'
    || path === 'vercel.json'
    || path === 'script.js'
    || path === 'account.js';
  const allowed = path => path === 'OFFERLINE_SETUP.md'
    || path === 'OFFERLINE_PRIVACY.md'
    || path === 'package.json'
    || path === '.github/workflows/offerline.yml'
    || path.startsWith('api/offerline/')
    || path.startsWith('offerline/')
    || path === 'supabase/offerline.sql'
    || path === 'supabase/offerline-profile-migration.sql'
    || path.startsWith('test/offerline-');
  for (const path of changed) {
    assert.equal(forbidden(path), false, path);
    assert.equal(allowed(path), true, path);
  }
});

function response() {
  return {
    statusCode: 200, body: null, headers: {},
    setHeader() {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

const user = '11111111-1111-4111-8111-111111111111';
const business = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const enquiryId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const offerId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

function extraction() {
  return { language: 'en', requested_services: [{ code: 'valet', label: 'Valet', quantity: 1 }], timing_note: '', location_text: '', open_questions: [] };
}

describe('paste timing against mocked Supabase and Cloudflare Workers AI', { concurrency: false }, () => {
  test('a paste with short mock latency finishes well inside the Pro limit', async () => {
    globalThis.fetch = async (url, options = {}) => {
      const target = String(url);
      if (target.includes('api.cloudflare.com/client/v4/accounts/test-account/ai/v1/chat/completions')) {
        await new Promise(resolve => setTimeout(resolve, 200));
        return Response.json({ choices: [{ message: { content: JSON.stringify(extraction()) } }] });
      }
      await new Promise(resolve => setTimeout(resolve, 15));
      if (target.includes('/auth/v1/user')) return Response.json({ id: user });
      if (target.includes('/memberships?')) return Response.json([{ business_id: business, role: 'owner' }]);
      if (target.includes('/businesses?')) return Response.json([{ id: business, name: 'Studio', locale: 'nl', minimum_cents: 0, currency: 'EUR' }]);
      if (target.includes('/services?')) return Response.json([{ code: 'valet', name: 'Valet', unit: 'job', price_cents: 1000, max_qty: 1, active: true }]);
      if (target.includes('/modifiers?')) return Response.json([]);
      if (target.includes('idempotency_key')) return Response.json([]);
      if (target.includes('created_at=gte')) return Response.json([]);
      if (target.includes('rpc/offerline_claim_enquiry')) return Response.json([{ enquiry_id: enquiryId, enquiry_status: 'extracting', claimed: true }]);
      if (target.includes('/offers') && options.method === 'POST') {
        const sent = JSON.parse(options.body);
        return Response.json([{ id: offerId, enquiry_id: enquiryId, business_id: business, status: 'pending_approval', version: 1, total_cents: sent.total_cents, snapshot: sent.snapshot }]);
      }
      return new Response('', { status: 201 });
    };
    const started = Date.now();
    const res = response();
    try {
      await handlePaste({
        method: 'POST',
        headers: { authorization: 'Bearer token', 'idempotency-key': 'latencykey1' },
        body: { text: 'Please valet the car.' }
      }, res);
    } catch (error) { sendError(res, error); }
    const elapsed = Date.now() - started;
    assert.equal(res.statusCode, 201, JSON.stringify(res.body));
    assert.equal(res.body.snapshot.draft_source, 'template');
    assert.equal(res.body.snapshot.total_cents, 1000);
    assert.ok(elapsed < 5000, String(elapsed));
    assert.ok(elapsed < FUNCTION_MAX_DURATION_S * 1000);
  });

  test('a hung model call aborts inside the function limit and does not leave the route running', async () => {
    let failed = false;
    globalThis.fetch = async (url, options = {}) => {
      const target = String(url);
      if (target.includes('api.cloudflare.com/client/v4/accounts/test-account/ai/v1/chat/completions')) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(resolve, 120000);
          options.signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(Object.assign(new Error('The operation was aborted'), { name: 'TimeoutError' }));
          });
        });
      }
      if (target.includes('/auth/v1/user')) return Response.json({ id: user });
      if (target.includes('/memberships?')) return Response.json([{ business_id: business, role: 'owner' }]);
      if (target.includes('/businesses?')) return Response.json([{ id: business, name: 'Studio', locale: 'nl', minimum_cents: 0, currency: 'EUR' }]);
      if (target.includes('/services?')) return Response.json([{ code: 'valet', name: 'Valet', unit: 'job', price_cents: 1000, max_qty: 1, active: true }]);
      if (target.includes('/modifiers?')) return Response.json([]);
      if (target.includes('idempotency_key')) return Response.json([]);
      if (target.includes('created_at=gte')) return Response.json([]);
      if (target.includes('rpc/offerline_claim_enquiry')) return Response.json([{ enquiry_id: enquiryId, enquiry_status: 'extracting', claimed: true }]);
      if (options.method === 'PATCH' && target.includes('status=eq.extracting')) failed = true;
      return new Response(null, { status: 204 });
    };
    const started = Date.now();
    const res = response();
    try {
      await handlePaste({
        method: 'POST',
        headers: { authorization: 'Bearer token', 'idempotency-key': 'latencykey2' },
        body: { text: 'Please valet the car.' }
      }, res);
    } catch (error) { sendError(res, error); }
    const elapsed = Date.now() - started;
    assert.equal(res.statusCode, 502, JSON.stringify(res.body));
    assert.equal(failed, true);
    assert.ok(elapsed >= CLOUDFLARE_TIMEOUT_MS - 500, String(elapsed));
    assert.ok(elapsed < FUNCTION_MAX_DURATION_S * 1000, String(elapsed));
  }, { timeout: 20000 });
});
