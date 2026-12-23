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

function showNotice(el, message, isError=false){el.textContent=message;el.classList.toggle('error',isError)}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function formatDate(value){return new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}
function setView(isLoggedIn){loginPanel.hidden=isLoggedIn;dashboard.hidden=!isLoggedIn;}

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
  setView(true);await loadLeads();
  clearInterval(refreshTimer);refreshTimer=setInterval(loadLeads,20000);
}
document.getElementById('logoutButton').addEventListener('click',async()=>{clearInterval(refreshTimer);await client.auth.signOut();setView(false);});
document.getElementById('refreshButton').addEventListener('click',loadLeads);
client.auth.onAuthStateChange((_event,session)=>{if(!session){clearInterval(refreshTimer);setView(false);}});
verifyAdmin();