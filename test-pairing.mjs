// Tes E2E pairing agent: akun tes -> kode pairing (persis alur browser)
// -> installer 1 perintah di folder tes -> MCP list/add/get/delete ->
// cabut akses agent -> terbukti ditolak. Item asli pemilik tidak disentuh.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, statSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os'; import {join} from 'node:path';
const BASE='https://vault-wendi.bowowiwendi.workers.dev';
const email='tes-pairing-'+Date.now()+'@example.com', pw='kata-sandi-utama-tes-456';
const enc=new TextEncoder();
const b64=b=>Buffer.from(b).toString('base64'), unb64=s=>Buffer.from(s,'base64');
const b64url=b=>Buffer.from(b).toString('base64url');
async function derive(pw,salt,iter){
 const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,256);
 const ab=await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']);
 const auth=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(pw),iterations:1,hash:'SHA-256'},ab,256);
 const aes=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);
 return {authHash:b64(auth),aes,bitsB64:b64(bits)};}
async function api(p,o={},token){const r=await fetch(BASE+p,{...o,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const d=await r.json().catch(()=>({})); return {status:r.status,d};}
async function must(p,o,token){const {status,d}=await api(p,o,token);
 if(status>=400) throw new Error(p+' '+status+' '+JSON.stringify(d)); return d;}
const salt=crypto.getRandomValues(new Uint8Array(16));
let d=await derive(pw,salt,600000);
await must('/api/register',{method:'POST',body:JSON.stringify({email,salt:b64(salt),iterations:600000,authHash:d.authHash})});
const pre=await must('/api/prelogin?email='+encodeURIComponent(email));
d=await derive(pw,unb64(pre.salt),pre.iterations);
const {token}=await must('/api/login',{method:'POST',body:JSON.stringify({email,authHash:d.authHash})});
console.log('akun tes login ok',email);
// satu item awal agar vault_list agent tidak kosong
const iv0=crypto.getRandomValues(new Uint8Array(12));
const ct0=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv0},d.aes,
 enc.encode(JSON.stringify({type:'note',name:'Item Awal Tes',fields:[{label:'Catatan',value:'halo',secret:false}]})));
await must('/api/items',{method:'POST',body:JSON.stringify({iv:b64(iv0),ciphertext:b64(ct0)})},token);
// buat pairing persis seperti browser (createPairing)
const secret=crypto.getRandomValues(new Uint8Array(32));
const pairKeyRaw=await crypto.subtle.digest('SHA-256',
 new Uint8Array([...enc.encode('vault-pair-v1:'),...secret]));
const pairKey=await crypto.subtle.importKey('raw',pairKeyRaw,'AES-GCM',false,['encrypt']);
const iv=crypto.getRandomValues(new Uint8Array(12));
const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},pairKey,
 enc.encode(JSON.stringify({keyBits:d.bitsB64,email})));
const verifier=[...new Uint8Array(await crypto.subtle.digest('SHA-256',secret))]
 .map(x=>x.toString(16).padStart(2,'0')).join('');
const pair=await must('/api/pair',{method:'POST',body:JSON.stringify(
 {name:'Agent Tes Pairing',verifier,iv:b64(iv),ciphertext:b64(ct)})},token);
const code=pair.id+'.'+b64url(secret);
console.log('kode pairing dibuat, kedaluwarsa',new Date(pair.expires).toISOString());
// jalankan installer asli dari server, di folder tes
const dir=mkdtempSync(join(tmpdir(),'vault-pair-tes-'));
const hermesCfg=join(dir,'hermes-config.yaml');
writeFileSync(hermesCfg,'model: tes\nmcp_servers:\n  lain:\n    command: true\n');
const installPy=await (await fetch(BASE+'/install.py')).text();
writeFileSync(join(dir,'install.py'),installPy);
const env={...process.env,VAULT_INSTALL_DIR:join(dir,'agent'),
 VAULT_ENV_FILE:join(dir,'.vault-mcp.env'),VAULT_HERMES_CONFIG:hermesCfg};
const out=execFileSync('python3',[join(dir,'install.py'),code],{env,encoding:'utf8'});
console.log(out.trim());
const mode=statSync(join(dir,'.vault-mcp.env')).mode&0o777;
if(mode!==0o600) throw new Error('env bukan mode 600: '+mode.toString(8));
console.log('env mode 600 ok; config hermes memuat vault-wendi:',
 readFileSync(hermesCfg,'utf8').includes('vault-wendi:'));
// kode sekali pakai: klaim ulang harus ditolak
const again=await api('/api/pair/claim',{method:'POST',body:JSON.stringify({id:pair.id,proof:verifier})});
console.log('klaim ulang kode sama ditolak:',again.status,again.d.error);
if(again.status<400) throw new Error('kode pairing bisa dipakai dua kali!');
// MCP agent baru: add/get/delete item tes
function mcp(name,args){
 const req=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});
 const r=execFileSync('python3',[join(dir,'agent','mcp_server.py')],
  {input:req+'\n',env,encoding:'utf8'});
 const res=JSON.parse(r.trim().split('\n').pop());
 const text=res.result.content[0].text;
 if(res.result.isError) throw new Error(name+' error: '+text);
 return JSON.parse(text);}
const added=mcp('vault_add',{name:'Item Dari Agent Tes',type:'api_key',
 fields:[{label:'API Key',value:'sk-agent-tes',secret:true}]});
console.log('vault_add agent ok id',added.id);
const got=mcp('vault_get',{id:added.id});
if(got.fields[0].value!=='sk-agent-tes') throw new Error('vault_get mismatch');
console.log('vault_get agent cocok:',got.name);
console.log('vault_delete agent:',JSON.stringify(mcp('vault_delete',{id:added.id})));
console.log('vault_list agent:',JSON.stringify(mcp('vault_list',{})));
// daftar agent + cabut
const {agents}=await must('/api/agents',{},token);
console.log('daftar agent:',agents.map(a=>a.name+' ('+a.prefix+'…)').join(', '));
if(agents.length!==1) throw new Error('agent tidak terdaftar');
await must('/api/api-keys/'+agents[0].id,{method:'DELETE'},token);
let denied=false;
try{mcp('vault_list',{});}catch(e){denied=true;console.log('sesudah cabut, vault_list ditolak:',e.message.split('\n')[0]);}
if(!denied) throw new Error('agent yang dicabut masih bisa akses!');
console.log('E2E PAIRING OK');
