export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL || 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
  if (!url || !publishableKey) {
    return res.status(503).json({ error: 'Offerline authentication is not configured.' });
  }
  return res.status(200).json({ url, publishableKey });
}
