(()=>{'use strict';
const $=id=>document.getElementById(id);
const nl=document.documentElement.lang==='nl';
const copy=nl?{
 scanning:'Website en klantreis worden onderzocht…',audit:'Mystery Shopper rapport',pages:'pagina’s onderzocht',verdict:'EERSTE OORDEEL',first:'EERSTE INDRUK',offer:'AANBOD & DUIDELIJKHEID',journey:'KLANTREIS',trust:'VERTROUWEN',conversion:'CONVERSIE',strengths:'WAT GOED WERKT',frictions:'WAAR KLANTEN KUNNEN AFHAKEN',actions:'VERBETERINGEN OP PRIORITEIT',questions:'VRAGEN DIE EEN KLANT NOG HEEFT',coverage:'ONDERZOEK & BEPERKINGEN',error:'Mystery Shopper kon niet afronden',again:'Opnieuw onderzoeken ↗',strong:'STERK',mixed:'GEMENGD',weak:'ZWAK',high:'HOOG',medium:'GEMIDDELD',low:'LAAG',
 greet:'Welkom bij de demo-receptie. Waarmee kan ik je helpen?',fallback:'Ik help je graag. Kun je iets meer vertellen over wat je nodig hebt?',handoff:'Ik zet dit klaar voor een medewerker. Mag ik je naam en telefoonnummer of e-mailadres noteren?',price:'Natuurlijk. Om een passende offerte voor te bereiden: om welke dienst gaat het en wat is ongeveer de omvang van de opdracht?',booking:'Ik help je met een afspraak. Welke dienst wil je bespreken en welke dag of periode past je het beste?',hours:'Ik kan openingstijden voor je opzoeken zodra de bedrijfsagenda is gekoppeld. In deze demo noteer ik je vraag voor het team.',contact:'Ik noteer graag je gegevens zodat het team contact kan opnemen. Wat is je naam en wat is de beste manier om je te bereiken?',thanks:'Dank je. Ik heb de informatie in dit demo-gesprek samengevat. Een echte koppeling kan dit naar het CRM of de inbox sturen.',
 plan:'Voorgesteld uitvoeringsplan',step:'STAP',task:'Opdracht',approval:'MENSELIJK CONTROLEPUNT',noApproval:'AUTONOMIE-CONCEPT',missing:'Nog benodigde informatie',reset:'Nieuw gesprek'
}:{
 scanning:'Scanning website and customer journey…',audit:'Mystery Shopper report',pages:'pages inspected',verdict:'THE VERDICT',first:'FIRST IMPRESSION',offer:'OFFER CLARITY',journey:'CUSTOMER JOURNEY',trust:'TRUST & CREDIBILITY',conversion:'CONVERSION',strengths:'WHAT WORKS WELL',frictions:'WHERE CUSTOMERS MAY DROP OFF',actions:'PRIORITISED IMPROVEMENTS',questions:'QUESTIONS A CUSTOMER STILL HAS',coverage:'SCOPE & LIMITATIONS',error:'Mystery Shopper could not complete',again:'Run another scan ↗',strong:'STRONG',mixed:'MIXED',weak:'WEAK',high:'HIGH',medium:'MEDIUM',low:'LOW',
 greet:'Welcome to the demo front desk. How can I help you today?',fallback:'Happy to help. Could you tell me a little more about what you need?',handoff:'I can prepare this for a team member. May I take your name and phone number or email address?',price:'Absolutely. To prepare a useful quote request: which service are you interested in, and roughly how large is the job?',booking:'I can help with an appointment. Which service would you like to discuss, and what day or time window works for you?',hours:'I can look up opening hours once the business calendar is connected. In this demo I’ll flag your question for the team.',contact:'I can take your details so the team can follow up. What is your name and the best way to reach you?',thanks:'Thank you. I have summarised the details in this demo conversation. A live integration could send this to the CRM or inbox.',
 plan:'Proposed execution plan',step:'STEP',task:'Objective',approval:'HUMAN APPROVAL CHECKPOINT',noApproval:'AUTONOMY CONCEPT',missing:'Information still needed',reset:'New conversation'
};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shopperButton=$('run-shopper'),field=$('shopper-url'),result=$('shopper-result');
field?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();if(!shopperButton.disabled)shopperButton.click();}});

const SUPABASE_URL='https://hhlgruvqbxzdtktlhhrt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
const supabaseClient=window.supabase?.createClient?window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY):null;
let shopperSession=null;
function shopperAccountUrl(){
 const next=location.pathname+location.search+location.hash;
 return '/account?'+(nl?'lang=nl&':'')+'next='+encodeURIComponent(next);
}
function renderShopperAccess(){
 const locked=!shopperSession;
 if(field)field.disabled=locked;
 if(shopperButton)shopperButton.disabled=locked;
 if(locked){
  result.dataset.accessGate='true';
  result.innerHTML='<div class="shopper-access-gate"><span class="gate-lock">⌑</span><strong>'+(nl?'Gratis account vereist':'Free account required')+'</strong><p>'+(nl?'Log in of maak gratis een ToolForge-account aan om de volledige Mystery Shopper te gebruiken. Je keert daarna automatisch terug naar deze scan.':'Sign in or create a free ToolForge account to use the full Mystery Shopper. You’ll return here automatically.')+'</p><a class="shopper-login-link" href="'+shopperAccountUrl()+'">'+(nl?'Inloggen / gratis registreren ↗':'Sign in / create free account ↗')+'</a><small>'+(nl?'Je account blijft ingelogd terwijl je de website gebruikt.':'Your account stays signed in while you use the website.')+'</small></div>';
 }else if(result.dataset.accessGate==='true'){
  delete result.dataset.accessGate;
  result.innerHTML='<div class="result-placeholder"><span>◎</span><strong>'+(nl?'Klaar voor een website':'Ready for a website')+'</strong><small>'+(nl?'Voer een websiteadres in om de analyse te starten.':'Enter a website address to start the analysis.')+'</small></div>';
 }
}
if(supabaseClient){
 supabaseClient.auth.onAuthStateChange((_event,session)=>{shopperSession=session;renderShopperAccess();});
 supabaseClient.auth.getSession().then(({data,error})=>{if(!error){shopperSession=data.session;renderShopperAccess();}});
}else{
 renderShopperAccess();
}

const safeArray=v=>Array.isArray(v)?v:[];
const ratingClass=v=>String(v||'').toLowerCase()==='strong'?'good':String(v||'').toLowerCase()==='weak'?'warn':'mixed';
function reportSection(title,items,render){return items.length?'<section class="shopper-section"><h4>'+title+'</h4>'+items.map(render).join('')+'</section>':''}
shopperButton?.addEventListener('click',async()=>{
 const {data:authData,error:authError}=await supabaseClient?.auth.getSession()||{};
 shopperSession=authData?.session||null;
 if(!shopperSession){renderShopperAccess();return;}
 const raw=field.value.trim();if(!raw){field.focus();return}
 let url;try{url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);if(!url.hostname.includes('.'))throw Error()}catch{field.setCustomValidity(nl?'Vul een geldig publiek webadres in.':'Enter a valid public website address.');field.reportValidity();return}
 field.setCustomValidity('');shopperButton.disabled=true;shopperButton.textContent=copy.scanning;
 result.innerHTML='<div class="result-placeholder"><span>◌</span><strong>'+copy.scanning+'</strong><small>'+escapeHTML(url.hostname)+'</small></div>';
 try{
  const response=await fetch('/api/frontier-audit',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+shopperSession.access_token},body:JSON.stringify({url:url.href,language:nl?'nl':'en'})});
  const data=await response.json();if(!response.ok)throw Error(data.error||copy.error);
  const x=data.analysis||{};
  const dimension=(label,obj)=>'<article class="shopper-dimension"><div><b>'+label+'</b><em class="audit-state '+ratingClass(obj?.rating)+'">'+escapeHTML(String(obj?.rating||'—').toUpperCase())+'</em></div><p>'+escapeHTML(obj?.detail||'No finding returned.')+'</p></article>';
  const strengths=reportSection(copy.strengths,safeArray(x.strengths),(v)=>'<article class="shopper-finding"><b>'+escapeHTML(v.title)+'</b><p>'+escapeHTML(v.evidence)+'</p><small>'+escapeHTML(v.whyItHelps)+'</small></article>');
  const frictions=reportSection(copy.frictions,safeArray(x.frictions),(v)=>'<article class="shopper-finding"><div><b>'+escapeHTML(v.title)+'</b><em class="audit-state '+(String(v.severity).toLowerCase()==='high'?'warn':'mixed')+'">'+escapeHTML(String(v.severity||'').toUpperCase())+'</em></div><p>'+escapeHTML(v.evidence)+'</p><small>'+escapeHTML(v.impact)+'</small></article>');
  const actions=reportSection(copy.actions,safeArray(x.actions),(v)=>'<article class="shopper-action"><span>'+escapeHTML(v.priority||'•')+'</span><div><b>'+escapeHTML(v.title)+'</b><p>'+escapeHTML(v.reason)+'</p><small>'+escapeHTML(v.implementation)+'</small></div></article>');
  const strengthsBlock=strengths, frictionsBlock=frictions, actionsBlock=actions;
  const questions=reportSection(copy.questions,safeArray(x.customerQuestions),(v)=>'<p class="shopper-question">“'+escapeHTML(v)+'”</p>');
  const technical=data.technical||{};
  result.innerHTML='<div class="shopper-report-head"><strong>'+copy.audit+' · '+escapeHTML(new URL(data.url).hostname)+'</strong><span>'+data.pagesScanned+' '+copy.pages+'</span></div>'+
   '<section class="shopper-verdict"><span>'+copy.verdict+'</span><p>'+escapeHTML(x.verdict||'No overall verdict returned.')+'</p></section>'+
   '<div class="shopper-dimensions">'+dimension(copy.first,x.firstImpression)+dimension(copy.offer,x.offerClarity)+dimension(copy.journey,x.customerJourney)+dimension(copy.trust,x.trust)+dimension(copy.conversion,x.conversion)+'</div>'+
   strengthsBlock+frictionsBlock+actionsBlock+questions+
   '<details class="shopper-technical"><summary>Technical crawl details</summary><p>'+escapeHTML(technical.pageTitle?'Page title found':'No page title found')+' · '+escapeHTML(technical.metaDescription?'Meta description found':'No meta description found')+' · '+escapeHTML(String(technical.h1Count??0))+' H1 · '+escapeHTML(String(technical.formCount??0))+' form(s)</p>'+safeArray(technical.pages).map(p=>'<small>'+escapeHTML(p.title||p.url)+' — '+escapeHTML(p.url)+'</small>').join('')+'</details>'+
   '<p class="report-footnote">'+escapeHTML(x.coverage||'')+' '+escapeHTML(data.disclaimer||'')+'</p>';
  shopperButton.textContent=copy.again;
 }catch(e){result.innerHTML='<div class="result-placeholder"><strong>'+copy.error+'</strong><small>'+escapeHTML(e.message)+'</small></div>';shopperButton.textContent=copy.again}
 shopperButton.disabled=false;
});
const chat=$('voice-chat'),voiceForm=$('voice-form'),voiceInput=$('voice-input');
let voiceHistory=[];
let voiceBusy=false;
function addChat(who,label,message){const row=document.createElement('div');row.className='chat-line '+who;const b=document.createElement('b');b.textContent=label;const p=document.createElement('p');p.textContent=message;row.append(b,p);chat.append(row);chat.scrollTop=chat.scrollHeight}
voiceForm?.addEventListener('submit',async e=>{
 e.preventDefault();const m=voiceInput.value.trim();if(!m||voiceBusy)return;
 addChat('caller','CALLER',m);voiceHistory.push({role:'user',text:m});voiceInput.value='';
 voiceBusy=true;const send=voiceForm.querySelector('button');if(send){send.disabled=true;send.textContent=nl?'Denkt…':'Thinking…'}
 const pending=document.createElement('div');pending.className='chat-line agent';pending.innerHTML='<b>FORGE</b><p>'+(nl?'Even nadenken…':'Thinking…')+'</p>';chat.append(pending);chat.scrollTop=chat.scrollHeight;
 try{
  const response=await fetch('/api/frontier-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'chat',messages:voiceHistory.slice(-12)})});
  const data=await response.json();if(!response.ok)throw Error(data.error||copy.fallback);
  pending.querySelector('p').textContent=data.reply;voiceHistory.push({role:'assistant',text:data.reply});if(window.forgeSpeakReply)window.forgeSpeakReply(data.reply);
 }catch(err){pending.querySelector('p').textContent=(nl?'AI tijdelijk niet beschikbaar: ':'AI temporarily unavailable: ')+err.message;voiceHistory.pop()}
 finally{voiceBusy=false;if(send){send.disabled=false;send.textContent=nl?'Verstuur ↗':'Send ↗'};chat.scrollTop=chat.scrollHeight}
});
if(chat){const controls=document.createElement('div');controls.className='voice-tools';controls.innerHTML='<button type="button" id="voice-listen">'+(nl?'Spreekvraag':'Speak')+'</button><span id="voice-capability"></span>';chat.parentNode.insertBefore(controls,chat.nextSibling);
 const speakReply=message=>{if(!('speechSynthesis'in window)||!message)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang=nl?'nl-NL':'en-US';u.rate=1;speechSynthesis.speak(u);$('voice-capability').textContent=nl?'Antwoord wordt uitgesproken…':'Speaking reply…'}catch(e){$('voice-capability').textContent=nl?'Gesproken antwoord niet beschikbaar':'Spoken reply unavailable'}};
 $('voice-listen')?.addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar in deze browser':'Speech recognition is not available in this browser';return}const r=new SR();r.lang=nl?'nl-NL':'en-US';r.onresult=e=>{voiceInput.value=e.results[0][0].transcript;voiceForm.requestSubmit()};r.onerror=()=>{$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar':'Speech recognition unavailable'};r.start();$('voice-capability').textContent=nl?'Luisteren…':'Listening…'});
 window.forgeSpeakReply=speakReply;
}
const task=$('agent-task'),agentButton=$('run-agent'),agentResult=$('agent-result');
task?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!agentButton.disabled)agentButton.click();}});
agentButton?.addEventListener('click',async()=>{
 const raw=task.value.trim();if(!raw){task.focus();return}
 agentButton.disabled=true;agentButton.textContent=nl?'AI analyseert…':'AI is analysing…';
 agentResult.innerHTML='<div class="result-placeholder"><span>◌</span><strong>'+(nl?'De opdracht wordt geanalyseerd…':'Analysing your objective…')+'</strong></div>';
 try{
  const response=await fetch('/api/frontier-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'agent',task:raw,requireApproval:$('agent-approval').checked})});
  const data=await response.json();if(!response.ok)throw Error(data.error||(nl?'Agent kon geen plan maken.':'The agent could not create a plan.'));
  const steps=(data.steps||[]).map((x,i)=>'<div class="plan-step"><span>0'+(i+1)+'</span><div><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.detail)+'</small></div></div>').join('');
  const list=(items)=>items?.length?'<ul>'+items.map(x=>'<li>'+escapeHTML(x)+'</li>').join('')+'</ul>':'';
  agentResult.innerHTML='<div class="plan-heading"><strong>'+(nl?'AI-uitvoeringsplan':'AI execution plan')+'</strong><span>'+(data.steps?.length||0)+' '+(nl?'STAPPEN':'STEPS')+' / GEMINI</span></div><p class="agent-objective"><b>'+copy.task+':</b> '+escapeHTML(raw)+'</p><p>'+escapeHTML(data.summary||'')+'</p>'+steps+(data.missingInfo?.length?'<div class="agent-missing"><b>'+copy.missing+'</b>'+list(data.missingInfo)+'</div>':'')+(data.risks?.length?'<div class="agent-missing"><b>'+(nl?'Risico’s en aandachtspunten':'Risks and considerations')+'</b>'+list(data.risks)+'</div>':'')+'<div class="plan-approval">'+( $('agent-approval').checked?copy.approval:copy.noApproval )+': '+escapeHTML(data.approvalNote|| (nl?'Er worden geen externe acties uitgevoerd.':'No external actions are executed.'))+'</div>';
 }catch(err){agentResult.innerHTML='<div class="result-placeholder"><strong>'+(nl?'AI-agent niet beschikbaar':'AI agent unavailable')+'</strong><small>'+escapeHTML(err.message)+'</small></div>'}
 finally{agentButton.disabled=false;agentButton.textContent=nl?'Nieuw plan maken ↗':'Generate new plan ↗'}
});
})();