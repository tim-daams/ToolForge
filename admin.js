const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
// Internal-only Supabase identity. This is not a real mailbox and sends no email.
const ADMIN_LOGIN = 'owner@toolforge.invalid';
const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const loginPanel = document.getElementById('loginPanel');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('loginForm');
const loginNotice = document.getElementById('loginNotice');
const dashboardNotice = document.getElementById('dashboardNotice');
const leadList = document.getElementById('leadList');
let refreshTimer;
let analyticsTimer;
let registeredAccounts=[];
let liveVisitorsChannel;

function setLiveVisitorCount(value, status='Live') {
  const count=document.getElementById('liveVisitors');
  const updated=document.getElementById('liveVisitorsUpdated');
  if(count)count.textContent=Number.isFinite(value)?value.toLocaleString():'—';
  if(updated)updated.textContent=status;
}
function startLiveVisitorCounter(){
  if(liveVisitorsChannel)return;
  setLiveVisitorCount(0,'Connecting…');
  liveVisitorsChannel=client.channel('toolforge-live-visitors');
  liveVisitorsChannel
    .on('presence',{event:'sync'},()=>{
      const state=liveVisitorsChannel.presenceState();
      const sessions=Object.values(state).reduce((total,entries)=>total+entries.length,0);
      setLiveVisitorCount(sessions,'Live · updated just now');
    })
    .subscribe(status=>{
      if(status==='SUBSCRIBED'){
        const state=liveVisitorsChannel.presenceState();
        const sessions=Object.values(state).reduce((total,entries)=>total+entries.length,0);
        setLiveVisitorCount(sessions,'Live · connected');
      }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){
        setLiveVisitorCount(NaN,'Live count unavailable');
      }
    });
}
async function stopLiveVisitorCounter(){
  if(!liveVisitorsChannel)return;
  const channel=liveVisitorsChannel;liveVisitorsChannel=null;
  await client.removeChannel(channel);
  setLiveVisitorCount(NaN,'Not connected');
}
function showNotice(el, message, isError=false){el.textContent=message;el.classList.toggle('error',isError)}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function formatDate(value){return new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}
function setView(isLoggedIn){loginPanel.hidden=isLoggedIn;dashboard.hidden=!isLoggedIn;}

function countBy(rows,key,label='Direct / none'){
  const counts={};
  rows.forEach(row=>{const value=(row[key]||'').trim()||label;counts[value]=(counts[value]||0)+1;});
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6);
}
function renderRanks(targetId,items){
  const target=document.getElementById(targetId);
  target.innerHTML=items.length?items.map(([name,count])=>`<div class="rank-row"><span title="${escapeHtml(name)}">${escapeHtml(name)}</span><strong>${count}</strong></div>`).join(''):'<span class="muted">No data yet.</span>';
}
function normalizePagePath(value=''){
  let path=String(value||'/').split('?')[0].split('#')[0].trim()||'/';
  path=path.replace(/\/index\.html$/i,'/').replace(/\.html$/i,'');
  if(path.length>1)path=path.replace(/\/+$/,'');
  return path||'/';
}
function pageName(path){
  const names={
    '/':'Homepage · English',
    '/nl':'Homepage · Nederlands',
    '/demos':'Live demos · English',
    '/nl/demos':"Live demo’s · Nederlands",
    '/account':'Customer portal',
    '/admin':'Admin dashboard'
  };
  return names[path]||'Other page';
}
function renderPageRanks(rows){
  const counts={};
  rows.forEach(row=>{const path=normalizePagePath(row.page_path);counts[path]=(counts[path]||0)+1;});
  const items=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const target=document.getElementById('topPages');
  target.innerHTML=items.length?items.map(([path,count])=>`<div class="page-rank-row"><div class="page-rank-copy"><strong>${escapeHtml(pageName(path))}</strong><small>${escapeHtml(path)}</small></div><b>${count}</b></div>`).join(''):'<span class="muted">No page views yet.</span>';
}

function accountDisplayName(user){
  const meta=user.raw_user_meta_data||{};
  return meta.full_name||meta.name||meta.display_name||user.email?.split('@')[0]||'Unnamed account';
}
function renderRegisteredAccounts(){
  const q=(document.getElementById('accountSearch').value||'').trim().toLowerCase();
  const rows=registeredAccounts.filter(user=>(user.email||'').toLowerCase().includes(q)||accountDisplayName(user).toLowerCase().includes(q));
  const body=document.getElementById('accountsTableBody');
  if(!rows.length){
    body.innerHTML='<tr><td colspan="4" class="empty-state">'+(registeredAccounts.length?'No accounts match your search.':'No registered accounts yet.')+'</td></tr>';
    return;
  }
  body.innerHTML=rows.map(user=>{
    const confirmed=!!user.email_confirmed_at;
    const status=confirmed?'Confirmed':'Pending';
    const last=user.last_sign_in_at?formatDate(user.last_sign_in_at):'Never signed in';
    return '<tr><td><strong>'+escapeHtml(accountDisplayName(user))+'</strong><small>'+escapeHtml(user.email||'No email')+'</small></td><td>'+escapeHtml(formatDate(user.created_at))+'</td><td><span class="account-status '+(confirmed?'confirmed':'pending')+'">'+status+'</span></td><td>'+escapeHtml(last)+'</td></tr>';
  }).join('');
}
async function loadRegisteredAccounts(){
  const notice=document.getElementById('accountsNotice');
  showNotice(notice,'Loading registered accounts…');
  const {data,error}=await client.rpc('admin_list_registered_accounts');
  if(error){
    const msg=error.message||'';
    showNotice(notice,msg.toLowerCase().includes('admin_list_registered_accounts')||msg.toLowerCase().includes('schema cache')
      ?'Database setup required: run supabase/registered-accounts.sql in your Supabase SQL Editor, then refresh.'
      :msg,true);
    return;
  }
  registeredAccounts=data||[];
  const confirmed=registeredAccounts.filter(user=>!!user.email_confirmed_at).length;
  document.getElementById('accountTotal').textContent=registeredAccounts.length.toLocaleString();
  document.getElementById('accountConfirmed').textContent=confirmed.toLocaleString();
  document.getElementById('accountPending').textContent=(registeredAccounts.length-confirmed).toLocaleString();
  document.getElementById('accountUpdated').textContent='Updated '+new Date().toLocaleTimeString();
  renderRegisteredAccounts();
  showNotice(notice,registeredAccounts.length?'Registered accounts loaded.':'No registrations yet.');
}

async function loadAnalytics(){
  const notice=document.getElementById('analyticsNotice');
  const days=Number(document.getElementById('analyticsRange').value)||30;
  const since=new Date(Date.now()-days*86400000).toISOString();
  showNotice(notice,'Loading website analytics…');
  const [eventResult,leadResult]=await Promise.all([
    client.from('website_events').select('event_name,created_at,page_path,source,device_type').gte('created_at',since).order('created_at',{ascending:false}).limit(10000),
    client.from('leads').select('id,created_at').gte('created_at',since).limit(10000)
  ]);
  if(eventResult.error){
    const missing=eventResult.error.message||'';
    showNotice(notice,missing.toLowerCase().includes('website_events')||missing.toLowerCase().includes('schema cache')
      ?'Database setup required: run supabase/analytics.sql in your Supabase SQL Editor, then refresh.'
      :missing,true);
    return;
  }
  if(leadResult.error){showNotice(notice,'Could not load enquiry totals: '+leadResult.error.message,true);return;}
  const rows=eventResult.data||[];
  const pageViews=rows.filter(row=>row.event_name==='page_view');
  document.getElementById('pageViews').textContent=pageViews.length.toLocaleString();
  document.getElementById('contactClicks').textContent=rows.filter(row=>row.event_name==='contact_click').length.toLocaleString();
  document.getElementById('bannerClicks').textContent=rows.filter(row=>row.event_name==='banner_click').length.toLocaleString();
  const homepageViews=pageViews.filter(row=>['/','/nl'].includes(normalizePagePath(row.page_path))).length;
  const bannerClicks=rows.filter(row=>row.event_name==='banner_click').length;
  document.getElementById('bannerCtr').textContent=homepageViews?((bannerClicks/homepageViews)*100).toFixed(1)+'%':'—';
  document.getElementById('formSubmits').textContent=rows.filter(row=>row.event_name==='enquiry_submit').length.toLocaleString();
  document.getElementById('analyticsLeads').textContent=(leadResult.data||[]).length.toLocaleString();
  renderPageRanks(pageViews);
  renderRanks('topSources',countBy(pageViews,'source','Direct / none'));
  renderRanks('deviceBreakdown',countBy(pageViews,'device_type','Unknown'));
  const dayLabels=[];
  for(let i=days-1;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);dayLabels.push(d.toISOString().slice(0,10));}
  const daily=Object.fromEntries(dayLabels.map(day=>[day,0]));
  pageViews.forEach(row=>{const day=String(row.created_at).slice(0,10);if(day in daily)daily[day]++;});
  const max=Math.max(1,...Object.values(daily));
  const chart=document.getElementById('trafficChart');
  chart.innerHTML=`<div class="chart-bars">${dayLabels.map((day,index)=>{const value=daily[day];const show=days<=7||index%Math.ceil(days/7)===0||index===dayLabels.length-1;return `<div class="chart-column" title="${day}: ${value} page views"><div class="chart-bar" style="height:${Math.max(value?4:1,value/max*100)}%"></div><span>${show?new Date(day+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:days>30?'short':undefined}):''}</span></div>`;}).join('')}</div><div class="chart-legend">Daily page views · ${days} days</div>`;
  showNotice(notice,rows.length?`Updated just now · ${rows.length.toLocaleString()} tracked events`:'No tracked events yet. Once the SQL setup is applied, new visits will appear here.');
}
async function loadLeads(){
  showNotice(dashboardNotice,'Checking for enquiries…');
  const {data,error}=await client.from('leads').select('id,created_at,name,email,project,message,status').order('created_at',{ascending:false}).limit(100);
  if(error){showNotice(dashboardNotice,error.message,true);return;}
  const rows=data||[];
  document.getElementById('totalCount').textContent=rows.length;
  document.getElementById('newCount').textContent=rows.filter(row=>row.status==='new').length;
  showNotice(dashboardNotice,rows.length?'Enquiries loaded.':'No enquiries yet.');
  if(!rows.length){leadList.innerHTML='<div class="empty-state">No enquiries yet. New submissions will appear here.</div>';return;}
  leadList.innerHTML=rows.map(row=>`<article class="lead-card" data-id="${row.id}">
    <div class="lead-top"><div><h3>${escapeHtml(row.name)}</h3><div class="lead-meta">${escapeHtml(row.email)}<br>${escapeHtml(formatDate(row.created_at))}</div></div><span class="status-pill ${row.status==='new'?'new':''}">${escapeHtml(row.status)}</span></div>
    <span class="lead-project">${escapeHtml(row.project||'General enquiry')}</span>
    <div class="lead-message">${escapeHtml(row.message||'No additional details provided.')}</div>
    <div class="lead-actions"><label for="status-${row.id}">Status</label><select id="status-${row.id}" data-status-id="${row.id}"><option value="new" ${row.status==='new'?'selected':''}>New</option><option value="in_progress" ${row.status==='in_progress'?'selected':''}>In progress</option><option value="closed" ${row.status==='closed'?'selected':''}>Closed</option></select><span class="lead-meta">Contact: ${escapeHtml(row.email)}</span></div>
  </article>`).join('');
}
leadList.addEventListener('change',async event=>{
  const select=event.target.closest('[data-status-id]');
  if(!select)return;
  select.disabled=true;
  const {error}=await client.from('leads').update({status:select.value}).eq('id',select.dataset.statusId);
  select.disabled=false;
  if(error)showNotice(dashboardNotice,error.message,true);else await loadLeads();
});
loginForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=loginForm.querySelector('button');
  button.disabled=true;showNotice(loginNotice,'Signing in…');
  const {error}=await client.auth.signInWithPassword({email:ADMIN_LOGIN,password:document.getElementById('loginPassword').value});
  button.disabled=false;
  if(error){showNotice(loginNotice,'Login failed. Check the dashboard password.',true);return;}
  await verifyAdmin();
});
async function verifyAdmin(){
  const {data:{user}}=await client.auth.getUser();
  if(!user){setView(false);return;}
  const {data,error}=await client.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
  if(error||!data){
    await client.auth.signOut();
    setView(false);
    showNotice(loginNotice,'This account is not authorised for the ToolForge admin dashboard.',true);
    return;
  }
  setView(true);startLiveVisitorCounter();await Promise.all([loadLeads(),loadAnalytics(),loadRegisteredAccounts()]);
  clearInterval(refreshTimer);refreshTimer=setInterval(loadLeads,20000);
  clearInterval(analyticsTimer);analyticsTimer=setInterval(()=>{loadAnalytics();loadRegisteredAccounts();},60000);
}
document.getElementById('logoutButton').addEventListener('click',async()=>{clearInterval(refreshTimer);clearInterval(analyticsTimer);await stopLiveVisitorCounter();await client.auth.signOut();setView(false);});
document.getElementById('refreshButton').addEventListener('click',loadLeads);
document.getElementById('analyticsRefresh').addEventListener('click',loadAnalytics);
document.getElementById('accountsRefresh').addEventListener('click',loadRegisteredAccounts);
document.getElementById('accountSearch').addEventListener('input',renderRegisteredAccounts);
document.getElementById('analyticsRange').addEventListener('change',loadAnalytics);
client.auth.onAuthStateChange((_event,session)=>{if(!session){clearInterval(refreshTimer);clearInterval(analyticsTimer);stopLiveVisitorCounter();setView(false);}});
verifyAdmin();