import { flagsClient } from '@vercel/flags-core';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Vary', 'Authorization, Cookie');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const visitorId = typeof req.body?.visitorId === 'string' ? req.body.visitorId : '';
  if (visitorId.length < 8 || visitorId.length > 128) {
    return res.status(400).json({ error: 'A valid anonymous visitor ID is required' });
  }

  try {
    // Evaluate inside the request handler so Vercel's request-scoped OIDC is available.
    const result = await flagsClient.evaluate('homepage-hero-copy', 'control', {
      user: { id: visitorId }
    });
    const variant = result.value === 'challenger' ? 'challenger' : 'control';
    return res.status(200).json({ variant });
  } catch (error) {
    console.error('ToolForge homepage experiment evaluation failed:', error);
    return res.status(200).json({ variant: 'control', fallback: true });
  }
}
