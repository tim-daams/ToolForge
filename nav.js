// Shared ToolForge navigation behaviour and signed-in dashboard shortcut.
(() => {
  const closeDropdowns = () => {
    document.querySelectorAll('.nav-dropdown[open]').forEach((dropdown) => {
      dropdown.removeAttribute('open');
    });
  };

  document.addEventListener('scroll', closeDropdowns, { capture: true, passive: true });
  window.addEventListener('scroll', closeDropdowns, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDropdowns();
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('.nav-dropdown')) {
      closeDropdowns();
    }
  });

  // Reuse the same Supabase client as live presence where it is already loaded.
  const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
  if (!window.supabase?.createClient) return;
  const client = window.toolforgeSupabaseClient || (window.toolforgeSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY));

  const isDutch = location.pathname === '/nl' || location.pathname.startsWith('/nl/');
  const dashboardUrl = isDutch ? '/account?lang=nl' : '/account';

  document.querySelectorAll('.nav-links').forEach((nav) => {
    if (nav.querySelector('.nav-dashboard')) return;
    const link = document.createElement('a');
    link.className = 'nav-dashboard nav-pricing';
    link.href = dashboardUrl;
    link.textContent = 'Dashboard';
    link.hidden = true;
    link.style.display = 'none';
    link.setAttribute('data-dashboard-link', '');
    const anchor = nav.querySelector('.nav-pricing, .nav-cta, .language-switch');
    nav.insertBefore(link, anchor || null);
  });

  const setSignedIn = (signedIn) => {
    document.querySelectorAll('[data-dashboard-link]').forEach((link) => {
      link.hidden = !signedIn;
      link.style.display = signedIn ? '' : 'none';
    });
  };

  client.auth.getSession().then(({ data, error }) => {
    if (!error) setSignedIn(Boolean(data.session?.user));
  }).catch(() => setSignedIn(false));

  client.auth.onAuthStateChange((_event, session) => {
    setSignedIn(Boolean(session?.user));
  });
})();
