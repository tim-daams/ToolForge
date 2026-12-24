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
let voiceState={intent:null,stage:0,details:{}};
function addChat(who,label,message){const row=document.createElement('div');row.className='chat-line '+who;const b=document.createElement('b');b.textContent=label;const p=document.createElement('p');p.textContent=message;row.append(b,p);chat.append(row);chat.scrollTop=chat.scrollHeight}
function respond(message){
 const s=message.toLowerCase();let reply;
 if(/price|cost|quote|offerte|prijs|kosten/.test(s)){voiceState.intent='quote';reply=copy.price}
 else if(/book|appointment|afspraak|schedule|beschikbaar|boeken/.test(s)){voiceState.intent='booking';reply=copy.booking}
 else if(/opening|open|hours|openingstijden|geopend/.test(s)){voiceState.intent='hours';reply=copy.hours}
 else if(/human|person|medewerker|mens|speak|persoon/.test(s)){voiceState.intent='handoff';reply=copy.handoff}
 else if(/email|@|phone|telefoon|bel me|contact/.test(s)){voiceState.details.contact=message;reply=copy.thanks;voiceState.stage=2}
 else if(voiceState.stage===1){voiceState.details.name=message;voiceState.stage=2;reply=copy.contact}
 else if(voiceState.stage===2){voiceState.details.contact=message;reply=copy.thanks;voiceState.stage=3}
 else if(/^(hi|hello|hey|hallo|goedemorgen|goedemiddag|hoi)\b/.test(s)){reply=copy.greet}
 else {reply=voiceState.intent==='quote'?copy.price:voiceState.intent==='booking'?copy.booking:copy.fallback}
 if(voiceState.intent==='handoff')voiceState.stage=1;
 return reply;
}
voiceForm?.addEventListener('submit',e=>{e.preventDefault();const m=voiceInput.value.trim();if(!m)return;addChat('caller','CALLER',m);voiceInput.value='';const reply=respond(m);setTimeout(()=>addChat('agent','FORGE',reply),300)});
if(chat){const controls=document.createElement('div');controls.className='voice-tools';controls.innerHTML='<button type="button" id="voice-speak">'+(nl?'Antwoord voorlezen':'Read reply aloud')+'</button><button type="button" id="voice-listen">'+(nl?'Spreekvraag':'Speak')+'</button><span id="voice-capability"></span>';chat.parentNode.insertBefore(controls,chat.nextSibling);
 let lastReply=copy.greet;
 const observer=new MutationObserver(()=>{const p=chat.querySelector('.chat-line.agent:last-child p');if(p)lastReply=p.textContent});
 observer.observe(chat,{childList:true,subtree:true});
 $('voice-speak')?.addEventListener('click',()=>{if(!('speechSynthesis'in window))return;$('voice-capability').textContent=nl?'Voorlezen gestart':'Speaking';const u=new SpeechSynthesisUtterance(lastReply);u.lang=nl?'nl-NL':'en-US';speechSynthesis.cancel();speechSynthesis.speak(u)});
 $('voice-listen')?.addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar in deze browser':'Speech recognition is not available in this browser';return}const r=new SR();r.lang=nl?'nl-NL':'en-US';r.onresult=e=>{voiceInput.value=e.results[0][0].transcript;voiceForm.requestSubmit()};r.onerror=()=>{$('voice-capability').textContent=nl?'Spraakherkenning niet beschikbaar':'Speech recognition unavailable'};r.start();$('voice-capability').textContent=nl?'Luisteren…':'Listening…'});
}
const task=$('agent-task'),agentButton=$('run-agent'),agentResult=$('agent-result');
agentButton?.addEventListener('click',()=>{
 const raw=task.value.trim();if(!raw){task.focus();return}
 agentButton.disabled=true;agentButton.textContent=nl?'Plan maken…':'Planning…';
 const s=raw.toLowerCase(),steps=[],missing=[];
 const add=(a,b)=>steps.push([a,b]);
 if(/quote|offerte|lead|klant|customer|aanvraag/.test(s)){add(nl?'Selecteer relevante klant- en aanvraaggegevens':'Identify the relevant customer and enquiry records',nl?'Bepaal welke klant, aanvraag en status bij de opdracht horen.':'Identify the customer, enquiry and current status relevant to the request.');add(nl?'Controleer volledigheid en prioriteit':'Check completeness and priority',nl?'Controleer contactgegevens, waarde, deadline en ontbrekende informatie.':'Check contact details, value, deadline and missing information.')}
 if(/email|mail|bericht|message|follow.?up|opvolg/.test(s)){add(nl?'Bereid persoonlijke communicatie voor':'Prepare personalised communication',nl?'Maak per ontvanger een concept op basis van de beschikbare context.':'Draft a tailored message for each recipient using available context.')}
 if(/book|afspraak|agenda|calendar|meeting|schedule/.test(s)){add(nl?'Controleer beschikbaarheid':'Check availability',nl?'Vergelijk gewenste momenten met de gekoppelde agenda.':'Compare requested times with the connected calendar.')}
 if(/invoice|factuur|payment|betaling/.test(s)){add(nl?'Controleer financiële status':'Verify financial status',nl?'Controleer openstaande bedragen, vervaldatums en eventuele afwijkingen.':'Check outstanding amounts, due dates and exceptions.')}
 if(/report|rapport|analyse|analyseer|analyseer|analyse/.test(s)){add(nl?'Verzamel en analyseer gegevens':'Collect and analyse the data',nl?'Bepaal relevante bronnen, vergelijk resultaten en markeer afwijkingen.':'Identify relevant sources, compare results and flag anomalies.')}
 if(!steps.length){add(nl?'Verduidelijk het gewenste resultaat':'Clarify the intended outcome',nl?'Vertaal de opdracht naar concrete resultaten, betrokken personen en succescriteria.':'Translate the objective into concrete deliverables, people involved and success criteria.')}
 add(nl?'Controleer uitzonderingen en afhankelijkheden':'Validate exceptions and dependencies',nl?'Markeer ontbrekende gegevens, risico’s en beslissingen die menselijke input vereisen.':'Flag missing data, risks and decisions that require human input.');
 add(nl?'Presenteer acties ter goedkeuring':'Present actions for approval',nl?'Toon de voorgestelde wijzigingen en wacht op expliciete toestemming voordat iets extern wordt uitgevoerd.':'Show proposed changes and wait for explicit authorisation before anything is executed.');
 if(!/who|wie|which|welke|when|wanneer|how many|hoeveel|where|waar/.test(s))missing.push(nl?'Wie of welke records vallen binnen de opdracht?':'Who or which records are in scope?');
 if(/book|afspraak|calendar|agenda|schedule/.test(s)&&!/tomorrow|morgen|monday|maandag|tuesday|dinsdag|wednesday|woensdag|thursday|donderdag|friday|vrijdag|\d{1,2}[:.]\d{2}/.test(s))missing.push(nl?'Welke datum of periode heeft de voorkeur?':'What date or time window is preferred?');
 const stepsHtml=steps.map((x,i)=>'<div class="plan-step"><span>0'+(i+1)+'</span><div><b>'+escapeHTML(x[0])+'</b><small>'+escapeHTML(x[1])+'</small></div></div>').join('');
 agentResult.innerHTML='<div class="plan-heading"><strong>'+copy.plan+'</strong><span>'+steps.length+' '+(nl?'STAPPEN':'STEPS')+' / DRAFT</span></div><p class="agent-objective"><b>'+copy.task+':</b> '+escapeHTML(raw)+'</p>'+stepsHtml+(missing.length?'<div class="agent-missing"><b>'+copy.missing+'</b><ul>'+missing.map(x=>'<li>'+escapeHTML(x)+'</li>').join('')+'</ul></div>':'')+'<div class="plan-approval">'+($('agent-approval').checked?copy.approval+': '+(nl?'Er wordt niets extern uitgevoerd. Dit plan wacht op menselijke goedkeuring.':'No external action is executed. This plan awaits human approval.') :copy.noApproval+': '+(nl?'Een echte agent heeft expliciete rechten, limieten en auditlogs nodig voordat deze acties mag uitvoeren.':'A production agent still needs explicit permissions, limits and audit logging before it can act.') )+'</div>';
 agentButton.disabled=false;agentButton.textContent=nl?'Plan opnieuw maken ↗':'Regenerate plan ↗';
});
})();