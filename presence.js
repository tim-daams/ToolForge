// ToolForge live visitor presence.
// Counts active browser tabs connected to this public Realtime channel; no identity or page data is shared.
(() => {
  if (!window.supabase?.createClient) return;
  const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
  const client = window.toolforgeSupabaseClient || (window.toolforgeSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY));
  const visitorKey = window.crypto?.randomUUID?.() || `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const channel = client.channel('toolforge-live-visitors', {
    config: { presence: { key: visitorKey } }
  });
  channel.subscribe(async status => {
    if (status === 'SUBSCRIBED') {
      await channel.track({ online: true });
    }
  });
  const leave = () => { channel.untrack(); };
  window.addEventListener('pagehide', leave, { once: true });
})();
