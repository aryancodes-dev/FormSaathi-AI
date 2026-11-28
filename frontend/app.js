const $=s=>document.querySelector(s), chat=$("#chat"), welcome=$("#welcome"), form=$("#form"), input=$("#message"), mic=$("#mic"), status=$("#voiceStatus");
let history=[], listening=false, recognition=null, lastReply="";
const languageMap={en:"en-IN",hi:"hi-IN",bn:"bn-IN"};
function showChat(){welcome.style.display="none";chat.style.display="block";}
function addMessage(text,who="assistant",checklist=null){
 const row=document.createElement("div");row.className="message "+who;
 if(who==="assistant"){const av=document.createElement("div");av.className="avatar";av.textContent="F";row.append(av);}
 const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
 if(checklist){const ul=document.createElement("ul");checklist.forEach(x=>{const li=document.createElement("li");li.textContent=x;ul.append(li)});bubble.append(ul);}
 if(who==="assistant"){const actions=document.createElement("div");actions.className="actions";const speak=document.createElement("button");speak.className="action";speak.textContent="▶ Listen";speak.onclick=()=>speakText(text);const copy=document.createElement("button");copy.className="action";copy.textContent="Copy";copy.onclick=async()=>{await navigator.clipboard?.writeText(text);copy.textContent="Copied"};actions.append(speak,copy);bubble.append(actions);}
 row.append(bubble);chat.append(row);chat.scrollTop=chat.scrollHeight;
}
function speakText(text){if(!("speechSynthesis" in window)){status.textContent="Speech playback is not supported in this browser.";return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=languageMap[$("#language").value]||"en-IN";speechSynthesis.speak(u);}
async function send(text){text=text.trim();if(!text)return;showChat();addMessage(text,"user");input.value="";input.style.height="auto";history.push({role:"user",content:text});
 const wait=document.createElement("div");wait.className="message";wait.innerHTML='<div class="avatar">F</div><div class="bubble typing">FormSaathi is thinking…</div>';chat.append(wait);
 try{const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,language:$("#language").value,history})});if(!r.ok)throw Error("API unavailable");const data=await r.json();wait.remove();lastReply=data.reply;addMessage(data.reply,"assistant",data.checklist);history.push({role:"assistant",content:data.reply});}
 catch(e){wait.remove();const fallback="I can help break this into simple steps. Please tell me the service or scheme and your state. I’ll explain what to check, but verify final requirements with an official source.";lastReply=fallback;addMessage(fallback,"assistant");}
}
form.addEventListener("submit",e=>{e.preventDefault();send(input.value)});
input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,110)+"px"});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>send(b.dataset.prompt)));
$("#newChat").onclick=()=>{chat.innerHTML="";history=[];chat.style.display="none";welcome.style.display="block";status.textContent="Try speaking or typing below. Voice features depend on browser support.";};
$("#language").onchange=()=>{if(recognition){try{recognition.lang=languageMap[$("#language").value]}catch(e){}}};
$("#menuBtn").onclick=()=>$(".sidebar").classList.toggle("open");
mic.onclick=()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){status.textContent="Voice input is unavailable here. Please type, or open this prototype in Chrome.";return;}
 if(listening&&recognition){recognition.stop();return;}
 recognition=new SR();recognition.lang=languageMap[$("#language").value]||"en-IN";recognition.interimResults=true;recognition.continuous=false;
 let finalText="";
 recognition.onstart=()=>{listening=true;mic.classList.add("listening");status.textContent="Listening… speak now";};
 recognition.onresult=e=>{let interim="";for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)finalText+=e.results[i][0].transcript;else interim+=e.results[i][0].transcript;}input.value=finalText||interim;};
 recognition.onerror=e=>{status.textContent=e.error==="not-allowed"?"Microphone permission denied. You can type instead.":"I couldn't hear clearly. Try again or type your question.";};
 recognition.onend=()=>{listening=false;mic.classList.remove("listening");if(finalText.trim()){input.value=finalText;send(finalText);}else if(input.value.trim()){status.textContent="Review what was heard, then press send."; }else status.textContent="Didn't catch that. Please try again or type.";};
 recognition.start();
};
