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
  assert.match(sql, /create or replace function private\.is_member/i);
  assert.match(sql, /revoke all on schema private from public, anon/i);
  assert.match(sql, /grant execute on function private\.is_member\(uuid\) to authenticated/i);
  assert.match(sql, /token_hash text unique/);
  assert.match(sql, /offerline_claim_enquiry/);
  assert.match(sql, /offerline_accept/);
  assert.match(sql, /for update/);
  assert.match(sql, /force row level security/i);
  assert.match(sql, /code <> 'unknown'/);
  assert.match(sql, /offerline_save_card/);
  assert.match(sql, /businesses_owner_id_idx/);
  assert.match(sql, /memberships_user_id_idx/);
  assert.match(sql, /extractions_business_id_idx/);
  assert.match(sql, /revoke all on function public\.offerline_save_card/i);
  assert.match(server, /\/offerline\/o#t=/);
  assert.equal(server.includes('/offerline/o?t='), false);
  assert.equal(server.includes('query?.token'), false);
  assert.match(server, /chooseDraft\(''/);
});

test('API source uses compare-and-set, the service role, and keeps Cloudflare Workers AI calls server-side', () => {
  assert.match(server, /decisionFilter\(/);
  assert.match(server, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(server, /CLOUDFLARE_API_TOKEN/);
  assert.match(server, /OFFERLINE_CLOUDFLARE_MODEL/);
  assert.ok(server.includes('/ai/v1/chat/completions'));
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
  assert.equal(/CLOUDFLARE|GEMINI|frontier-ai|generativelanguage/i.test(api), false);
  assert.match(api, /handlePaste/);
  assert.match(api, /handleDecide/);
  assert.match(api, /handleAccept/);
});

test('owner and public pages escape text before inserting HTML', () => {
  const amp = '&' + 'amp;';
  const lt = '&' + 'lt;';
  const gt = '&' + 'gt;';
  const quot = '&' + 'quot;';
  for (const name of ['offerline/app.js', 'offerline/public.js']) {
    const source = readFileSync(join(root, name), 'utf8');
    const start = source.indexOf('const esc =');
    const end = source.indexOf('\n', start);
    const fn = new Function(source.slice(start, end) + '\nreturn esc;')();
    assert.equal(fn('<img src=x onerror=alert(1)>&"'), lt + 'img src=x onerror=alert(1)' + gt + amp + quot);
  }
});
