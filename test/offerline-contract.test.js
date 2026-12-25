import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const sql = readFileSync(join(root, 'supabase/offerline.sql'), 'utf8');
const server = readFileSync(join(root, 'offerline/server.js'), 'utf8');

test('Offerline SQL does not touch the studio leads table and locks anon out', () => {
  assert.equal(/alter table public\.leads|public\.admin_users|website_events|frontier-ai/i.test(sql), false);
  for (const table of ['businesses', 'memberships', 'services', 'modifiers', 'enquiries', 'extractions', 'offers', 'audit_log']) {
    assert.match(sql, new RegExp('alter table public\\.' + table + ' enable row level security', 'i'));
  }
  assert.match(sql, /revoke all on public\.businesses, public\.memberships/i);
  assert.match(sql, /grant select on public\.businesses/);
  assert.equal(/grant\s+(insert|update|delete)[\s\S]{0,80}to anon/i.test(sql), false);
  assert.match(sql, /create or replace function public\.is_member/i);
  assert.match(sql, /token_hash text unique/);
});

test('API source uses compare-and-set, the service role, and never Gemini or Frontier', () => {
  assert.match(server, /decisionFilter\(/);
  assert.match(server, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(server, /XAI_API_KEY/);
  assert.match(server, /XAI_MODEL/);
  assert.equal(/GEMINI|frontier-ai|frontier-audit|generativelanguage/i.test(server), false);
  const apiFiles = [];
  const walk = dir => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, name.name);
      if (name.isDirectory()) walk(path);
      else if (name.name.endsWith('.js')) apiFiles.push(readFileSync(path, 'utf8'));
    }
  };
  walk(join(root, 'api/offerline'));
  const api = apiFiles.join('\n');
  assert.equal(/GEMINI|frontier-ai|generativelanguage/i.test(api), false);
  assert.match(api, /handlePaste/);
  assert.match(api, /handleDecide/);
  assert.match(api, /handleAccept/);
});
