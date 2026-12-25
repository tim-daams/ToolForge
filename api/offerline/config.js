export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = String(process.env.SUPABASE_URL || '').trim();
  const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  let parsed;
  try { parsed = new URL(url); } catch { parsed = null; }
  if (!parsed || parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.supabase.co') || !publishableKey) {
    return res.status(503).json({ error: 'Offerline authentication is not configured for this environment.' });
  }
  return res.status(200).json({ url, publishableKey });
}
