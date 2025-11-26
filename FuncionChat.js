// FuncionChat.js (corregido y mejorado)
// Selectores rápidos
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// Avatares disponibles
const defaultAvatars = [
  "https://img.freepik.com/vector-gratis/ilustracion-joven-sonriente_1308-174669.jpg",
  "https://i.pinimg.com/474x/55/1f/ff/551fff636303fb8a696c213736ddc09e.jpg",
  "https://img.freepik.com/vector-premium/avatar-mujer-sonriente_937492-6135.jpg",
  "https://img.freepik.com/vector-premium/emo-anime-gamer-chica-dibujos-animados-juego-mascota-logo-vector_162048-469.jpg",
  "https://us.123rf.com/450wm/stockgiu/stockgiu1807/stockgiu180799655/105879808-perfil-de-hombre-sonriente-en-dise%C3%B1o-gr%C3%A1fico-de-ilustraci%C3%B3n-de-vector-de-icono-redondo.jpg?ver=6",
  "https://img.freepik.com/foto-gratis/mujer-cabello-largo-marron_1308-179038.jpg?semt=ais_hybrid&w=740&q=80"
];

// Estado
let state = {
  users: [],
  messages: [], // { id, userId, text, time, attachment }
  settings: { theme: "dark", mode: "veridico", activeUserId: null }
};

// Localstorage
function saveState(){ localStorage.setItem("cgpt_proto", JSON.stringify(state)); }
function loadState(){ const d = localStorage.getItem("cgpt_proto"); if(d) state = JSON.parse(d); }
loadState();

// Helpers
function genId(){ return "id_" + Math.random().toString(36).slice(2); }
function timeNow(){ return new Date().toISOString(); }
function findUser(id){ return state.users.find(u => u.id === id); }
function escapeHtml(t){ return String(t || "").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

// DOM refs
const avatarRow = $("#avatarRow");
const participantsEl = $("#participants");
const activeUserEl = $("#activeUser");
const chatArea = $("#chatArea");
const messageInput = $("#messageInput");
const attachImage = $("#attachImage");
const searchInput = $("#searchInput");
const usernameInput = $("#usernameInput");
const newUserName = $("#newUserName");

// If no users create initial
if(state.users.length === 0){
  const me = { id: genId(), name: "Brandon", avatar: defaultAvatars[0], role: "owner" };
  state.users.push(me);
  state.settings.activeUserId = me.id;
  saveState();
}

// Pick an unused avatar (or fallback)
function pickUniqueAvatar(){
  const used = new Set(state.users.map(u=>u.avatar));
  for(const a of defaultAvatars){
    if(!used.has(a)) return a;
  }
  return defaultAvatars[state.users.length % defaultAvatars.length];
}

// Render avatars clickable (select avatar for active user)
function renderAvatars(){
  avatarRow.innerHTML = "";
  defaultAvatars.forEach(src=>{
    const d = document.createElement("div");
    d.className = "avatar";
    d.innerHTML = `<img src="${src}" alt="avatar">`;
    d.onclick = ()=>{
      const u = findUser(state.settings.activeUserId);
      if(u){ u.avatar = src; saveState(); renderAll(); }
    };
    avatarRow.appendChild(d);
  });
}

// Render participants list and active select
function renderParticipants(){
  participantsEl.innerHTML = "";
  activeUserEl.innerHTML = "";

  state.users.forEach(u=>{
    const li = document.createElement("li");
    li.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center">
        <img src="${u.avatar}" width="34" style="border-radius:8px">
        <div style="line-height:1">
          <strong>${escapeHtml(u.name)}</strong><br><small style="color:var(--muted)">${escapeHtml(u.role)}</small>
        </div>
      </div>
      <div>
        <button class="btn small" onclick="removeUser('${u.id}')">X</button>
      </div>`;
    participantsEl.appendChild(li);

    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name;
    activeUserEl.appendChild(opt);
  });

  activeUserEl.value = state.settings.activeUserId;
}

// Remove user
window.removeUser = function(id){
  if(state.users.length === 1){ alert("Debe quedar al menos 1 usuario."); return; }
  state.users = state.users.filter(u=>u.id !== id);
  if(state.settings.activeUserId === id) state.settings.activeUserId = state.users[0].id;
  saveState(); renderAll();
};

// Render messages for active user (conversation "limpia" al cambiar)
function renderMessages(filter=""){
  chatArea.innerHTML = "";
  const activeId = state.settings.activeUserId;
  const f = filter.toLowerCase();

  // show only messages where userId === activeId
  state.messages
    .filter(m => m.userId === activeId)
    .filter(m => m.text.toLowerCase().includes(f))
    .forEach(m=>{
      const u = findUser(m.userId) || { name: "ChatGPT", avatar: defaultAvatars[0] };
      const div = document.createElement("div");
      div.className = "msg " + (m.userId ? "user" : "bot");
      div.innerHTML = `
        <div class="meta">
          <img src="${u.avatar}" width="24" style="border-radius:6px">
          <b>${escapeHtml(u.name)}</b> · <small>${new Date(m.time).toLocaleString()}</small>
        </div>
        <div class="body">${escapeHtml(m.text)}</div>
      `;
      if(m.attachment) div.innerHTML += `<img src="${m.attachment}" class="attachment">`;
      chatArea.appendChild(div);
    });

  chatArea.scrollTop = chatArea.scrollHeight;
}

// Render all
function renderAll(){ renderAvatars(); renderParticipants(); renderMessages(searchInput.value); }
renderAll();

// EVENTS

// add user — give unique avatar
$("#addUserBtn").onclick = ()=>{
  let name = (newUserName.value||"").trim();
  if(!name) name = "Invitado " + (state.users.length + 1);
  const avatar = pickUniqueAvatar();
  const u = { id: genId(), name, avatar, role: "member" };
  state.users.push(u);
  newUserName.value = ""; // limpiar input
  // set new user as active immediately
  state.settings.activeUserId = u.id;
  saveState(); renderAll();
};

// when select active user changes -> set activeId AND render only that user's conversation
activeUserEl.onchange = ()=>{
  state.settings.activeUserId = activeUserEl.value;
  saveState();
  renderAll();
};

// change name for active user -> clear input after save
$("#changeNameBtn").onclick = ()=>{
  const u = findUser(state.settings.activeUserId);
  const name = (usernameInput.value||"").trim();
  if(name && u){
    u.name = name;
    usernameInput.value = ""; // limpiar al guardar
    saveState(); renderAll();
  } else {
    usernameInput.value = "";
  }
};

// search
searchInput.oninput = ()=> renderMessages(searchInput.value);

// mode radios
$$("input[name='mode']").forEach(r=> r.onchange = ()=>{
  state.settings.mode = r.value; saveState();
});

// send message
$("#sendBtn").onclick = ()=> sendMessage();
messageInput.addEventListener("keydown", e=>{
  if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); sendMessage(); }
});

function sendMessage(){
  const txt = (messageInput.value||"").trim();
  const file = attachImage.files[0];
  if(!txt && !file) return;

  const uid = state.settings.activeUserId;
  if(file){
    const reader = new FileReader();
    reader.onload = e=>{
      pushUserMessage(txt || `Archivo: ${file.name}`, e.target.result, uid);
    };
    reader.readAsDataURL(file);
  } else {
    pushUserMessage(txt, null, uid);
  }
}

function pushUserMessage(text, img, uid){
  // user message
  state.messages.push({
    id: genId(),
    userId: uid,
    text: text || "",
    time: timeNow(),
    attachment: img
  });

  // bot reply associated to same user (so switching profiles shows separate conversations)
  const bot = simulateBot(text || "");
  bot.userId = uid;
  state.messages.push(bot);

  messageInput.value = "";
  attachImage.value = "";
  saveState();
  renderAll();
}

// simulate bot: returns message object (userId set by caller)
function simulateBot(text){
  let base = "";
  const mode = state.settings.mode;
  if(mode === "veridico") base = "🔎 Respuesta formal basada en datos:\n\n";
  else if(mode === "creativo") base = "✨ Respuesta creativa e imaginativa:\n\n";
  else base = "🔍 Respuesta analítica con un toque creativo:\n\n";

  return { id: genId(), userId: null, text: base + generarRespuesta(text), time: timeNow(), attachment: null };
}

function generarRespuesta(msg){ return `Basado en: "${msg}", aquí tienes una explicación adaptada a tu modo actual.`; }

// export TXT
$("#exportTxt").onclick = ()=>{
  const activeId = state.settings.activeUserId;
  const content = state.messages.filter(m=>m.userId===activeId).map(m=>{
    const u = findUser(m.userId) || { name: "ChatGPT" };
    return `[${new Date(m.time).toLocaleString()}] ${u.name}: ${m.text}`;
  }).join("\n\n");
  const blob = new Blob([content],{type:"text/plain"}), url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "conversacion.txt"; a.click();
  URL.revokeObjectURL(url);
};

// export PDF (simple)
$("#exportPdf").onclick = ()=>{
  const activeId = state.settings.activeUserId;
  const w = window.open("","_blank");
  w.document.write(`<pre>${state.messages.filter(m=>m.userId===activeId).map(m=>`[${new Date(m.time).toLocaleString()}] ${(findUser(m.userId)||{name:"ChatGPT"}).name}: ${m.text}`).join("\n\n")}</pre>`);
  w.document.close();
  setTimeout(()=> w.print(), 400);
};

// clear storage
$("#clearStorage").onclick = ()=>{ if(confirm("¿Eliminar todos los datos guardados?")){ localStorage.removeItem("cgpt_proto"); location.reload(); } };

// IMAGE EDITOR
const uploader = $("#imgUploader");
const canvas = $("#editorCanvas");
const ctx = canvas.getContext("2d");
let originalImage = null;

uploader.onchange = ()=>{
  const file = uploader.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = e=>{
    const img = new Image();
    img.onload = ()=>{
      canvas.width = 300; canvas.height = img.height * (300/img.width);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      originalImage = ctx.getImageData(0,0,canvas.width,canvas.height);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

$("#grayscaleBtn").onclick = ()=> applyFilter(px=>{ const v=(px.r+px.g+px.b)/3; px.r=px.g=px.b=v; });
$("#invertBtn").onclick = ()=> applyFilter(px=>{ px.r=255-px.r; px.g=255-px.g; px.b=255-px.b; });
$("#blurBtn").onclick = ()=> simpleBlur();
$("#resetImgBtn").onclick = ()=>{ if(originalImage) ctx.putImageData(originalImage,0,0); };

function applyFilter(change){
  if(!canvas.width) return;
  const img = ctx.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<img.data.length;i+=4){
    const px = { r:img.data[i], g:img.data[i+1], b:img.data[i+2], a:img.data[i+3] };
    change(px);
    img.data[i]=px.r; img.data[i+1]=px.g; img.data[i+2]=px.b; img.data[i+3]=px.a;
  }
  ctx.putImageData(img,0,0);
}
function simpleBlur(){
  const tmp = document.createElement("canvas");
  tmp.width = canvas.width/7; tmp.height = canvas.height/7;
  tmp.getContext("2d").drawImage(canvas,0,0,tmp.width,tmp.height);
  ctx.drawImage(tmp,0,0,canvas.width,canvas.height);
}

// initial render
renderAll();
