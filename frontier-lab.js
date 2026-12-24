(()=>{'use strict';
const $=id=>document.getElementById(id);
const shopperButton=$('run-shopper');
shopperButton?.addEventListener('click',()=>{
 const field=$('shopper-url'),raw=field.value.trim();
 if(!raw){field.focus();field.setCustomValidity('Enter a website to continue.');field.reportValidity();return}
 field.setCustomValidity('');
 let host='your website';try{host=new URL(raw.startsWith('http')?raw:'https://'+raw).hostname}catch{field.setCustomValidity('Enter a valid website address.');field.reportValidity();return}
 shopperButton.disabled=true;shopperButton.textContent='Reviewing…';
 const result=$('shopper-result');
 result.innerHTML='<div class="result-placeholder"><span>◌</span><strong>Simulating a customer journey…</strong><small>Preparing an illustrative report for '+host.replace(/[&<>"']/g,'')+'</small></div>';
 window.setTimeout(()=>{
  result.innerHTML='<div class="shopper-report-head"><strong>Journey snapshot · '+host.replace(/[&<>"']/g,'')+'</strong><span>CONCEPT REPORT</span></div><div class="report-metric"><span class="report-score">82</span><div><b>First impression</b><small>Clear positioning is assumed; test whether the main offer is obvious within five seconds.</small></div></div><div class="report-metric"><span class="report-score">64</span><div><b>Decision confidence</b><small>Check for visible pricing guidance, proof and answers to common objections.</small></div></div><div class="report-metric"><span class="report-score">71</span><div><b>Next-step friction</b><small>Make the primary contact action prominent and reduce unnecessary form fields.</small></div></div><p class="report-footnote">Illustrative sample findings only. No website content was fetched or analysed. A connected production audit would inspect the real pages and cite evidence.</p>';
  shopperButton.disabled=false;shopperButton.textContent='Run again ↗';
 },850);
});
const chat=$('voice-chat'),voiceForm=$('voice-form'),voiceInput=$('voice-input');
function addChat(who,label,message){const row=document.createElement('div');row.className='chat-line '+who;const b=document.createElement('b');b.textContent=label;const p=document.createElement('p');p.textContent=message;row.append(b,p);chat.append(row);chat.scrollTop=chat.scrollHeight}
voiceForm?.addEventListener('submit',e=>{
 e.preventDefault();const message=voiceInput.value.trim();if(!message)return;addChat('caller','CALLER',message);voiceInput.value='';
 const s=message.toLowerCase();let reply='I can help with that. May I take your name and the best way to reach you so the team can follow up?';
 if(/price|cost|quote|offerte|prijs/.test(s))reply='Absolutely. I can prepare a quote request. Which service are you interested in, and what should we know about the job?';
 else if(/book|appointment|afspraak|schedule|beschikbaar/.test(s))reply='I can help arrange that. What day or time works best, and which service would you like to book?';
 else if(/human|person|medewerker|mens|speak/.test(s))reply='Of course. I’ll flag this for a team member and prepare a short summary so you don’t have to repeat yourself.';
 else if(/opening|open|hours|openingstijden/.test(s))reply='I can check the opening hours in a connected business system. In this concept, I’ll mark that detail for confirmation by the team.';
 window.setTimeout(()=>addChat('agent','FORGE',reply),420);
});
$('run-agent')?.addEventListener('click',()=>{
 const task=$('agent-task').value.trim(),button=$('run-agent'),result=$('agent-result');
 if(!task){$('agent-task').focus();return}
 button.disabled=true;button.textContent='Planning…';result.innerHTML='<div class="result-placeholder"><span>◌</span><strong>Breaking the objective into steps…</strong><small>Checking dependencies and approval points.</small></div>';
 window.setTimeout(()=>{
  const approval=$('agent-approval').checked;
  const steps=[['Understand the outcome','Identify the target records, desired result and success criteria.'],['Gather required context','Locate the relevant customer, service and timing information in connected systems.'],['Prepare the work','Draft the required messages or updates and check for missing details.'],['Review and execute','Present the prepared actions for approval, then record the outcome.']];
  result.innerHTML='<div class="plan-heading"><strong>Proposed execution plan</strong><span>4 STEPS / DRAFT</span></div>'+steps.map((x,i)=>'<div class="plan-step"><span>0'+(i+1)+'</span><div><b>'+x[0]+'</b><small>'+x[1]+'</small></div></div>').join('')+'<div class="plan-approval">'+(approval?'HUMAN CHECKPOINT: No external action is taken until an authorised person approves it.':'AUTONOMY MODE: A production agent would still need explicit permissions, limits and audit logging before acting.')+'</div>';
  button.disabled=false;button.textContent='Regenerate plan ↗';
 },700);
});
})();