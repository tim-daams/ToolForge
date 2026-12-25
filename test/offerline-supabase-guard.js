export const PRODUCTION_SUPABASE_HOST = 'hhlgruvqbxzdtktlhhrt';

export function supabaseTargetStatus(url) {
  const value = String(url || '').trim();
  if (!value) return 'missing';
  if (value.includes(PRODUCTION_SUPABASE_HOST)) return 'production';
  try {
    const host = new URL(value).host;
    if (!host) return 'invalid';
  } catch {
    return 'invalid';
  }
  return 'separate';
}

const invoked = process.argv[1] && process.argv[1].endsWith('offerline-supabase-guard.js');
if (invoked) {
  const status = supabaseTargetStatus(process.env.OFFERLINE_TEST_SUPABASE_URL);
  if (status !== 'separate') {
    console.error('Refusing Supabase target: ' + status + '. Use a separate test project, never production.');
    process.exit(1);
  }
  console.log('Separate Supabase host accepted. This script does not connect and does not run SQL.');
}
