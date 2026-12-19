// Tes E2E skema fleksibel: item lama + template + custom, lalu hapus semua item tes.
const BASE='https://vault-wendi.bowowiwendi.workers.dev';
const email='tes-vault-'+Date.now()+'@example.com', pw='kata-sandi-utama-tes-123';
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>Buffer.from(b).toString('base64'), unb64=s=>Buffer.from(s,'base64');
async function derive(pw,salt,iter){
 const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,256);
 const ab=await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']);
 const auth=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(pw),iterations:1,hash:'SHA-256'},ab,256);
 const aes=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);
 return {authHash:b64(auth),aes};}
async function api(p,o={},token){const r=await fetch(BASE+p,{...o,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const d=await r.json(); if(!r.ok) throw new Error(p+' '+r.status+' '+JSON.stringify(d)); return d;}
const salt=crypto.getRandomValues(new Uint8Array(16));
let d=await derive(pw,salt,600000);
await api('/api/register',{method:'POST',body:JSON.stringify({email,salt:b64(salt),iterations:600000,authHash:d.authHash})});
const pre=await api('/api/prelogin?email='+encodeURIComponent(email));
d=await derive(pw,unb64(pre.salt),pre.iterations);
const {token}=await api('/api/login',{method:'POST',body:JSON.stringify({email,authHash:d.authHash})});
console.log('register+login ok',email);
const F=(label,value,secret=false)=>({label,value,secret});
const objs=[
 {name:'Login Lama Tes',username:'wendi',password:'rahasia-tes',notes:'format lama'},
 {type:'api_key',name:'Model Tes',fields:[F('Provider','Kitani'),F('Base URL','https://api.kitani.ai/v1'),F('Model','qwen/x'),F('API Key','sk-tes-123',true)]},
 {type:'env',name:'Env Tes',fields:[F('Nama Variabel','OPENAI_API_KEY'),F('Nilai','nilai-tes',true)]},
 {type:'mcp',name:'MCP Tes',fields:[F('URL','https://connect.composio.dev/mcp'),F('Transport','streamable-http'),F('Header Auth','x-consumer-api-key'),F('Key','',true)]},
 {type:'custom',name:'Custom Tes',fields:[F('Bebas Satu','isi bebas'),F('Rahasia Bebas','jangan tampil',true),F('Kuota','200/hari')]},
 {type:'note',name:'Catatan Tes',fields:[F('Catatan','halo catatan')]},
];
const ids=[];
for(const o of objs){const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},d.aes,enc.encode(JSON.stringify(o)));
 const r=await api('/api/items',{method:'POST',body:JSON.stringify({iv:b64(iv),ciphertext:b64(ct)})},token);
 ids.push(r.id);}
const {items}=await api('/api/items',{},token);
console.log('item tersimpan:',items.length);
for(let i=0;i<items.length;i++){
 const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(items[i].iv)},d.aes,unb64(items[i].ciphertext));
 const back=JSON.parse(dec.decode(pt));
 if(JSON.stringify(back)!==JSON.stringify(objs[i])) throw new Error('mismatch '+back.name);
 console.log('baca balik cocok:',back.name,'type='+(back.type||'(lama/login)'),
   'fields='+(back.fields?back.fields.map(f=>f.label+(f.secret?'*':'')).join(','):'username/password/notes'));
 if(items[i].ciphertext.includes('rahasia')||items[i].ciphertext.includes('sk-tes')) throw new Error('plaintext bocor');}
for(const id of ids) await api('/api/items/'+id,{method:'DELETE'},token);
const after=await api('/api/items',{},token);
console.log('sesudah hapus item tes:',after.items.length);
if(after.items.length!==0) throw new Error('item tes belum bersih');
console.log('TEST_EMAIL='+email);
console.log('E2E FLEKSIBEL OK');
