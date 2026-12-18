// Tes E2E meniru persis crypto browser. Akun tes dibersihkan di akhir oleh deployer.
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
console.log('register ok',email);
const pre=await api('/api/prelogin?email='+encodeURIComponent(email));
d=await derive(pw,unb64(pre.salt),pre.iterations);
const {token}=await api('/api/login',{method:'POST',body:JSON.stringify({email,authHash:d.authHash})});
console.log('login ok');
const obj={name:'Gmail Tes',username:'wendi',password:'rahasia-tes-xyz',notes:'catatan'};
const iv=crypto.getRandomValues(new Uint8Array(12));
const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},d.aes,enc.encode(JSON.stringify(obj)));
await api('/api/items',{method:'POST',body:JSON.stringify({iv:b64(iv),ciphertext:b64(ct)})},token);
console.log('item ditambah');
const {items}=await api('/api/items',{},token);
const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(items[0].iv)},d.aes,unb64(items[0].ciphertext));
const back=JSON.parse(dec.decode(pt));
console.log('muat ulang + dekripsi:',JSON.stringify(back));
console.log('ciphertext di server mengandung plaintext?', items[0].ciphertext.includes('rahasia'));
console.log('TEST_EMAIL='+email);
