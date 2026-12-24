import dns from 'node:dns/promises';
import { isIP } from 'node:net';

const blocked = ip => {
  if (ip.includes(':')) return ip === '::1' || ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd');
  const p = ip.split('.').map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || p[0] >= 224 ||
    (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168);
};
async function safeUrl(value) {
  const u = new URL(value);
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw new Error('Only public HTTP or HTTPS websites are supported.');
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw new Error('Private network addresses are not allowed.');
  const literal = isIP(host);
  const addresses = literal ? [{ address: host }] : await dns.lookup(host, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(x => blocked(x.address))) throw new Error('This address does not resolve to a public website.');
  return u;
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    let current = await safeUrl(String(req.body?.url || '').trim());
    let response;
    for (let i = 0; i < 4; i++) {
      response = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { 'User-Agent': 'ToolForge-FrontierAudit/1.0', 'Accept': 'text/html,application/xhtml+xml' } });
      if (![301,302,303,307,308].includes(response.status)) break;
      const location = response.headers.get('location');
      if (!location || i === 3) throw new Error('The website redirects too many times.');
      current = await safeUrl(new URL(location, current).href);
    }
    if (!response.ok) throw new Error('The website returned HTTP ' + response.status + '.');
    const type = response.headers.get('content-type') || '';
    if (!type.includes('text/html')) throw new Error('The address did not return an HTML webpage.');
    const html = (await response.text()).slice(0, 1500000);
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
    const match = (re) => (html.match(re)?.[1] || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim();
    const title = match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const description = match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i) || match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(x => x[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
    const links = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(x => ({href:x[1],label:x[2].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}));
    const ctas = links.filter(x => /contact|book|quote|call|start|demo|offerte|afspraak|bel|contact/i.test(x.label + ' ' + x.href));
    const hasForm = /<form\b/i.test(html), hasViewport = /name=["']viewport["']/i.test(html);
    const hasContact = /mailto:|tel:|contact|contactgegevens/i.test(html);
    const checks = [
      {name:'Page title', ok:title.length >= 15 && title.length <= 65, detail:title ? 'Found: ' + title.slice(0,90) : 'No page title detected.'},
      {name:'Search description',ok:description.length >= 70 && description.length <= 170,detail:description ? 'Meta description found ('+description.length+' characters).' : 'No meta description detected.'},
      {name:'Clear page hierarchy',ok:h1.length === 1,detail:h1.length ? h1.length+' H1 heading(s): '+h1.slice(0,2).join(' / ') : 'No H1 heading detected.'},
      {name:'Mobile viewport',ok:hasViewport,detail:hasViewport?'Viewport meta tag found.':'No viewport meta tag detected.'},
      {name:'Next-step visibility',ok:ctas.length > 0,detail:ctas.length ? ctas.length+' likely contact or conversion link(s) detected.':'No obvious contact, booking or quote link detected.'},
      {name:'Contact path',ok:hasContact,detail:hasContact?'Contact route or contact details detected.':'No obvious email, phone or contact route detected.'},
      {name:'Lead capture',ok:hasForm,detail:hasForm?'At least one HTML form detected.':'No HTML form detected on this page.'}
    ];
    const score = Math.round(checks.filter(x=>x.ok).length / checks.length * 100);
    return res.status(200).json({url:current.origin + current.pathname,title,description,headings:h1.slice(0,5),wordCount:text.split(' ').filter(Boolean).length,score,checks,ctas:ctas.slice(0,5).map(x=>x.label || x.href),disclaimer:'Automated first-page technical and content-signal scan. It does not assess visual design, accessibility, conversion performance or the full website.'});
  } catch (e) {
    return res.status(400).json({error:e.name === 'TimeoutError' ? 'The website took too long to respond. Try again.' : e.message || 'The audit could not be completed.'});
  }
}