(function(){
  const nl=document.documentElement.lang.toLowerCase().startsWith('nl');
  const copy=nl?{
    open:'Open de ToolForge AI-assistent',title:'Forge AI-assistent',sub:'Online • Stel je vraag',welcome:'Hoi! 👋 Waar kan ik je mee helpen? Denk aan een website, handige bedrijfs-tool, automatisering of gewoon even sparren over een idee.',placeholder:'Typ je vraag…',send:'Verstuur',close:'Chat sluiten',thinking:'Forge denkt na…',error:'Oeps, het antwoord lukt nu even niet. Probeer het zo nog eens.',suggestions:['Wat kan ToolForge voor mijn bedrijf bouwen?','Wat kost een maatwerk tool?','Ik wil een proces automatiseren'],contact:'Project bespreken ↗'
  }:{
    open:'Open the ToolForge AI assistant',title:'Forge AI assistant',sub:'Online • Ask your question',welcome:'Hi! 👋 How can I help? Ask about a website, a useful business tool, automation, or just brainstorm an idea.',placeholder:'Type your question…',send:'Send',close:'Close chat',thinking:'Forge is thinking…',error:'Sorry, I could not get a reply just now. Please try again.',suggestions:['What could ToolForge build for my business?','How much does a custom tool cost?','I want to automate a process'],contact:'Discuss a project ↗'
  };
  if(document.getElementById('tf-chat-launcher'))return;
  const root=document.createElement('div');root.id='tf-site-chat';root.innerHTML=`
    <button id="tf-chat-launcher" type="button" aria-label="${copy.open}" aria-expanded="false"><span class="tf-chat-orb">TF</span><span class="tf-chat-launch-text">\${nl?'Chat met Forge':'Ask Forge'}</span><span class="tf-chat-pulse"></span></button>
    <section id="tf-chat-panel" aria-label="${copy.title}" aria-hidden="true">
      <header class="tf-chat-head"><div class="tf-chat-avatar">TF</div><div class="tf-chat-head-copy"><strong>${copy.title}</strong><small><i></i>${copy.sub}</small></div><button id="tf-chat-close" type="button" aria-label="${copy.close}">×</button></header>
      <div id="tf-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <form id="tf-chat-form"><label class="tf-chat-sr" for="tf-chat-input">${copy.placeholder}</label><input id="tf-chat-input" maxlength="1800" autocomplete="off" placeholder="${copy.placeholder}" required><button type="submit" aria-label="${copy.send}">➤</button></form>
      <div class="tf-chat-foot">POWERED BY TOOLFORGE AI</div>
    </section>`;
  document.body.appendChild(root);
  const $=id=>document.getElementById(id),launcher=$('tf-chat-launcher'),panel=$('tf-chat-panel'),messages=$('tf-chat-messages'),input=$('tf-chat-input'),form=$('tf-chat-form');
  const history=[];
  function bubble(text,who){const el=document.createElement('div');el.className='tf-chat-message '+who;el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el;}
  function open(){panel.classList.add('is-open');panel.setAttribute('aria-hidden','false');launcher.setAttribute('aria-expanded','true');launcher.classList.add('is-hidden');input.focus();}
  function close(){panel.classList.remove('is-open');panel.setAttribute('aria-hidden','true');launcher.setAttribute('aria-expanded','false');launcher.classList.remove('is-hidden');launcher.focus();}
  launcher.addEventListener('click',open);$('tf-chat-close').addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('is-open'))close();});
  bubble(copy.welcome,'assistant');
  const suggestions=document.createElement('div');suggestions.className='tf-chat-suggestions';
  copy.suggestions.forEach(text=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>{input.value=text;form.requestSubmit();});suggestions.appendChild(b);});
  messages.appendChild(suggestions);
  async function send(text){
    bubble(text,'user');history.push({role:'user',text});suggestions.remove();
    const typing=bubble(copy.thinking,'typing');
    const submit=form.querySelector('button');submit.disabled=true;input.disabled=true;
    try{
      const response=await fetch('/api/frontier-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'sitechat',messages:history.slice(-10)})});
      const data=await response.json();
      if(!response.ok||!data.reply)throw new Error(data.error||'Request failed');
      typing.remove();bubble(data.reply,'assistant');history.push({role:'assistant',text:data.reply});
      if(history.length>10)history.splice(0,history.length-10);
    }catch(error){typing.remove();bubble(copy.error,'assistant error');}
    finally{submit.disabled=false;input.disabled=false;input.focus();}
  }
  form.addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim();if(!text||input.disabled)return;input.value='';send(text);});
})();