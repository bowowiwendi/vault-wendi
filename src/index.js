// Vault Wendi — prototipe password manager zero-knowledge.
// Enkripsi hanya di browser. Server hanya menyimpan ciphertext + hash auth.
const HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vault Wendi</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px;background:#0f172a;color:#e2e8f0}
input,textarea,button{width:100%;padding:10px;margin:6px 0;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;box-sizing:border-box}
button{background:#0b6e2f;border:0;font-weight:600;cursor:pointer}.warn{background:#7f1d1d;padding:12px;border-radius:8px}
.card{background:#1e293b;padding:12px;border-radius:8px;margin:8px 0}.row{display:flex;gap:8px}.row button{width:auto;flex:1}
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
<div class="row"><button onclick="showForm()">+ Tambah item</button><button onclick="logout()">Keluar</button></div>
<div id="form" style="display:none">
<input id="f-name" placeholder="Nama (mis. Gmail)"><input id="f-user" placeholder="Username">
<input id="f-pass" placeholder="Kata sandi"><textarea id="f-notes" placeholder="Catatan"></textarea>
<button onclick="saveItem()">Simpan (terenkripsi di browser)</button></div>
<div id="items"></div>
<h2>API key untuk MCP / agen</h2>
<p><small>API key hanya untuk <b>autentikasi</b> ke API. Dekripsi item tetap butuh
kata sandi utama lokal di MCP — API key saja tidak bisa membuka isi vault.
Key hanya tampil sekali; server hanya menyimpan hash-nya.</small></p>
<input id="k-name" placeholder="Nama key (mis. MCP AX)">
<button onclick="createKey()">Buat API key</button>
<p id="k-new" style="word-break:break-all"></p>
<div id="keys"></div></div>
<script>
const ITER=600000; let token=localStorage.getItem('vt')||'', key=null, editId=null;
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pw,salt,iter){
 const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,256);
 const authBase=await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']);
 const auth=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(pw),iterations:1,hash:'SHA-256'},authBase,256);
 const aes=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);
 return {authHash:b64(auth),aes};}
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
 token=r.token; localStorage.setItem('vt',token); key=d.aes;
 $('auth').style.display='none'; $('app').style.display='block'; loadItems(); loadKeys();
}catch(e){$('msg').textContent='Gagal masuk: '+e.message;}}
function logout(){token='';key=null;localStorage.removeItem('vt');location.reload();}
function showForm(){$('form').style.display='block';}
async function encryptItem(obj){const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)));
 return {iv:b64(iv),ciphertext:b64(ct)};}
async function decryptItem(it){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(it.iv)},key,unb64(it.ciphertext));
 return JSON.parse(dec.decode(pt));}
async function saveItem(){const obj={name:$('f-name').value,username:$('f-user').value,password:$('f-pass').value,notes:$('f-notes').value};
 const e=await encryptItem(obj);
 if(editId) await api('/api/items/'+editId,{method:'PUT',body:JSON.stringify(e)});
 else await api('/api/items',{method:'POST',body:JSON.stringify(e)});
 editId=null;$('form').style.display='none';loadItems();}
async function loadItems(){const {items}=await api('/api/items');const box=$('items');box.innerHTML='';
 for(const it of items){let o;try{o=await decryptItem(it);}catch{o={name:'(tidak bisa didekripsi)'};}
  const div=document.createElement('div');div.className='card';
  div.innerHTML='<b></b><br><small></small><div class="row"><button>Salin kata sandi</button><button>Ubah</button><button>Hapus</button></div>';
  div.querySelector('b').textContent=o.name||'';div.querySelector('small').textContent=o.username||'';
  const [c,u,d]=div.querySelectorAll('button');
  c.onclick=()=>navigator.clipboard.writeText(o.password||'');
  u.onclick=()=>{editId=it.id;$('f-name').value=o.name||'';$('f-user').value=o.username||'';$('f-pass').value=o.password||'';$('f-notes').value=o.notes||'';showForm();};
  d.onclick=async()=>{if(confirm('Hapus item ini?')){await api('/api/items/'+it.id,{method:'DELETE'});loadItems();}};
  box.appendChild(div);}}
async function createKey(){try{const r=await api('/api/api-keys',{method:'POST',body:JSON.stringify({name:$('k-name').value||'MCP'})});
 $('k-new').innerHTML='<b>Simpan sekarang, hanya tampil sekali:</b><br>';const s=document.createElement('span');s.textContent=r.apiKey;$('k-new').appendChild(s);
 const b=document.createElement('button');b.textContent='Salin API key';b.onclick=()=>navigator.clipboard.writeText(r.apiKey);$('k-new').appendChild(b);
 loadKeys();}catch(e){$('k-new').textContent='Gagal: '+e.message;}}
async function loadKeys(){try{const {keys}=await api('/api/api-keys');const box=$('keys');box.innerHTML='';
 for(const k of keys){const div=document.createElement('div');div.className='card';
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
 ]);}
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

export default { async fetch(req,env){
 const url=new URL(req.url), db=env.DB;
 if(url.pathname==='/') return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8'}});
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
  const auth=await authUser(req,db);
  if(!auth) return json({error:'belum masuk'},401);
  const uid=auth.uid;
  if(url.pathname==='/api/whoami'&&req.method==='GET'){
   // Untuk MCP ber-API-key: email+salt+iterasi agar bisa menurunkan kunci
   // lokal dari kata sandi utama tanpa login email. Salt bukan rahasia.
   const u=await db.prepare('SELECT email,salt,iterations FROM vault_users WHERE id=?').bind(uid).first();
   return json({...u,via:auth.via});}
  if(url.pathname==='/api/api-keys'&&req.method==='GET'){
   if(auth.via!=='session') return json({error:'API key tidak bisa mengelola API key'},403);
   const {results}=await db.prepare('SELECT id,name,prefix,created,last_used FROM vault_api_keys WHERE user_id=? ORDER BY id').bind(uid).all();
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
