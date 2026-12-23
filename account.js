const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabaseClient.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
const supabaseClient = window.supabase?.createClient ? window.supabaseClient.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
const nl = new URLSearchParams(location.search).get('lang') === 'nl';
const copy = nl ? {
  title:'Jouw ToolForge-account',intro:'Log in om je projectaanvragen te volgen of maak een account aan.',
  email:'E-mailadres',password:'Wachtwoord',signIn:'Inloggen',signUp:'Account aanmaken',back:'Terug naar website',
  note:'Je account toont aanvragen die je indient terwijl je bent ingelogd. Bestaande aanvragen worden niet automatisch aan een account gekoppeld.',
  welcome:'Jouw aanvragen',open:'OPEN AANVRAGEN',openSub:'Nieuw of in behandeling',total:'TOTAAL',totalSub:'Al je aanvragen',
  refresh:'Vernieuwen',signOut:'Uitloggen',privacy:'Alleen jij kunt je aanvragen bekijken. ToolForge kan de voortgang bijwerken.',
  loading:'Je aanvragen laden…',empty:'Je hebt nog geen aanvragen. <a href="/nl/#contact">Dien je eerste aanvraag in</a> terwijl je bent ingelogd, dan verschijnt deze hier.',
  new:'Ontvangen',in_progress:'In behandeling',closed:'Afgerond',loadError:'Je aanvragen konden niet worden geladen. Controleer of de database-update is uitgevoerd.',
  signedOut:'Je bent uitgelogd.',signedIn:'Ingelogd. Je aanvragen worden geladen…',
  checkEmail:'Je account is aangemaakt. Controleer je e-mail om je adres te bevestigen en log daarna in.',
  signupError:'Account aanmaken is niet gelukt. Controleer je e-mailadres en probeer het opnieuw.',
  loginError:'Inloggen mislukt. Controleer je e-mailadres en wachtwoord.',
  dateLocale:'nl-NL'
} : {
  title:'Your ToolForge account',intro:'Sign in to follow your project enquiries, or create an account to get started.',
  email:'Email address',password:'Password',signIn:'Sign in',signUp:'Create account',back:'Back to website',
  note:'Your account only shows enquiries submitted while you are signed in. Existing enquiries are not automatically linked to an account.',
  welcome:'Your enquiries',open:'OPEN ENQUIRIES',openSub:'New or in progress',total:'TOTAL',totalSub:'All your enquiries',
  refresh:'Refresh',signOut:'Sign out',privacy:'Only you can view your enquiries. ToolForge can update their progress.',
  loading:'Loading your enquiries…',empty:'You have no enquiries yet. <a href="/#contact">Send your first enquiry</a> while signed in and it will appear here.',
  new:'Received',in_progress:'In progress',closed:'Completed',loadError:'Your enquiries could not be loaded. Check that the database update has been applied.',
  signedOut:'You are signed out.',signedIn:'Signed in. Loading your enquiries…',
  checkEmail:'Your account has been created. Check your email to confirm your address, then sign in.',
  signupError:'Account creation failed. Check your email address and try again.',
  loginError:'Sign-in failed. Check your email address and password.',
  dateLocale:'en-GB'
};
document.documentElement.lang = nl ? 'nl' : 'en';
document.title = nl ? 'Klantaccount — ToolForge' : 'Customer account — ToolForge';
document.getElementById('authTitle').textContent=copy.title;
document.getElementById('authIntro').textContent=copy.intro;
document.querySelector('label[for="accountEmail"]').textContent=copy.email;
document.querySelector('label[for="accountPassword"]').textContent=copy.password;
document.getElementById('signInButton').textContent=copy.signIn;
document.getElementById('signUpButton').textContent=copy.signUp;
document.querySelector('.back-link').textContent=copy.back;
document.querySelector('.account-panel .dashboard-footnote').textContent=copy.note;
document.getElementById('welcomeTitle').textContent=copy.welcome;
document.getElementById('openLabel').textContent=copy.open;
document.getElementById('openSub').textContent=copy.openSub;
document.getElementById('totalLabel').textContent=copy.total;
document.getElementById('totalSub').textContent=copy.totalSub;
document.getElementById('requestsHeading').textContent=copy.welcome;
document.getElementById('reloadButton').textContent=copy.refresh;
document.getElementById('signOutButton').textContent=copy.signOut;
document.getElementById('privacyNote').textContent=copy.privacy;
document.getElementById('requestsNotice').textContent=copy.loading;
const authPanel=document.getElementById('authPanel'), dashboard=document.getElementById('accountDashboard');
const authForm=document.getElementById('authForm'), authNotice=document.getElementById('authNotice');
const requestsNotice=document.getElementById('requestsNotice'), requestList=document.getElementById('requestList');
let currentUser=null, busy=false;
function notice(el,message,error=false){el.textContent=message;el.classList.toggle('error',error);}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function date(value){return new Intl.DateTimeFormat(copy.dateLocale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}
function showDashboard(user){currentUser=user;authPanel.hidden=!!user;dashboard.hidden=!user;if(user)document.getElementById('accountEmailLabel').textContent=user.email||'';}
async function loadRequests(){
  if(!currentUser)return;
  notice(requestsNotice,copy.loading);
  const {data,error}=await supabaseClient.from('leads').select('id,created_at,project,message,status').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(100);
  if(error){notice(requestsNotice,copy.loadError+' '+error.message,true);requestList.innerHTML='';return;}
  const rows=data||[];
  document.getElementById('requestCount').textContent=rows.length;
  document.getElementById('openCount').textContent=rows.filter(r=>r.status!=='closed').length;
  notice(requestsNotice,rows.length?(nl?'Aanvragen geladen.':'Enquiries loaded.'):(nl?'Nog geen aanvragen gevonden.':'No enquiries found.'));
  if(!rows.length){requestList.innerHTML='<div class="account-empty">'+copy.empty+'</div>';return;}
  requestList.innerHTML=rows.map(row=>{
    const status=copy[row.status]||row.status;
    return '<article class="request-card"><div class="lead-top"><div><h3>'+escapeHtml(row.project|| (nl?'Algemene aanvraag':'General enquiry'))+'</h3><div class="request-date">'+escapeHtml(date(row.created_at))+'</div></div></div><div class="request-message">'+escapeHtml(row.message|| (nl?'Geen aanvullende informatie.':'No additional details.'))+'</div><span class="status-pill '+escapeHtml(row.status)+'">'+escapeHtml(status)+'</span></article>';
  }).join('');
}
authForm.addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  if(!supabaseClient){notice(authNotice,nl?'De accountservice kon niet laden. Vernieuw de pagina of probeer het later opnieuw.':'The account service could not load. Refresh the page or try again later.',true);return;}
  busy=true;
  const button=document.getElementById('signInButton');button.disabled=true;
  notice(authNotice,nl?'Bezig met inloggen…':'Signing in…');
  const email=document.getElementById('accountEmail').value.trim();
  const password=document.getElementById('accountPassword').value;
  const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
  busy=false;button.disabled=false;
  if(error){notice(authNotice,copy.loginError,true);return;}
  showDashboard(data.user);await loadRequests();
});
document.getElementById('signUpButton').addEventListener('click',async()=>{
  if(busy)return;
  if(!supabaseClient){notice(authNotice,nl?'De accountservice kon niet laden. Vernieuw de pagina of probeer het later opnieuw.':'The account service could not load. Refresh the page or try again later.',true);return;}
  busy=true;
  const button=document.getElementById('signUpButton');button.disabled=true;
  notice(authNotice,nl?'Account aanmaken…':'Creating your account…');
  const email=document.getElementById('accountEmail').value.trim();
  const password=document.getElementById('accountPassword').value;
  if(!email||password.length<8){busy=false;button.disabled=false;notice(authNotice,nl?'Vul een geldig e-mailadres en een wachtwoord van minimaal 8 tekens in.':'Enter a valid email address and a password of at least 8 characters.',true);return;}
  const {data,error}=await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+(nl?'/account?lang=nl':'/account')}});
  busy=false;button.disabled=false;
  if(error){notice(authNotice,copy.signupError+' '+error.message,true);return;}
  if(data.session&&data.user){showDashboard(data.user);notice(authNotice,nl?'Account aangemaakt.':'Account created.');await loadRequests();}
  else notice(authNotice,copy.checkEmail);
});
document.getElementById('signOutButton').addEventListener('click',async()=>{await supabaseClient.auth.signOut();currentUser=null;showDashboard(null);notice(authNotice,copy.signedOut);});
document.getElementById('reloadButton').addEventListener('click',loadRequests);
if(supabaseClient){
  supabaseClient.auth.onAuthStateChange((_event,session)=>{
    if(session?.user){showDashboard(session.user);loadRequests();}
    else if(currentUser){currentUser=null;showDashboard(null);}
  });
  (async()=>{try{const {data}=await supabaseClient.auth.getSession();if(data.session?.user){showDashboard(data.session.user);await loadRequests();}}catch(error){notice(authNotice,(nl?'Accountservicefout: ':'Account service error: ')+error.message,true);}})();
}else{
  notice(authNotice,nl?'De accountservice kon niet laden. Controleer je internetverbinding en vernieuw de pagina.':'The account service could not load. Check your internet connection and refresh the page.',true);
}
