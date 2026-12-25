import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { XAI_TIMEOUT_MS } from '../offerline/server.js';

const root = new URL('..', import.meta.url).pathname;

test('the model call is shorter than the declared function budget, and there is only one', () => {
  const route = readFileSync(join(root, 'api/offerline/enquiries.js'), 'utf8');
  const server = readFileSync(join(root, 'offerline/server.js'), 'utf8');
  const maxDuration = Number(route.match(/maxDuration:\s*(\d+)/)[1]);
  assert.equal(XAI_TIMEOUT_MS, 6000);
  assert.ok(maxDuration * 1000 >= XAI_TIMEOUT_MS + 15000);
  assert.equal(server.split('https://api.x.ai/').length - 1, 1);
});

test('this branch does not change the existing site, Gemini routes or leads schema', () => {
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
    || path === 'package.json'
    || path.startsWith('api/offerline/')
    || path.startsWith('offerline/')
    || path === 'supabase/offerline.sql'
    || path.startsWith('test/offerline-');
  for (const path of changed) {
    assert.equal(forbidden(path), false, path);
    assert.equal(allowed(path), true, path);
  }
});
