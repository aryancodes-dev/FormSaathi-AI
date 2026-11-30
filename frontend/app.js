/* FormSaathi AI — frontend (stacked build, 30 Nov 2026).
 * Chat + voice + history + saved answers + share/download/print +
 * document checklists + eligibility helper + theme + text size.
 * All data stays in the browser (localStorage). Nothing is sent to any
 * server except the question itself (to the Cloudflare Worker) when the
 * user asks. Pure logic functions are exported for Node tests. */
const $=s=>document.querySelector(s);
const API_BASE='https://formsaathi-ai.aryankumarshah05.workers.dev';
const messages=$('#messages'),input=$('#input'),send=$('#send'),status=$('#status'),lang=$('#language'),web=$('#web');
let history=[],busy=false,installPrompt=null,recognition=null;
const languageCodes={'English':'en-IN','Hindi':'hi-IN','Bengali':'bn-IN','Hinglish':'hi-IN','Urdu':'ur-IN','Tamil':'ta-IN','Telugu':'te-IN','Marathi':'mr-IN','Gujarati':'gu-IN','Kannada':'kn-IN','Malayalam':'ml-IN','Punjabi':'pa-IN','Odia':'or-IN','Assamese':'as-IN'};

/* ------------------------------------------------------------------ */
/*  Pure logic (no DOM) — also used by the Node test suite.           */
/* ------------------------------------------------------------------ */

const PROCEDURE_DOCS={
  pan:{title:'PAN Card',items:['Passport-size photograph','Proof of identity — Aadhaar, voter ID, passport or driving licence (any one)','Proof of address — Aadhaar, utility bill or bank statement (any one)','Proof of date of birth — birth certificate, Aadhaar or school certificate (any one)']},
  passport:{title:'Passport',items:['Proof of date of birth — birth certificate, Aadhaar or school certificate','Proof of address — Aadhaar, utility bill or bank passbook','Passport-size photograph (white background)','Old passport (for renewal / reissue)','Aadhaar card (commonly asked, keep it ready)']},
  licence:{title:'Driving Licence',items:['Learner\u2019s licence (needed before a permanent licence)','Proof of age — birth certificate, school certificate or Aadhaar','Proof of address — Aadhaar, utility bill or rental agreement','Passport-size photographs','Application Form 4 (permanent licence)','Medical certificate Form 1A — needed for transport vehicles and applicants above 40']},
  voter:{title:'Voter ID',items:['Proof of age — birth certificate, school certificate or Aadhaar','Proof of address — Aadhaar, utility bill or bank passbook','Passport-size photograph','Form 6 (new voter registration)']},
  ration:{title:'Ration Card',items:['Proof of identity of the head of family — Aadhaar or voter ID','Proof of address — utility bill or rent receipt','Passport-size photographs of family members','Income certificate (for BPL / AAY categories, where applicable)','Old ration card (for transfer or correction)']}
};

/* Eligibility: preliminary match against published criteria of major
 * schemes. The authority always makes the final decision. */
function matchEligibility(a){
  const out=[];
  const add=(name,status,reason)=>out.push({name,status,reason});
  if(a.work==='farmer'&&a.land==='yes')add('PM-KISAN (farmer income support)','likely','You are a farmer and own farm land — the core PM-KISAN condition.');
  else if(a.work==='farmer')add('PM-KISAN (farmer income support)','maybe','PM-KISAN needs cultivable land in the applicant\u2019s name.');
  else add('PM-KISAN (farmer income support)','unlikely','PM-KISAN is only for farmers with cultivable land.');
  if(a.income==='low')add('Ayushman Bharat (PM-JAY health cover)','likely','Low-income families are usually covered under the SECC / BPL lists.');
  else if(a.income==='mid')add('Ayushman Bharat (PM-JAY health cover)','maybe','Check the PM-JAY beneficiary list — some mid-income households are covered.');
  else add('Ayushman Bharat (PM-JAY health cover)','unlikely','PM-JAY is aimed at low-income families.');
  if(a.house==='no'&&a.income!=='high')add('PM Awas Yojana (housing)','likely','No pucca house and modest income match the core PMAY condition.');
  else if(a.house==='no')add('PM Awas Yojana (housing)','maybe','No pucca house helps, but higher income may disqualify you.');
  else add('PM Awas Yojana (housing)','unlikely','PMAY is for families without a pucca house.');
  if(a.work==='student'&&a.income==='low')add('National Scholarship Portal (NSP)','likely','Student with low family income — the main NSP condition.');
  else if(a.work==='student')add('National Scholarship Portal (NSP)','maybe','Students can apply, but many NSP scholarships have income limits.');
  else add('National Scholarship Portal (NSP)','unlikely','NSP scholarships are for students.');
  if(a.girl==='yes')add('Sukanya Samriddhi Yojana','likely','A girl child below 10 can have a Sukanya Samriddhi account opened.');
  else add('Sukanya Samriddhi Yojana','unlikely','It is only for a girl child below 10 years of age.');
  if(a.work==='self'||a.work==='unemployed')add('PM Mudra Yojana (small business loan)','maybe','Mudra gives small business loans — the bank decides the final approval.');
  else add('PM Mudra Yojana (small business loan)','unlikely','Mudra is for starting or growing a small business.');
  if(a.age==='senior'&&a.income==='low')add('Old-age pension (IGNOAPS)','likely','Age 60+ with low income matches the IGNOAPS condition.');
  else if(a.age==='senior')add('Old-age pension (IGNOAPS)','maybe','Age 60+ qualifies, but IGNOAPS has income limits.');
  else add('Old-age pension (IGNOAPS)','unlikely','IGNOAPS is for people aged 60 and above.');
  const rank={likely:0,maybe:1,unlikely:2};
  return out.sort((x,y)=>rank[x.status]-rank[y.status]);
}

/* Pull checklist items out of a real answer: its list lines. */
function extractChecklist(text){
  const items=[];
  for(const line of String(text||'').split('\n')){
    const m=line.match(/^\s*(?:[-*]|\d+[.)])\s+(.+)$/);
    if(!m)continue;
    const item=m[1].replace(/\*\*/g,'').trim();
    if(item.length>3&&item.length<200&&!items.includes(item))items.push(item);
    if(items.length>=12)break;
  }
  return items;
}

function buildShareText(question,answer){
  const plain=String(answer||'').replace(/[*#`>|]/g,'').replace(/\n{3,}/g,'\n\n').trim();
  return 'FormSaathi AI\nQ: '+question+'\n\n'+plain.slice(0,1500)+'\n\n— Answered by FormSaathi AI (verify on the official portal before acting.)';
}

function downloadFilename(question){
  const slug=String(question||'answer').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'answer';
  return 'formsaathi-answer-'+slug+'.md';
}

/* ------------------------------------------------------------------ */
/*  Theme + text size (persisted in the browser only).                */
/* ------------------------------------------------------------------ */

const rootEl=document.documentElement;
function applyTheme(t){rootEl.setAttribute('data-theme',t);try{localStorage.setItem('fs-theme',t)}catch{}const b=$('#theme');if(b)b.textContent=t==='light'?'\u2600':'\u263E'}
function applyTextSize(s){rootEl.setAttribute('data-textsize',s);try{localStorage.setItem('fs-textsize',s)}catch{}}
try{applyTheme(localStorage.getItem('fs-theme')||'dark')}catch{applyTheme('dark')}
try{applyTextSize(localStorage.getItem('fs-textsize')||'normal')}catch{applyTextSize('normal')}
$('#theme').addEventListener('click',()=>{applyTheme(rootEl.getAttribute('data-theme')==='light'?'dark':'light')});
$('#textsize').addEventListener('click',()=>{
  const cur=rootEl.getAttribute('data-textsize')||'normal';
  const next=cur==='normal'?'large':cur==='large'?'xlarge':'normal';
  applyTextSize(next);
});

/* ------------------------------------------------------------------ */
/*  Health check: shows the stacked search chain when it is live.    */
/* ------------------------------------------------------------------ */

async function check(){try{const r=await fetch(`${API_BASE}/api/health`);if(!r.ok)throw new Error();const d=await r.json();const configured=d.ai==='configured'||d.ai==='ready';status.className='status '+(configured?'ready':'error');const label=d.ai==='configured'?'Cloud AI configured':d.ai==='ready'?'Local AI ready':'AI unavailable';const chain=Array.isArray(d.search_chain)?d.search_chain:[];const search=chain.length?' · Live search ready ('+chain.length+' providers)':(d.search_provider&&d.search_provider!=='none'?' · Live search ready':'');status.innerHTML='<i></i> '+(configured?label+search:label)}catch{status.className='status error';status.innerHTML='<i></i> API unavailable'}}check();

/* ------------------------------------------------------------------ */
/*  Chat rendering: bubbles, Markdown (bold/tables/code), sources.    */
/* ------------------------------------------------------------------ */

function addBubble(role,text){const el=document.createElement('div');el.className='bubble '+role;if(role==='assistant'){const body=document.createElement('div');body.className='answer-body';el.appendChild(body);renderMarkdown(body,text)}else el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el}

function addAssistantBubble(){
  const el=document.createElement('div');el.className='bubble assistant';
  const st=document.createElement('div');st.className='research-status';st.hidden=true;
  const dot=document.createElement('i');const span=document.createElement('span');st.append(dot,span);
  const body=document.createElement('div');body.className='answer-body';
  el.append(st,body);messages.appendChild(el);messages.scrollTop=messages.scrollHeight;
  return {el,body,statusEl:st,statusText:span};
}

function setStatus(statusEl,statusText,text){if(!statusEl)return;statusEl.hidden=false;statusText.textContent=text;messages.scrollTop=messages.scrollHeight}
function hideStatus(statusEl){if(statusEl)statusEl.hidden=true}

function inlineMarkdown(parent,text){const pattern=/\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;let last=0,m;while((m=pattern.exec(text))){parent.append(document.createTextNode(text.slice(last,m.index)));if(m[1]){const b=document.createElement('strong');b.textContent=m[1];parent.append(b)}else if(m[2]){const i=document.createElement('em');i.textContent=m[2];parent.append(i)}else if(m[3]){const c=document.createElement('code');c.textContent=m[3];parent.append(c)}else{const a=document.createElement('a');a.textContent=m[4];a.href=m[5];a.target='_blank';a.rel='noopener noreferrer';parent.append(a)}last=pattern.lastIndex}parent.append(document.createTextNode(text.slice(last)))}

function renderMarkdown(el,raw){
  el.replaceChildren();
  const lines=String(raw||'').replace(/\r/g,'').split('\n');
  let i=0;
  while(i<lines.length){
    const rawLine=lines[i];const line=rawLine.trim();
    if(!line){i++;continue}
    if(line.startsWith('```')){
      const buf=[];i++;
      while(i<lines.length&&!lines[i].trim().startsWith('```')){buf.push(lines[i]);i++}
      i++;
      const pre=document.createElement('pre');const code=document.createElement('code');code.textContent=buf.join('\n');pre.appendChild(code);el.appendChild(pre);continue;
    }
    if(line.startsWith('|')&&i+1<lines.length&&/^\s*\|[\s:|-]+\|\s*$/.test(lines[i+1])){
      const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
      const table=document.createElement('table');const thead=document.createElement('thead');const hr=document.createElement('tr');
      cells(line).forEach(c=>{const th=document.createElement('th');inlineMarkdown(th,c);hr.appendChild(th)});
      thead.appendChild(hr);table.appendChild(thead);
      const tbody=document.createElement('tbody');i+=2;
      while(i<lines.length&&lines[i].trim().startsWith('|')){const tr=document.createElement('tr');cells(lines[i]).forEach(c=>{const td=document.createElement('td');inlineMarkdown(td,c);tr.appendChild(td)});tbody.appendChild(tr);i++}
      table.appendChild(tbody);el.appendChild(table);continue;
    }
    const hm=line.match(/^(#{1,3})\s+(.+)$/);
    if(hm){const h=document.createElement(hm[1].length===1?'h3':hm[1].length===2?'h4':'h5');inlineMarkdown(h,hm[2]);el.append(h);i++;continue}
    if(/^[-*]\s+/.test(line)){
      const ul=document.createElement('ul');
      while(i<lines.length&&/^\s*[-*]\s+/.test(lines[i])){
        const item=lines[i].replace(/^\s*[-*]\s+/,'').trim();
        if(item){const li=document.createElement('li');inlineMarkdown(li,item);ul.append(li)}
        i++;
      }
      if(ul.children.length)el.append(ul);continue;
    }
    if(/^\d+[.)]\s+/.test(line)){
      const ol=document.createElement('ol');
      while(i<lines.length&&/^\s*\d+[.)]\s+/.test(lines[i])){
        const item=lines[i].replace(/^\s*\d+[.)]\s+/,'').trim();
        if(item){const li=document.createElement('li');inlineMarkdown(li,item);ol.append(li)}
        i++;
      }
      if(ol.children.length)el.append(ol);continue;
    }
    const p=document.createElement('p');inlineMarkdown(p,line);el.append(p);i++;
  }
}

function resetWelcome(){const w=messages.querySelector('.welcome');if(w)w.remove()}

function renderSources(parent,sources){
  if(!sources?.length)return;
  const box=document.createElement('div');box.className='sources';
  const heading=document.createElement('strong');heading.textContent='Sources';
  const note=document.createElement('span');note.className='sources-note';note.textContent='Verify on the official website before acting.';
  box.append(heading,note);
  sources.forEach((s,i)=>{
    const card=document.createElement('div');card.className='src-card';
    const a=document.createElement('a');a.className='src-title';a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=(i+1)+'. '+(s.title||s.url);
    const meta=document.createElement('div');meta.className='src-meta';
    let site='';try{site=s.site||s.host||new URL(s.url).hostname.replace(/^www\./,'')}catch{site=s.url}
    const siteEl=document.createElement('span');siteEl.className='src-site';siteEl.textContent=site;
    const tier=typeof s.tier==='number'?s.tier:(s.official_domain?1:3);
    const badge=document.createElement('span');badge.className='src-badge '+(tier===1?'official':tier===2?'reliable':'supporting');
    badge.textContent=tier===1?'Official source':tier===2?'Reliable source':'Supporting source';
    meta.append(siteEl,badge);card.append(a,meta);
    if(s.snippet){const sn=document.createElement('p');sn.className='src-snippet';sn.textContent=s.snippet;card.append(sn)}
    if(s.is_pdf){const pdf=document.createElement('span');pdf.className='src-pdf';pdf.textContent='PDF document — open the link to read it.';card.append(pdf)}
    box.append(card);
  });
  parent.after(box);
}

function showSearchWarning(parent){
  const w=document.createElement('div');w.className='search-warning';
  w.textContent='I could not verify this online, so this is general guidance. Please confirm the details on the official portal before acting.';
  parent.after(w);
}

function addSpeakButton(parent,text){
  const b=document.createElement('button');b.className='speak-response';b.type='button';b.textContent='\uD83D\uDD0A Listen';b.title='Read response aloud';let speaking=false;
  b.addEventListener('click',()=>{
    if(!('speechSynthesis'in window)){b.textContent='Voice output not supported';return}
    if(speaking){speechSynthesis.cancel();speaking=false;b.textContent='\uD83D\uDD0A Listen';return}
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=languageCodes[lang.value]||'en-IN';
    u.onend=()=>{speaking=false;b.textContent='\uD83D\uDD0A Listen'};u.onerror=()=>{speaking=false;b.textContent='Voice failed'};
    speaking=true;b.textContent='\u23F9 Stop';speechSynthesis.speak(u);
  });
  parent.after(b);
}

/* Plain-language errors. Technical messages never appear in the chat. */
function friendlyError(err){
  const status=err&&typeof err.status==='number'?err.status:0;
  if(status===429)return 'Too many questions at once. Please wait about a minute and try again.';
  if(status===503)return 'The AI is busy right now. Please try again in a minute.';
  if(status===400)return 'That request was too long or empty. Please ask a shorter question.';
  if(err&&/network|fetch|failed|load|timeout|abort/i.test(String(err.message||'')))return 'I could not reach the server. Please check your connection and try again.';
  return 'Something went wrong. Please try again.';
}

function parseSse(chunk){
  let name='message',data='';
  for(const line of chunk.split('\n')){
    if(line.startsWith('event:'))name=line.slice(6).trim();
    else if(line.startsWith('data:'))data+=line.slice(5).trim();
  }
  if(!data)return null;
  try{return{name,data:JSON.parse(data)}}catch{return null}
}

async function streamChat(text,onEvent){
  const res=await fetch(`${API_BASE}/api/chat/stream`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,language:lang.value,history,use_web:web.checked})});
  if(!res.ok){const err=new Error('stream request failed');err.status=res.status;try{const d=await res.json();err.detail=d.detail}catch{}throw err}
  if(!res.body)throw new Error('streaming not supported by this browser');
  const reader=res.body.getReader();const decoder=new TextDecoder();let buf='';
  while(true){
    const {done,value}=await reader.read();if(done)break;
    buf+=decoder.decode(value,{stream:true});
    let idx;
    while((idx=buf.indexOf('\n\n'))>=0){
      const chunk=buf.slice(0,idx);buf=buf.slice(idx+2);
      const ev=parseSse(chunk);if(ev)onEvent(ev);
    }
  }
}

async function jsonChat(text){
  const res=await fetch(`${API_BASE}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,language:lang.value,history,use_web:web.checked})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok){const err=new Error(data.detail||'Service unavailable');err.status=res.status;throw err}
  return data;
}

async function submit(text){
  text=(text||input.value).trim();if(!text||busy)return;
  busy=true;send.disabled=true;resetWelcome();input.value='';
  addBubble('user',text);
  const {el,body,statusEl,statusText}=addAssistantBubble();
  setStatus(statusEl,statusText,'Searching trusted sources…');
  let fullText='',sources=null,searchOk=true,streamFailed=false,lastRender=0;
  const renderThrottled=()=>{
    const now=Date.now();
    if(now-lastRender<150)return;
    lastRender=now;renderMarkdown(body,fullText);messages.scrollTop=messages.scrollHeight;
  };
  try{
    await streamChat(text,ev=>{
      if(ev.name==='status'&&ev.data&&ev.data.message)setStatus(statusEl,statusText,ev.data.message);
      else if(ev.name==='token'&&ev.data&&typeof ev.data.text==='string'){fullText+=ev.data.text;renderThrottled()}
      else if(ev.name==='sources'&&ev.data){sources=ev.data.sources||[];searchOk=ev.data.search_success!==false}
      else if(ev.name==='error'){throw new Error(ev.data&&ev.data.message?ev.data.message:'stream error')}
    });
  }catch(e){
    streamFailed=fullText.trim()==='';
    if(streamFailed){
      try{
        const data=await jsonChat(text);
        fullText=data.answer||'';sources=data.sources||[];searchOk=data.search_success!==false;
      }catch(e2){
        hideStatus(statusEl);
        el.classList.add('error');
        body.textContent=friendlyError(e2);
        busy=false;send.disabled=false;messages.scrollTop=messages.scrollHeight;input.focus();
        return;
      }
    }
  }
  hideStatus(statusEl);
  renderMarkdown(body,fullText||'No answer returned.');
  if(!searchOk)showSearchWarning(body);
  history.push({role:'user',content:text},{role:'assistant',content:fullText});history=history.slice(-12);
  addSpeakButton(body,fullText||'');
  addAnswerActions(body,{question:text,answer:fullText,sources:sources||[]});
  renderSources(body,sources);
  saveToHistory({q:text,a:fullText,sources:sources||[],t:Date.now()});
  busy=false;send.disabled=false;messages.scrollTop=messages.scrollHeight;input.focus();
}

send.addEventListener('click',()=>submit());input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit()}});document.querySelectorAll('.prompt').forEach(b=>b.addEventListener('click',()=>submit(b.dataset.prompt)));

$('#clear').addEventListener('click',()=>{history=[];if('speechSynthesis'in window)speechSynthesis.cancel();messages.innerHTML='<div class="welcome"><div class="welcome-icon">✦</div><h2>Namaste! How can I help?</h2><p>Ask me about a government scheme, a form, required documents, or where to apply. I will search and share links when available.</p></div>'});

const mic=$('#mic');if('webkitSpeechRecognition'in window||'SpeechRecognition'in window){const R=window.SpeechRecognition||window.webkitSpeechRecognition;recognition=new R();recognition.interimResults=false;recognition.continuous=false;recognition.onresult=e=>{input.value=e.results[0][0].transcript;input.focus()};recognition.onerror=e=>{mic.classList.remove('active');addBubble('assistant','Voice input error: '+(e.error||'please try again or type your question.'))};recognition.onend=()=>mic.classList.remove('active');mic.addEventListener('click',()=>{if(mic.classList.contains('active')){recognition.stop();return}recognition.lang=languageCodes[lang.value]||'en-IN';try{recognition.start();mic.classList.add('active')}catch{addBubble('assistant','Microphone is already active.')}})}else mic.addEventListener('click',()=>addBubble('assistant','Voice input is not supported by this browser. Please type your question.'));

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;const b=$('#install');if(b){b.hidden=false;b.onclick=async()=>{installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;b.hidden=true}}});window.addEventListener('appinstalled',()=>{const b=$('#install');if(b)b.hidden=true;installPrompt=null});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ------------------------------------------------------------------ */
/*  Answer actions: Save, WhatsApp share, Download, Print, Copy,     */
/*  Make checklist. All real — they act on the answer just shown.    */
/* ------------------------------------------------------------------ */

function loadJson(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{return fallback}}
function saveJson(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}

function isSaved(question){return loadJson('fs-saved',[]).some(s=>s.q===question)}

function addAnswerActions(body,rec){
  const row=document.createElement('div');row.className='answer-actions';
  const mk=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.addEventListener('click',()=>fn(b));row.appendChild(b);return b};
  const saveBtn=mk(isSaved(rec.question)?'✓ Saved':'☆ Save',b=>{
    let saved=loadJson('fs-saved',[]);
    if(isSaved(rec.question)){saved=saved.filter(s=>s.q!==rec.question);b.textContent='☆ Save';b.classList.remove('saved')}
    else{saved.unshift({q:rec.question,a:rec.answer,sources:rec.sources||[],t:Date.now()});saved=saved.slice(0,30);b.textContent='✓ Saved';b.classList.add('saved')}
    saveJson('fs-saved',saved);renderSaved();
  },isSaved(rec.question)?'saved':'');
  mk('↗ WhatsApp',()=>{window.open('https://wa.me/?text='+encodeURIComponent(buildShareText(rec.question,rec.answer)),'_blank')});
  mk('↓ Download',()=>{
    const blob=new Blob(['# '+rec.question+'\n\n'+rec.answer+'\n\n---\nAnswered by FormSaathi AI. Verify on the official portal before acting.\n'],{type:'text/markdown'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=downloadFilename(rec.question);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  mk('⎙ Print',()=>window.print());
  mk('⧉ Copy',async b=>{
    try{await navigator.clipboard.writeText(rec.answer);b.textContent='✓ Copied';setTimeout(()=>{b.textContent='⧉ Copy'},1500)}
    catch{const ta=document.createElement('textarea');ta.value=rec.answer;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');b.textContent='✓ Copied';setTimeout(()=>{b.textContent='⧉ Copy'},1500)}catch{}ta.remove()}
  });
  mk('☑ Checklist',()=>makeChecklistFromAnswer(rec.answer));
  body.after(row);
}

/* ------------------------------------------------------------------ */
/*  Recent questions + saved answers (browser only, max 30 each).     */
/* ------------------------------------------------------------------ */

function restoreConversation(item){
  resetWelcome();
  messages.innerHTML='';
  addBubble('user',item.q);
  const {body}=addAssistantBubble();
  renderMarkdown(body,item.a||'');
  addSpeakButton(body,item.a||'');
  addAnswerActions(body,{question:item.q,answer:item.a||'',sources:item.sources||[]});
  renderSources(body,item.sources||[]);
  history.push({role:'user',content:item.q},{role:'assistant',content:item.a||''});history=history.slice(-12);
  document.getElementById('chat').scrollIntoView({behavior:'smooth',block:'start'});
  messages.scrollTop=messages.scrollHeight;
}

function renderList(listEl,emptyEl,items,onOpen,onDelete){
  listEl.innerHTML='';
  emptyEl.style.display=items.length?'none':'block';
  items.forEach(item=>{
    const li=document.createElement('li');
    const open=document.createElement('button');open.type='button';open.className='item';open.textContent=item.q;open.title=item.q;
    open.addEventListener('click',()=>onOpen(item));
    const del=document.createElement('button');del.type='button';del.className='del';del.textContent='×';del.title='Remove';del.setAttribute('aria-label','Remove');
    del.addEventListener('click',()=>onDelete(item));
    li.append(open,del);listEl.appendChild(li);
  });
}

function renderHistory(){
  const items=loadJson('fs-history',[]);
  renderList($('#history-list'),$('#history-empty'),items,restoreConversation,item=>{
    saveJson('fs-history',loadJson('fs-history',[]).filter(x=>x.q!==item.q||x.t!==item.t));renderHistory();
  });
}

function renderSaved(){
  const items=loadJson('fs-saved',[]);
  renderList($('#saved-list'),$('#saved-empty'),items,restoreConversation,item=>{
    saveJson('fs-saved',loadJson('fs-saved',[]).filter(x=>x.q!==item.q||x.t!==item.t));renderSaved();
  });
}

function saveToHistory(item){
  const items=loadJson('fs-history',[]).filter(x=>x.q!==item.q);
  items.unshift(item);saveJson('fs-history',items.slice(0,30));renderHistory();
}

$('#clear-history').addEventListener('click',()=>{saveJson('fs-history',[]);renderHistory()});
$('#clear-saved').addEventListener('click',()=>{saveJson('fs-saved',[]);renderSaved()});
renderHistory();renderSaved();

/* Popular-question chips. */
document.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>submit(b.dataset.q)));

/* ------------------------------------------------------------------ */
/*  Document checklists: built-in procedures + from any answer.       */
/* ------------------------------------------------------------------ */

const checklistBox=$('#checklist-box'),checklistEmpty=$('#checklist-empty'),procedureSelect=$('#procedure-select');

function renderChecklist(key,title,items){
  checklistBox.innerHTML='';
  checklistEmpty.style.display=items.length?'none':'block';
  const oldTitle=document.querySelector('#checklist-card .checklist-title');
  if(oldTitle)oldTitle.remove();
  if(title){
    const head=document.createElement('p');
    head.className='toolcard-sub checklist-title';
    head.textContent=title;
    checklistBox.before(head);
  }
  const done=loadJson('fs-checklist-'+key,[]);
  items.forEach((item,i)=>{
    const li=document.createElement('li');
    const cb=document.createElement('input');cb.type='checkbox';cb.id='chk-'+key+'-'+i;cb.checked=done.includes(i);
    if(cb.checked)li.classList.add('done');
    const label=document.createElement('label');label.setAttribute('for',cb.id);label.textContent=item;
    cb.addEventListener('change',()=>{
      let d=loadJson('fs-checklist-'+key,[]);
      if(cb.checked){if(!d.includes(i))d.push(i);li.classList.add('done')}
      else{d=d.filter(x=>x!==i);li.classList.remove('done')}
      saveJson('fs-checklist-'+key,d);
    });
    li.append(cb,label);checklistBox.appendChild(li);
  });
}

function makeChecklistFromAnswer(answer){
  const items=extractChecklist(answer);
  if(!items.length){alert('No checklist items found in this answer.');return}
  let opt=procedureSelect.querySelector('option[value="custom"]');
  if(!opt){opt=document.createElement('option');opt.value='custom';opt.textContent='From my last answer';procedureSelect.appendChild(opt)}
  procedureSelect.value='custom';
  saveJson('fs-checklist-custom-items',items);
  renderChecklist('custom','Checklist from the last answer:',items);
  document.getElementById('checklist-card').scrollIntoView({behavior:'smooth',block:'center'});
}

procedureSelect.addEventListener('change',()=>{
  const v=procedureSelect.value;
  if(!v){checklistBox.innerHTML='';checklistEmpty.style.display='block';return}
  if(v==='custom'){renderChecklist('custom','Checklist from the last answer:',loadJson('fs-checklist-custom-items',[]));return}
  const proc=PROCEDURE_DOCS[v];
  if(proc)renderChecklist(v,'Documents commonly needed for '+proc.title+':',proc.items);
});

/* ------------------------------------------------------------------ */
/*  Eligibility helper.                                               */
/* ------------------------------------------------------------------ */

$('#elig-form').addEventListener('submit',e=>{
  e.preventDefault();
  const a={age:$('#elig-age').value,work:$('#elig-work').value,income:$('#elig-income').value,land:$('#elig-land').value,house:$('#elig-house').value,girl:$('#elig-girl').value};
  const results=matchEligibility(a);
  const box=$('#elig-results');box.innerHTML='';box.hidden=false;
  results.forEach(r=>{
    const card=document.createElement('div');card.className='elig-card';
    const badge=document.createElement('span');badge.className='elig-badge '+r.status;
    badge.textContent=r.status==='likely'?'Likely match':r.status==='maybe'?'Maybe':'Unlikely';
    const h=document.createElement('h3');h.textContent=r.name;
    const p=document.createElement('p');p.textContent=r.reason;
    card.append(badge,h,p);box.appendChild(card);
  });
  box.scrollIntoView({behavior:'smooth',block:'nearest'});
});

/* Node test export (harmless in the browser: module is undefined). */
if(typeof module!=='undefined'&&module.exports){module.exports={matchEligibility,extractChecklist,buildShareText,downloadFilename,PROCEDURE_DOCS,renderMarkdown}}
