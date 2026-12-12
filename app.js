const $ = (id) => document.getElementById(id);
const CHAT_KEY = "riko_chat_v1", NOTES_KEY = "riko_notes_v1";
let deferredInstall = null;
let chat = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]");
let notes = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]");

function save(){ localStorage.setItem(CHAT_KEY, JSON.stringify(chat)); localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); }
function addMessage(who, text){
  chat.push({who,text,at:Date.now()}); save(); renderChat();
}
function renderChat(){
  const box=$("messages"); box.innerHTML="";
  const shown=chat.slice(-60);
  if(!shown.length){box.innerHTML='<div class="message riko"><div class="avatar">R</div><div class="bubble"><b>Riko</b><p>I'm here. What's on your mind?</p></div></div>';return;}
  shown.forEach(m=>{
    const row=document.createElement("div"); row.className="message "+(m.who==="You"?"user":"riko");
    const avatar=document.createElement("div"); avatar.className="avatar"; avatar.textContent=m.who==="You"?"Y":"R";
    const bubble=document.createElement("div"); bubble.className="bubble";
    const name=document.createElement("b"); name.textContent=m.who;
    const p=document.createElement("p"); p.textContent=m.text;
    bubble.append(name,p); row.append(avatar,bubble); box.append(row);
  });
  box.scrollTop=box.scrollHeight;
}
function renderNotes(){
  $("memoryCount").textContent=notes.length+" saved note"+(notes.length===1?"":"s");
  const box=$("notes"); box.innerHTML="";
  if(!notes.length){box.innerHTML='<p class="empty">No notes saved yet. Tell Riko: “remember that …”</p>';return;}
  notes.forEach((n,i)=>{
    const row=document.createElement("div");row.className="note";
    const span=document.createElement("span");span.textContent=n;
    const del=document.createElement("button");del.textContent="DELETE";del.onclick=()=>{notes.splice(i,1);save();renderNotes();};
    row.append(span,del);box.append(row);
  });
}
function reply(input){
  const s=input.trim(), low=s.toLowerCase();
  if(!s)return;
  addMessage("You",s);
  let answer="";
  if(low.startsWith("remember that ")||low.startsWith("remember ")){
    const note=s.replace(/^remember( that)?\s*/i,"").trim();
    if(note){notes.push(note);save();renderNotes();answer="Saved on this device. You can ask me to recall your saved notes anytime.";}
    else answer="Tell me what you'd like me to remember.";
  } else if(low.includes("what do you remember")||low.includes("show my notes")||low.includes("my memory")){
    answer=notes.length?"Here's what I've saved:\n"+notes.map((n,i)=>(i+1)+". "+n).join("\n"):"I haven't saved any notes yet.";
  } else if(low.includes("hello")||low.includes("hi riko")||low==="yo riko"){
    answer="Yo! I'm here. Still early days, but my local dashboard and memory are working.";
  } else if(low.includes("email")){
    answer="Email connection is not installed yet. It's on our roadmap. We'll connect it securely and require approval before sending messages.";
  } else if(low.includes("trade")||low.includes("gbpusd")||low.includes("eurusd")||low.includes("crt")){
    answer="Trading intelligence isn't connected yet. Next we'll build the signal engine and connect a reliable live data source. I won't invent live setups.";
  } else if(low.includes("offline")){
    answer="This dashboard shell works offline after its files have been cached. Live email, messaging and market feeds will need internet.";
  } else if(low.includes("help")||low.includes("what can you do")){
    answer="For now I can chat with simple built-in responses and save notes locally. Try: “Remember that my trading session is London” or “Show my notes”.";
  } else {
    answer="I can store notes and handle a few basic commands right now, but I don't have a full AI model connected yet. That's our next major upgrade.";
  }
  setTimeout(()=>addMessage("Riko",answer),220);
  if("speechSynthesis" in window && window.rikoSpeakEnabled){const u=new SpeechSynthesisUtterance(answer);u.rate=1;window.speechSynthesis.speak(u);}
}
$("chatForm").addEventListener("submit",e=>{e.preventDefault();const v=$("userInput").value;$("userInput").value="";reply(v);});
$("clearChat").onclick=()=>{if(confirm("Clear this conversation from this device?")){chat=[];save();renderChat();}};
$("addNote").onclick=()=>{const n=prompt("What should Riko remember?");if(n&&n.trim()){notes.push(n.trim());save();renderNotes();}};
function updateNetwork(){
  const online=navigator.onLine;
  $("connection").textContent=online?"ONLINE • LOCAL READY":"OFFLINE • LOCAL MODE";
  $("networkText").textContent=online?"Internet connection available":"No internet connection";
  $("networkTag").textContent=online?"CONNECTED":"OFFLINE";
}
window.addEventListener("online",updateNetwork);window.addEventListener("offline",updateNetwork);
$("startVoice").onclick=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$("voiceStatus").textContent="Speech recognition isn't supported by this browser. You can still type messages.";return;}
  const rec=new SR();rec.lang="en-NG";rec.interimResults=false;rec.maxAlternatives=1;
  $("voiceStatus").textContent="Listening…";
  rec.onresult=e=>{const heard=e.results[0][0].transcript;$("userInput").value=heard;reply(heard);$("userInput").value="";$("voiceStatus").textContent='Heard: "'+heard+'"';};
  rec.onerror=()=>{$("voiceStatus").textContent="Couldn't hear that. Check microphone permission or type instead.";};
  rec.onend=()=>{if($("voiceStatus").textContent==="Listening…")$("voiceStatus").textContent="Voice session ended.";};
  rec.start();
};
window.rikoSpeakEnabled=true;
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false;});
$("installBtn").onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true;};
renderChat();renderNotes();updateNetwork();
