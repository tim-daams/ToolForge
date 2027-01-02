const MAX_BODY = 7000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 3;
const requests = new Map();

function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(body);
}

function clean(value, max) {
  return String(value ?? '')
    .replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F]/g, '')
    .trim()
    .slice(0, max);
}

function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' &&
      (url.hostname === 'toolforge.agency' ||
       url.hostname === 'www.toolforge.agency' ||
       (url.hostname.endsWith('.vercel.app') && url.hostname.includes('-the-observer3')));
  } catch {
    return false;
  }
}

function rateLimited(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '');
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (requests.get(ip) || []).filter(time => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requests.set(ip, recent);
    return true;
  }
  recent.push(now);
  requests.set(ip, recent);
  return false;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'Method not allowed.' });
  }
  if (!allowedOrigin(req)) return json(res, 403, { error: 'Invalid origin.' });
  if (rateLimited(req)) return json(res, 429, { error: 'Too many requests.' });
  if (!process.env.RESEND_API_KEY) {
    return json(res, 503, { error: 'Email notifications are not configured.' });
  }

  try {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    if (raw.length > MAX_BODY) return json(res, 413, { error: 'Request is too large.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (clean(body._gotcha, 200)) return json(res, 200, { ok: true });

    const name = clean(body.name, 120);
    const email = clean(body.email, 254);
    const project = clean(body.project, 160);
    const message = clean(body.message, 5000);
    const language = body.language === 'nl' ? 'nl' : 'en';
    const page = clean(body.page, 240) || '/';

    if (name.length < 1 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !project) {
      return json(res, 400, { error: 'Invalid enquiry details.' });
    }

    const subject = `New ToolForge website enquiry: ${project}`;
    const text = [
      'A new enquiry was submitted through the ToolForge website.',
      '',
      `Name: ${name}`,
      `Email: ${email}`,
      `Project: ${project}`,
      `Language: ${language}`,
      `Page: ${page}`,
      '',
      'Message:',
      message || '(No additional message provided.)',
      '',
      'This enquiry has already been saved in the ToolForge Supabase leads table.'
    ].join('\\n');

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'ToolForge Website <notifications@toolforge.agency>',
        to: ['info@toolforge.agency'],
        reply_to: email,
        subject,
        text
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error('Resend notification error:', response.status, detail.slice(0, 1000));
      return json(res, 502, { error: 'Notification delivery failed.' });
    }

    const result = await response.json();
    return json(res, 200, { ok: true, id: result.id });
  } catch (error) {
    console.error('ToolForge enquiry notification error:', error);
    return json(res, 500, { error: 'Unable to send notification.' });
  }
}
