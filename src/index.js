// Vault Wendi — prototipe password manager zero-knowledge.
// Enkripsi hanya di browser. Server hanya menyimpan ciphertext + hash auth.
const HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vault Wendi</title>
<meta name="theme-color" content="#0f172a">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px;background:#0f172a;color:#e2e8f0}
input,textarea,button,select{width:100%;padding:10px;margin:6px 0;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;box-sizing:border-box}
button{background:#0b6e2f;border:0;font-weight:600;cursor:pointer}.warn{background:#7f1d1d;padding:12px;border-radius:8px}
.card{background:#1e293b;padding:12px;border-radius:8px;margin:8px 0}.row{display:flex;gap:8px}.row button{width:auto;flex:1}
.badge{display:inline-block;background:#334155;border-radius:999px;padding:1px 8px;font-size:12px;margin-left:6px}
small{color:#94a3b8}</style></head><body>
<h1>🔐 Vault Wendi</h1>
<p class="warn"><b>Peringatan:</b> kata sandi utama tidak pernah dikirim ke server dan tidak bisa direset.
Kalau kata sandi utama hilang, vault hilang selamanya.</p>
<div id="auth">
<input id="email" type="email" placeholder="Email" autocomplete="username">
<input id="pw" type="password" placeholder="Kata sandi utama" autocomplete="current-password">
<div class="row"><button onclick="login()">Masuk</button><button onclick="register()">Daftar</button></div>
<p id="msg"></p></div>
<div id="app" style="display:none">
<div class="row"><button onclick="editId=null;applyTemplate();showForm()">+ Tambah item</button><button onclick="logout()">Keluar</button></div>
<div id="form" style="display:none">
<select id="f-type" onchange="applyTemplate()">
<option value="login">Template: Login / kata sandi</option>
<option value="api_key">Template: API key model</option>
<option value="env">Template: Variabel environment</option>
<option value="mcp">Template: Konfigurasi MCP</option>
<option value="note">Template: Catatan</option>
<option value="custom">Kosong / custom</option></select>
<input id="f-name" placeholder="Nama item (mis. Gmail / Kitani / Composio)">
<div id="f-fields"></div>
<button type="button" onclick="addFieldRow()">+ Tambah field</button>
<small>Field bebas: nama + nilai, centang rahasia agar disembunyikan dan ada tombol salin. Template hanya pintasan — semua field bisa diubah/dihapus/ditambah.</small>
<button onclick="saveItem()">Simpan (terenkripsi di browser)</button></div>
<div class="row"><input id="q" placeholder="Cari item…" oninput="renderItems()" style="flex:2">
<select id="filter-type" onchange="renderItems()" style="flex:1">
<option value="">Semua tipe</option><option value="login">Login</option>
<option value="api_key">API key model</option><option value="env">Env</option>
<option value="mcp">MCP</option><option value="note">Catatan</option><option value="custom">Custom</option></select></div>
<div id="items"></div>
<h2>Agent terhubung</h2>
<p><small>Tambah agent (Hermes/AX/dll) tanpa mengetik kata sandi utama di VM:
buat kode pairing, lalu jalankan 1 perintah installer di VM agent.
Kode berlaku <b>10 menit, sekali pakai</b>, dan setara akses penuh —
jangan bagikan. Kunci vault terenkripsi oleh kode itu; server hanya
menyimpan ciphertext. Cabut akses per agent di daftar bawah ini.</small></p>
<input id="a-name" placeholder="Nama agent (mis. Hermes vm-17-2)">
<button onclick="createPairing()">Tambah Agent</button>
<p id="a-new" style="word-break:break-all"></p>
<div id="agents"></div>
<h2>API key untuk MCP / agen</h2>
<p><small>API key hanya untuk <b>autentikasi</b> ke API. Dekripsi item tetap butuh
kata sandi utama lokal di MCP — API key saja tidak bisa membuka isi vault.
Key hanya tampil sekali; server hanya menyimpan hash-nya.</small></p>
<input id="k-name" placeholder="Nama key (mis. MCP AX)">
<button onclick="createKey()">Buat API key</button>
<p id="k-new" style="word-break:break-all"></p>
<div id="keys"></div></div>
<script>
const ITER=600000; let token=localStorage.getItem('vt')||'', key=null, editId=null, keyBitsB64=null, userEmail='';
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pw,salt,iter){
 const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,256);
 const authBase=await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']);
 const auth=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(pw),iterations:1,hash:'SHA-256'},authBase,256);
 const aes=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);
 return {authHash:b64(auth),aes,bitsB64:b64(bits)};}
async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error||r.status); return d;}
const $=id=>document.getElementById(id);
async function register(){try{const email=$('email').value.trim().toLowerCase(),pw=$('pw').value;
 if(pw.length<10) throw new Error('Kata sandi utama minimal 10 karakter');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const d=await derive(pw,salt,ITER);
 await api('/api/register',{method:'POST',body:JSON.stringify({email,salt:b64(salt),iterations:ITER,authHash:d.authHash})});
 $('msg').textContent='Terdaftar. Silakan Masuk.';}catch(e){$('msg').textContent=e.message;}}
async function login(){try{const email=$('email').value.trim().toLowerCase(),pw=$('pw').value;
 const pre=await api('/api/prelogin?email='+encodeURIComponent(email));
 const d=await derive(pw,unb64(pre.salt),pre.iterations);
 const r=await api('/api/login',{method:'POST',body:JSON.stringify({email,authHash:d.authHash})});
 token=r.token; localStorage.setItem('vt',token); key=d.aes; keyBitsB64=d.bitsB64; userEmail=email;
 $('auth').style.display='none'; $('app').style.display='block'; loadItems(); loadKeys(); loadAgents();
}catch(e){$('msg').textContent='Gagal masuk: '+e.message;}}
function logout(){token='';key=null;localStorage.removeItem('vt');location.reload();}
function showForm(){$('form').style.display='block';}
const TYPE_LABEL={login:'Login',api_key:'API key',env:'Env',mcp:'MCP',note:'Catatan',custom:'Custom'};
const TEMPLATES={
 login:[['Username','',0],['Kata sandi','',1],['Catatan','',0]],
 api_key:[['Provider','',0],['Base URL','',0],['Model','',0],['API Key','',1],['Catatan','',0]],
 env:[['Nama Variabel','',0],['Nilai','',1],['Catatan','',0]],
 mcp:[['URL','',0],['Transport','streamable-http',0],['Header Auth','',0],['Key','',1],['Perintah Stdio','',0],['Catatan','',0]],
 note:[['Catatan','',0]],
 custom:[]};
let allItems=[];
// Normalisasi: item lama {username,password,notes} (tanpa type/fields)
// dipetakan ke daftar field; item baru menyimpan fields apa adanya.
function normFields(o){
 if(Array.isArray(o.fields)) return o.fields.map(f=>({label:String(f.label||''),value:String(f.value??''),secret:!!f.secret}));
 const out=[];const push=(label,value,secret)=>{if(value)out.push({label,value:String(value),secret:!!secret});};
 push('Username',o.username);push('Kata sandi',o.password,1);
 push('Provider',o.provider);push('Base URL',o.base_url);push('Model',o.model);
 push('API Key',o.api_key,1);push('Nama Variabel',o.env_name);push('Nilai',o.value,1);
 push('URL',o.url);push('Transport',o.transport);push('Header Auth',o.auth_header);
 push('Perintah Stdio',o.command);push('Catatan',o.notes);
 return out;}
function itemType(o){return TYPE_LABEL[o.type]?o.type:'login';}
function addFieldRow(label='',value='',secret=false){
 const row=document.createElement('div');row.className='row';row.style.alignItems='center';
 row.innerHTML='<input class="fl" placeholder="Nama field" style="flex:1">'+
  '<input class="fv" placeholder="Nilai" style="flex:2">'+
  '<label style="white-space:nowrap"><input type="checkbox" class="fs" style="width:auto"> rahasia</label>'+
  '<button type="button" style="flex:0">✕</button>';
 row.querySelector('.fl').value=label;row.querySelector('.fv').value=value;
 row.querySelector('.fs').checked=!!secret;
 row.querySelector('button').onclick=()=>row.remove();
 $('f-fields').appendChild(row);}
function applyTemplate(){const t=$('f-type').value;$('f-fields').innerHTML='';
 (TEMPLATES[t]||[]).forEach(([l,v,sec])=>addFieldRow(l,v,sec));}
async function encryptItem(obj){const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)));
 return {iv:b64(iv),ciphertext:b64(ct)};}
async function decryptItem(it){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(it.iv)},key,unb64(it.ciphertext));
 return JSON.parse(dec.decode(pt));}
async function saveItem(){
 const fields=[...document.querySelectorAll('#f-fields .row')].map(r=>({
  label:r.querySelector('.fl').value.trim(),value:r.querySelector('.fv').value,
  secret:r.querySelector('.fs').checked})).filter(f=>f.label);
 const obj={type:$('f-type').value,name:$('f-name').value,fields};
 const e=await encryptItem(obj);
 if(editId) await api('/api/items/'+editId,{method:'PUT',body:JSON.stringify(e)});
 else await api('/api/items',{method:'POST',body:JSON.stringify(e)});
 editId=null;$('form').style.display='none';loadItems();}
function fillForm(o){$('f-type').value=itemType(o);$('f-name').value=o.name||'';
 $('f-fields').innerHTML='';
 normFields(o).forEach(f=>addFieldRow(f.label,f.value,f.secret));showForm();}
async function loadItems(){const {items}=await api('/api/items');allItems=[];
 for(const it of items){let o;try{o=await decryptItem(it);}catch{o={name:'(tidak bisa didekripsi)'};}
  allItems.push({id:it.id,obj:o});}
 renderItems();}
function renderItems(){const box=$('items');box.innerHTML='';
 const q=($('q').value||'').toLowerCase(),ft=$('filter-type').value;
 for(const {id,obj:o} of allItems){const t=itemType(o),fields=normFields(o);
  if(ft&&t!==ft) continue;
  const hay=((o.name||'')+' '+fields.filter(f=>!f.secret).map(f=>f.label+' '+f.value).join(' ')).toLowerCase();
  if(q&&!hay.includes(q)) continue;
  const div=document.createElement('div');div.className='card';
  div.innerHTML='<b></b><span class="badge"></span><div class="flist"></div>'+
   '<div class="row"><button>Ubah</button><button>Hapus</button></div>';
  div.querySelector('b').textContent=o.name||'';
  div.querySelector('.badge').textContent=TYPE_LABEL[t];
  const list=div.querySelector('.flist');
  for(const f of fields){const line=document.createElement('div');
   const lab=document.createElement('small');lab.textContent=f.label+': ';
   const val=document.createElement('span');val.style.wordBreak='break-all';
   val.textContent=f.secret?'••••••••':f.value;
   line.append(lab,val);
   if(f.value){const b=document.createElement('button');b.textContent='Salin';
    b.style.cssText='width:auto;padding:2px 10px;margin-left:8px';
    b.onclick=()=>navigator.clipboard.writeText(f.value);line.appendChild(b);}
   list.appendChild(line);}
  const [u,d]=div.querySelectorAll('.row button');
  u.onclick=()=>{editId=id;fillForm(o);};
  d.onclick=async()=>{if(confirm('Hapus item ini?')){await api('/api/items/'+id,{method:'DELETE'});loadItems();}};
  box.appendChild(div);}}
async function createKey(){try{const r=await api('/api/api-keys',{method:'POST',body:JSON.stringify({name:$('k-name').value||'MCP'})});
 $('k-new').innerHTML='<b>Simpan sekarang, hanya tampil sekali:</b><br>';const s=document.createElement('span');s.textContent=r.apiKey;$('k-new').appendChild(s);
 const b=document.createElement('button');b.textContent='Salin API key';b.onclick=()=>navigator.clipboard.writeText(r.apiKey);$('k-new').appendChild(b);
 loadKeys();}catch(e){$('k-new').textContent='Gagal: '+e.message;}}
const b64url=b=>b64(b).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
async function sha256hex(bytes){const h=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function createPairing(){try{
 if(!keyBitsB64) throw new Error('masuk ulang dulu agar kunci vault tersedia');
 const secret=crypto.getRandomValues(new Uint8Array(32));
 const pairKeyRaw=await crypto.subtle.digest('SHA-256',
  new Uint8Array([...enc.encode('vault-pair-v1:'),...secret]));
 const pairKey=await crypto.subtle.importKey('raw',pairKeyRaw,'AES-GCM',false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},pairKey,
  enc.encode(JSON.stringify({keyBits:keyBitsB64,email:userEmail})));
 const r=await api('/api/pair',{method:'POST',body:JSON.stringify({
  name:$('a-name').value||'Agent',verifier:await sha256hex(secret),
  iv:b64(iv),ciphertext:b64(ct)})});
 const code=r.id+'.'+b64url(secret);
 const cmd='curl -fsSL '+location.origin+'/install.py | python3 - '+code;
 $('a-new').innerHTML='<b>Jalankan di VM agent dalam 10 menit (sekali pakai):</b><br>';
 const s=document.createElement('span');s.textContent=cmd;$('a-new').appendChild(s);
 const b=document.createElement('button');b.textContent='Salin perintah installer';
 b.onclick=()=>navigator.clipboard.writeText(cmd);$('a-new').appendChild(b);
 loadAgents();}catch(e){$('a-new').textContent='Gagal: '+e.message;}}
async function loadAgents(){try{const {agents}=await api('/api/agents');const box=$('agents');box.innerHTML='';
 for(const k of agents){const div=document.createElement('div');div.className='card';
  div.innerHTML='<b></b><span class="badge">agent</span><br><small></small><div class="row"><button>Cabut akses agent</button></div>';
  div.querySelector('b').textContent=k.name;div.querySelector('small').textContent=k.prefix+'… · terhubung '+k.created+(k.last_used?' · terakhir dipakai '+k.last_used:'');
  div.querySelector('button').onclick=async()=>{if(confirm('Cabut akses agent ini? Agent langsung ditolak server.')){await api('/api/api-keys/'+k.id,{method:'DELETE'});loadAgents();}};
  box.appendChild(div);}
 if(!agents.length) box.innerHTML='<small>Belum ada agent terhubung lewat pairing.</small>';}catch(e){}}
async function loadKeys(){try{const {keys}=await api('/api/api-keys');const box=$('keys');box.innerHTML='';
 for(const k of keys.filter(k=>k.kind!=='agent')){const div=document.createElement('div');div.className='card';
  div.innerHTML='<b></b><br><small></small><div class="row"><button>Cabut key</button></div>';
  div.querySelector('b').textContent=k.name;div.querySelector('small').textContent=k.prefix+'… · dibuat '+k.created+(k.last_used?' · terakhir dipakai '+k.last_used:'');
  div.querySelector('button').onclick=async()=>{if(confirm('Cabut API key ini? Agen yang memakainya langsung ditolak.')){await api('/api/api-keys/'+k.id,{method:'DELETE'});loadKeys();}};
  box.appendChild(div);}}catch(e){}}
</script></body></html>`;

const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
async function sha256(s){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}
const rand=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');

async function ensureSchema(db){
 await db.batch([
  db.prepare(`CREATE TABLE IF NOT EXISTS vault_users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,iterations INTEGER NOT NULL,auth_hash TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP)`),
  db.prepare(`CREATE TABLE IF NOT EXISTS vault_sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL,expires INTEGER NOT NULL)`),
  db.prepare(`CREATE TABLE IF NOT EXISTS vault_items(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,iv TEXT NOT NULL,ciphertext TEXT NOT NULL,updated TEXT DEFAULT CURRENT_TIMESTAMP)`),
  db.prepare(`CREATE TABLE IF NOT EXISTS vault_api_keys(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,name TEXT NOT NULL,key_hash TEXT UNIQUE NOT NULL,prefix TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP,last_used TEXT)`),
  db.prepare(`CREATE TABLE IF NOT EXISTS vault_pairings(id TEXT PRIMARY KEY,user_id INTEGER NOT NULL,name TEXT NOT NULL,verifier TEXT NOT NULL,iv TEXT NOT NULL,ciphertext TEXT NOT NULL,expires INTEGER NOT NULL,attempts INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP)`),
 ]);
 // Migrasi: kolom kind membedakan API key manual vs agent hasil pairing.
 const cols=await db.prepare(`PRAGMA table_info(vault_api_keys)`).all();
 if(!cols.results.some(c=>c.name==='kind'))
  await db.prepare(`ALTER TABLE vault_api_keys ADD COLUMN kind TEXT DEFAULT 'manual'`).run();}
// Autentikasi: token sesi web ATAU API key (prefix vw_).
// API key HANYA autentikasi; dekripsi tetap kata sandi utama lokal klien.
// Mengembalikan {uid, via:'session'|'apikey'} atau null.
async function authUser(req,db){
 const t=(req.headers.get('authorization')||'').replace('Bearer ','');
 if(!t) return null;
 if(t.startsWith('vw_')){
  const row=await db.prepare('SELECT id,user_id FROM vault_api_keys WHERE key_hash=?').bind(await sha256(t)).first();
  if(!row) return null;
  await db.prepare("UPDATE vault_api_keys SET last_used=CURRENT_TIMESTAMP WHERE id=?").bind(row.id).run();
  return {uid:row.user_id,via:'apikey'};}
 const row=await db.prepare('SELECT user_id,expires FROM vault_sessions WHERE token_hash=?').bind(await sha256(t)).first();
 return row && row.expires>Date.now() ? {uid:row.user_id,via:'session'} : null;}


// Favicon: perisai hijau + lubang kunci di latar navy (selaras UI).
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0f172a"/>
  <path d="M32 7 L51 14 V30 C51 43.5 42.8 52.6 32 57.5 C21.2 52.6 13 43.5 13 30 V14 Z" fill="#16a34a"/>
  <path d="M32 11.5 L47 17.3 V30 C47 40.8 40.6 48.2 32 52.6 C23.4 48.2 17 40.8 17 30 V17.3 Z" fill="#22c55e"/>
  <circle cx="32" cy="27" r="6.2" fill="#0f172a"/>
  <path d="M29.2 30.5 h5.6 L36.6 43 h-9.2 Z" fill="#0f172a"/>
</svg>`;
const ICON32_PNG_B64 = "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";
const ICON180_PNG_B64 = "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";
const MANIFEST = JSON.stringify({name:"Vault Wendi",short_name:"Vault",start_url:"/",display:"standalone",background_color:"#0f172a",theme_color:"#0f172a",icons:[{src:"/favicon.svg",sizes:"any",type:"image/svg+xml"},{src:"/apple-touch-icon.png",sizes:"180x180",type:"image/png"}]});
function pngResponse(b64){const bin=atob(b64),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);return new Response(buf,{headers:{'content-type':'image/png','cache-control':'public, max-age=86400'}});}

const INSTALL_PY_B64 = "__INSTALL_PY_B64__";
const MCP_SERVER_PY_B64 = "__MCP_SERVER_PY_B64__";

export default { async fetch(req,env){
 const url=new URL(req.url), db=env.DB;
 if(url.pathname==='/') return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8'}});
 if(url.pathname==='/favicon.svg') return new Response(FAVICON_SVG,{headers:{'content-type':'image/svg+xml','cache-control':'public, max-age=86400'}});
 if(url.pathname==='/favicon.ico'||url.pathname==='/icon-32.png') return pngResponse(ICON32_PNG_B64);
 if(url.pathname==='/apple-touch-icon.png') return pngResponse(ICON180_PNG_B64);
 if(url.pathname==='/manifest.webmanifest') return new Response(MANIFEST,{headers:{'content-type':'application/manifest+json','cache-control':'public, max-age=86400'}});
 // Installer + MCP agent: sumber disuntik deploy.py dari mcp/install.py
 // dan mcp/mcp_server.py (placeholder base64 di bawah).
 if(url.pathname==='/install.py') return new Response(atob(INSTALL_PY_B64),{headers:{'content-type':'text/x-python;charset=utf-8','cache-control':'no-store'}});
 if(url.pathname==='/mcp_server.py') return new Response(atob(MCP_SERVER_PY_B64),{headers:{'content-type':'text/x-python;charset=utf-8','cache-control':'no-store'}});
 await ensureSchema(db);
 try{
  if(url.pathname==='/api/register'&&req.method==='POST'){
   const {email,salt,iterations,authHash}=await req.json();
   if(!email||!salt||!authHash) return json({error:'data kurang'},400);
   await db.prepare('INSERT INTO vault_users(email,salt,iterations,auth_hash) VALUES(?,?,?,?)')
     .bind(email.toLowerCase(),salt,iterations||600000,await sha256(authHash)).run();
   return json({ok:true});}
  if(url.pathname==='/api/prelogin'){
   const email=(url.searchParams.get('email')||'').toLowerCase();
   const u=await db.prepare('SELECT salt,iterations FROM vault_users WHERE email=?').bind(email).first();
   if(!u) return json({error:'akun tidak ditemukan'},404);
   return json(u);}
  if(url.pathname==='/api/login'&&req.method==='POST'){
   const {email,authHash}=await req.json();
   const u=await db.prepare('SELECT id,auth_hash FROM vault_users WHERE email=?').bind((email||'').toLowerCase()).first();
   if(!u||u.auth_hash!==await sha256(authHash||'')) return json({error:'email atau kata sandi salah'},401);
   const token=rand();
   await db.prepare('INSERT INTO vault_sessions(token_hash,user_id,expires) VALUES(?,?,?)')
     .bind(await sha256(token),u.id,Date.now()+7*864e5).run();
   return json({token});}
  if(url.pathname==='/api/pair/claim'&&req.method==='POST'){
   // Klaim pairing tanpa login: bukti = SHA-256(rahasia kode). Rahasia
   // sendiri tidak pernah dikirim; blob kunci vault tetap terenkripsi
   // oleh rahasia itu, server tidak bisa membukanya. Sekali pakai:
   // baris pairing dihapus sebelum API key agent diterbitkan.
   const {id,proof}=await req.json().catch(()=>({}));
   const row=await db.prepare('SELECT * FROM vault_pairings WHERE id=?').bind(String(id||'')).first();
   if(!row) return json({error:'kode pairing tidak ditemukan / sudah dipakai'},404);
   if(row.expires<Date.now()){
    await db.prepare('DELETE FROM vault_pairings WHERE id=?').bind(row.id).run();
    return json({error:'kode pairing kedaluwarsa, buat baru di web vault'},410);}
   if(row.verifier!==String(proof||'')){
    const att=(row.attempts||0)+1;
    if(att>=5) await db.prepare('DELETE FROM vault_pairings WHERE id=?').bind(row.id).run();
    else await db.prepare('UPDATE vault_pairings SET attempts=? WHERE id=?').bind(att,row.id).run();
    return json({error:'kode pairing salah'},403);}
   await db.prepare('DELETE FROM vault_pairings WHERE id=?').bind(row.id).run();
   const apiKey='vw_'+rand();
   await db.prepare("INSERT INTO vault_api_keys(user_id,name,key_hash,prefix,kind) VALUES(?,?,?,?, 'agent')")
     .bind(row.user_id,row.name,await sha256(apiKey),apiKey.slice(0,11)).run();
   const u=await db.prepare('SELECT email FROM vault_users WHERE id=?').bind(row.user_id).first();
   return json({apiKey,name:row.name,email:u?u.email:'',iv:row.iv,ciphertext:row.ciphertext});}
  const auth=await authUser(req,db);
  if(!auth) return json({error:'belum masuk'},401);
  const uid=auth.uid;
  if(url.pathname==='/api/whoami'&&req.method==='GET'){
   // Untuk MCP ber-API-key: email+salt+iterasi agar bisa menurunkan kunci
   // lokal dari kata sandi utama tanpa login email. Salt bukan rahasia.
   const u=await db.prepare('SELECT email,salt,iterations FROM vault_users WHERE id=?').bind(uid).first();
   return json({...u,via:auth.via});}
  if(url.pathname==='/api/pair'&&req.method==='POST'){
   // Hanya sesi login web: browser mengenkripsi kunci vault dengan
   // rahasia kode pairing; server menerima ciphertext + hash verifier.
   if(auth.via!=='session') return json({error:'pairing hanya dari sesi login web'},403);
   const {name,verifier,iv,ciphertext}=await req.json().catch(()=>({}));
   if(!verifier||!iv||!ciphertext) return json({error:'data pairing kurang'},400);
   await db.prepare('DELETE FROM vault_pairings WHERE expires<?').bind(Date.now()).run();
   const id=rand().slice(0,16), expires=Date.now()+10*60*1000;
   await db.prepare('INSERT INTO vault_pairings(id,user_id,name,verifier,iv,ciphertext,expires) VALUES(?,?,?,?,?,?,?)')
     .bind(id,uid,String(name||'Agent').slice(0,80),String(verifier),iv,ciphertext,expires).run();
   return json({id,expires});}
  if(url.pathname==='/api/agents'&&req.method==='GET'){
   if(auth.via!=='session') return json({error:'daftar agent hanya dari sesi login web'},403);
   const {results}=await db.prepare("SELECT id,name,prefix,created,last_used FROM vault_api_keys WHERE user_id=? AND kind='agent' ORDER BY id").bind(uid).all();
   return json({agents:results});}
  if(url.pathname==='/api/api-keys'&&req.method==='GET'){
   if(auth.via!=='session') return json({error:'API key tidak bisa mengelola API key'},403);
   const {results}=await db.prepare('SELECT id,name,prefix,created,last_used,kind FROM vault_api_keys WHERE user_id=? ORDER BY id').bind(uid).all();
   return json({keys:results});}
  if(url.pathname==='/api/api-keys'&&req.method==='POST'){
   if(auth.via!=='session') return json({error:'API key tidak bisa mengelola API key'},403);
   const {name}=await req.json().catch(()=>({}));
   const apiKey='vw_'+rand();
   const r=await db.prepare('INSERT INTO vault_api_keys(user_id,name,key_hash,prefix) VALUES(?,?,?,?)')
     .bind(uid,String(name||'MCP').slice(0,80),await sha256(apiKey),apiKey.slice(0,11)).run();
   // apiKey hanya dikembalikan SEKALI di respons ini; D1 hanya menyimpan hash.
   return json({id:r.meta.last_row_id,name:String(name||'MCP').slice(0,80),prefix:apiKey.slice(0,11),apiKey});}
  const km=url.pathname.match(/^\/api\/api-keys\/(\d+)$/);
  if(km&&req.method==='DELETE'){
   if(auth.via!=='session') return json({error:'API key tidak bisa mengelola API key'},403);
   await db.prepare('DELETE FROM vault_api_keys WHERE id=? AND user_id=?').bind(km[1],uid).run();
   return json({ok:true,revoked:true});}
  if(url.pathname==='/api/items'&&req.method==='GET'){
   const {results}=await db.prepare('SELECT id,iv,ciphertext FROM vault_items WHERE user_id=? ORDER BY id').bind(uid).all();
   return json({items:results});}
  if(url.pathname==='/api/items'&&req.method==='POST'){
   const {iv,ciphertext}=await req.json();
   const r=await db.prepare('INSERT INTO vault_items(user_id,iv,ciphertext) VALUES(?,?,?)').bind(uid,iv,ciphertext).run();
   return json({id:r.meta.last_row_id});}
  const m=url.pathname.match(/^\/api\/items\/(\d+)$/);
  if(m&&req.method==='PUT'){const {iv,ciphertext}=await req.json();
   await db.prepare('UPDATE vault_items SET iv=?,ciphertext=? WHERE id=? AND user_id=?').bind(iv,ciphertext,m[1],uid).run();
   return json({ok:true});}
  if(m&&req.method==='DELETE'){
   await db.prepare('DELETE FROM vault_items WHERE id=? AND user_id=?').bind(m[1],uid).run();
   return json({ok:true});}
  return json({error:'tidak ditemukan'},404);
 }catch(e){return json({error:String(e.message||e)},500);}
}};
