(()=>{'use strict';
const $=id=>document.getElementById(id);
const nl=document.documentElement.lang==='nl';
const copy=nl?{
 scanning:'Website wordt onderzocht…',audit:'Website-audit',score:'TECHNISCHE SIGNALEN',checks:'CONTROLEPUNTEN',pass:'GEVONDEN',fix:'AANDACHT NODIG',words:'woorden op de startpagina',cta:'Mogelijke conversielinks',error:'Audit niet gelukt',again:'Opnieuw onderzoeken ↗',
 greet:'Welkom bij de demo-receptie. Waarmee kan ik je helpen?',fallback:'Ik help je graag. Kun je iets meer vertellen over wat je nodig hebt?',handoff:'Ik zet dit klaar voor een medewerker. Mag ik je naam en telefoonnummer of e-mailadres noteren?',price:'Natuurlijk. Om een passende offerte voor te bereiden: om welke dienst gaat het en wat is ongeveer de omvang van de opdracht?',booking:'Ik help je met een afspraak. Welke dienst wil je bespreken en welke dag of periode past je het beste?',hours:'Ik kan openingstijden voor je opzoeken zodra de bedrijfsagenda is gekoppeld. In deze demo noteer ik je vraag voor het team.',contact:'Ik noteer graag je gegevens zodat het team contact kan opnemen. Wat is je naam en wat is de beste manier om je te bereiken?',thanks:'Dank je. Ik heb de informatie in dit demo-gesprek samengevat. Een echte koppeling kan dit naar het CRM of de inbox sturen.',
 plan:'Voorgesteld uitvoeringsplan',step:'STAP',task:'Opdracht',approval:'MENSELIJK CONTROLEPUNT',noApproval:'AUTONOMIE-CONCEPT',missing:'Nog benodigde informatie',reset:'Nieuw gesprek'
}:{
 scanning:'Scanning the website…',audit:'Website audit',score:'TECHNICAL SIGNALS',checks:'CHECKPOINTS',pass:'DETECTED',fix:'NEEDS ATTENTION',words:'words on homepage',cta:'Likely conversion links',error:'Audit could not run',again:'Scan again ↗',
 greet:'Welcome to the demo front desk. How can I help you today?',fallback:'Happy to help. Could you tell me a little more about what you need?',handoff:'I can prepare this for a team member. May I take your name and phone number or email address?',price:'Absolutely. To prepare a useful quote request: which service are you interested in, and roughly how large is the job?',booking:'I can help with an appointment. Which service would you like to discuss, and what day or time window works for you?',hours:'I can look up opening hours once the business calendar is connected. In this demo I’ll flag your question for the team.',contact:'I can take your details so the team can follow up. What is your name and the best way to reach you?',thanks:'Thank you. I have summarised the details in this demo conversation. A live integration could send this to the CRM or inbox.',
 plan:'Proposed execution plan',step:'STEP',task:'Objective',approval:'HUMAN APPROVAL CHECKPOINT',noApproval:'AUTONOMY CONCEPT',missing:'Information still needed',reset:'New conversation'
};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shopperButton=$('run-shopper'),field=$('shopper-url'),result=$('shopper-result');
shopperButton?.addEventListener('click',async()=>{
 const raw=field.value.trim();if(!raw){field.focus();return}
 let url;try{url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);if(!url.hostname.includes('.'))throw Error()}catch{field.setCustomValidity(nl?'Vul een geldig publiek webadres in.':'Enter a valid public website address.');field.reportValidity();return}
 field.setCustomValidity('');shopperButton.disabled=true;shopperButton.textContent=copy.scanning;
 result.innerHTML='<div class="result-placeholder"><span>◌</span><strong>'+copy.scanning+'</strong><small>'+escapeHTML(url.hostname)+'</small></div>';
 try{
  const response=await fetch('/api/frontier-audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url.href})});
  const data=await response.json();if(!response.ok)throw Error(data.error||copy.error);
  const checks=data.checks.map(x=>'<div class="report-metric"><span class="report-score">'+(x.ok?'✓':'!')+'</span><div><b>'+escapeHTML(x.name)+'</b><small>'+escapeHTML(x.detail)+'</small></div><em class="audit-state '+(x.ok?'good':'warn')+'">'+(x.ok?copy.pass:copy.fix)+'</em></div>').join('');
  result.innerHTML='<div class="shopper-report-head"><strong>'+copy.audit+' · '+escapeHTML(new URL(data.url).hostname)+'</strong><span>'+copy.score+'</span></div><div class="audit-score-row"><strong>'+data.score+'<small>/100</small></strong><div><b>'+escapeHTML(data.title||data.url)+'</b><small>'+data.wordCount+' '+copy.words+'</small></div></div><div class="audit-checks">'+checks+'</div>'+(data.ctas.length?'<p class="audit-ctas"><b>'+copy.cta+':</b> '+data.ctas.map(escapeHTML).join(' · ')+'</p>':'')+'<p class="report-footnote">'+escapeHTML(data.disclaimer)+'</p>';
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
  pending.querySelector('p').textContent=data.reply;voiceHistory.push({role:'assistant',text:data.reply});
 }catch(err){pending.querySelector('p').textContent=(nl?'AI tijdelijk niet beschikbaar: ':'AI temporarily unavailable: ')+err.message;voiceHistory.pop()}
 finally{voiceBusy=false;if(send){send.disabled=false;send.textContent=nl?'Verstuur ↗':'Send ↗'};chat.scrollTop=chat.scrollHeight}
});
if(chat){const controls=document.createElement('div');controls.className='voice-tools';controls.innerHTML='<button type="button" id="voice-speak">'+(nl?'Antwoord voorlezen':'Read reply aloud')+'</button><button type="button" id="voice-listen">'+(nl?'Spreekvraag':'Speak')+'</button><span id="voice-capability"></span>';chat.parentNode.insertBefore(controls,chat.nextSibling);
 let lastReply=copy.greet;
 const observer=new MutationObserver(()=>{const p=chat.querySelector('.chat-line.agent:last-child p');if(p)lastReply=p.textContent});
 observer.observe(chat,{childList:true,subtree:true});
 $('voice-speak')?.addEventListener('click',()=>{if(!('speechSynthesis'in window))return;$('voice-capability').textContent=nl?'Voorlezen gestart':'Speaking';const u=new SpeechSynthesisUtterance(lastReply);u.lang=nl?'nl-NL':'en-US';speechSynthesis.cancel();speechSynthesis.speak(u)});
 $('voice-listen')?.addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar in deze browser':'Speech recognition is not available in this browser';return}const r=new SR();r.lang=nl?'nl-NL':'en-US';r.onresult=e=>{voiceInput.value=e.results[0][0].transcript;voiceForm.requestSubmit()};r.onerror=()=>{$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar':'Speech recognition unavailable'};r.start();$('voice-capability').textContent=nl?'Luisteren…':'Listening…'});
}
const task=$('agent-task'),agentButton=$('run-agent'),agentResult=$('agent-result');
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