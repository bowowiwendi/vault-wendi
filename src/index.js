// Vault Wendi — prototipe password manager zero-knowledge.
// Enkripsi hanya di browser. Server hanya menyimpan ciphertext + hash auth.
const HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vault Wendi — Brankas Kata Sandi</title>
<meta name="theme-color" content="#0b1220">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<style>
:root{--bg:#0b1220;--bg2:#0f172a;--panel:#111c30;--panel2:#16233c;--line:#223354;--text:#e8eef8;--muted:#93a5c4;--accent:#22c55e;--accent2:#16a34a;--accent-ink:#04160a;--danger:#f87171;--warn-bg:#3a1414;--warn-line:#7f1d1d;--shadow:0 18px 45px rgba(0,0,0,.45);--radius:16px}
html[data-theme="light"]{--bg:#eef2f7;--bg2:#e6edf6;--panel:#ffffff;--panel2:#f4f7fb;--line:#d7e0ee;--text:#12203a;--muted:#5b6f8f;--accent:#16a34a;--accent2:#15803d;--accent-ink:#ffffff;--danger:#dc2626;--warn-bg:#fef2f2;--warn-line:#fecaca;--shadow:0 18px 40px rgba(15,40,80,.14)}
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{font-family:"Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;background:radial-gradient(1100px 550px at 85% -10%,rgba(34,197,94,.16),transparent 60%),radial-gradient(800px 500px at -10% 110%,rgba(37,99,235,.14),transparent 55%),var(--bg);color:var(--text);min-height:100vh;line-height:1.5}
a{color:var(--accent)}small{color:var(--muted)}
/* ---------- Layout ---------- */
.shell{display:flex;min-height:100vh}
.sidebar{width:264px;flex:0 0 264px;background:linear-gradient(180deg,var(--panel),var(--bg2));border-right:1px solid var(--line);padding:22px 18px;display:flex;flex-direction:column;gap:18px;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:12px}
.brand img{width:44px;height:44px;border-radius:12px}
.brand h1{font-size:19px;margin:0;letter-spacing:.2px}
.brand p{margin:0;font-size:12px;color:var(--muted)}
.nav{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.nav button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:transparent;border:0;color:var(--muted);padding:10px 12px;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer}
.nav button:hover{background:var(--panel2);color:var(--text)}
.nav button.active{background:rgba(34,197,94,.14);color:var(--accent)}
.nav .ico{width:18px;height:18px;flex:0 0 18px;display:inline-flex}.nav .ico svg{width:18px;height:18px}
.type-ico svg{width:21px;height:21px;color:var(--accent)}.empty .big svg{width:44px;height:44px;color:var(--muted)}.theme-btn{display:inline-flex;align-items:center;justify-content:center}.theme-btn svg{width:19px;height:19px}.search-ico{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--muted);pointer-events:none;display:inline-flex}.search-ico svg{width:17px;height:17px}.toolbar .search input{padding-left:38px}.mini svg{width:12px;height:12px;vertical-align:-1px}
.side-foot{margin-top:auto;display:flex;flex-direction:column;gap:8px}
.user-chip{display:flex;align-items:center;gap:10px;background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13px;word-break:break-all}
.avatar{width:32px;height:32px;flex:0 0 32px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#0ea5e9);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700}
.main{flex:1;min-width:0;padding:28px clamp(16px,4vw,44px) 60px;max-width:1180px;margin:0 auto;width:100%}
.topbar{display:flex;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap}
.topbar h2{margin:0;font-size:24px}
.topbar .sub{color:var(--muted);font-size:13px;width:100%;margin-top:-8px}
.spacer{flex:1}
/* ---------- Controls ---------- */
input,textarea,select{width:100%;padding:11px 13px;border-radius:11px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font-size:14px;outline:none;transition:border-color .15s,box-shadow .15s}
input:focus,textarea:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(34,197,94,.22)}
label.flabel{display:block;font-size:12px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--muted);margin:14px 0 6px}
button.btn{background:linear-gradient(180deg,var(--accent),var(--accent2));color:var(--accent-ink);border:0;font-weight:700;padding:11px 18px;border-radius:11px;cursor:pointer;font-size:14px;box-shadow:0 8px 20px rgba(22,163,74,.28)}
button.btn:hover{filter:brightness(1.07)}
button.ghost{background:var(--panel2);color:var(--text);border:1px solid var(--line);font-weight:600;padding:10px 16px;border-radius:11px;cursor:pointer;font-size:14px}
button.ghost:hover{border-color:var(--accent);color:var(--accent)}
button.danger-ghost{background:transparent;color:var(--danger);border:1px solid var(--line);font-weight:600;padding:8px 14px;border-radius:10px;cursor:pointer;font-size:13px}
button.danger-ghost:hover{border-color:var(--danger)}
button.mini{background:var(--panel);color:var(--muted);border:1px solid var(--line);padding:4px 11px;border-radius:999px;cursor:pointer;font-size:12px;font-weight:600}
button.mini:hover{color:var(--accent);border-color:var(--accent)}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{min-width:0}
.warn{background:var(--warn-bg);border:1px solid var(--warn-line);padding:13px 15px;border-radius:12px;font-size:13.5px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:22px;box-shadow:var(--shadow)}
/* ---------- Auth ---------- */
.auth-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.auth-card{width:100%;max-width:430px;background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:34px 30px;box-shadow:var(--shadow)}
.auth-card .brand{justify-content:center;text-align:left;margin-bottom:6px}
.auth-card .tagline{text-align:center;color:var(--muted);font-size:13.5px;margin:4px 0 20px}
.auth-card .row{margin-top:18px}.auth-card .row button{flex:1}
#msg{min-height:20px;font-size:13.5px;color:var(--danger);text-align:center;margin:14px 0 0}
.auth-foot{text-align:center;color:var(--muted);font-size:12px;margin-top:18px}
/* ---------- Items ---------- */
.toolbar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.toolbar .search{flex:2 1 240px;position:relative}
.toolbar select{flex:1 1 170px;width:auto}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:13px;padding:10px 16px;font-size:13px;color:var(--muted)}
.stat b{color:var(--text);font-size:16px;margin-right:5px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:17px 18px;box-shadow:0 8px 24px rgba(0,0,0,.16);display:flex;flex-direction:column;gap:10px;transition:transform .12s,border-color .12s}
.card:hover{transform:translateY(-2px);border-color:rgba(34,197,94,.5)}
.card-head{display:flex;align-items:center;gap:11px}
.type-ico{width:40px;height:40px;flex:0 0 40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:19px;background:rgba(34,197,94,.13)}
.card-head h3{margin:0;font-size:15.5px;word-break:break-word}
.badge{display:inline-block;background:rgba(34,197,94,.14);color:var(--accent);border-radius:999px;padding:1px 9px;font-size:11px;font-weight:700;letter-spacing:.3px;text-transform:uppercase}
.flist{display:flex;flex-direction:column;gap:7px;border-top:1px dashed var(--line);padding-top:11px}
.fline{display:flex;align-items:center;gap:8px;font-size:13.5px}
.fline .fl{color:var(--muted);flex:0 0 96px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;word-break:break-word}
.fline .fv{flex:1;word-break:break-all;font-family:ui-monospace,Consolas,monospace;font-size:13px}
.card-actions{display:flex;gap:8px;margin-top:auto;border-top:1px dashed var(--line);padding-top:12px}
.empty{grid-column:1/-1;text-align:center;color:var(--muted);padding:48px 16px;border:1.5px dashed var(--line);border-radius:var(--radius);background:var(--panel)}
.empty .big{font-size:38px;display:block;margin-bottom:8px}
/* ---------- Form ---------- */
#form{margin-bottom:18px}
.field-row{display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap}
.field-row .fl-in{flex:1 1 130px}.field-row .fv-in{flex:2 1 180px}
.check{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);white-space:nowrap;cursor:pointer}
.check input{width:auto;accent-color:var(--accent)}
/* ---------- Sections ---------- */
.section{display:none}.section.active{display:block}
.sec-head{margin:0 0 6px;font-size:20px}
.sec-desc{color:var(--muted);font-size:13.5px;margin:0 0 16px;max-width:720px}
.newbox{word-break:break-all;background:var(--panel2);border:1px solid var(--accent);border-radius:12px;padding:13px 15px;font-family:ui-monospace,Consolas,monospace;font-size:13px;margin:14px 0}
.newbox:empty{display:none}
.list{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.list .card{flex-direction:row;align-items:center;flex-wrap:wrap}
.list .grow{flex:1;min-width:200px}
#toast{position:fixed;bottom:22px;left:50%;transform:translate(-50%,80px);background:var(--panel);color:var(--text);border:1px solid var(--accent);padding:11px 20px;border-radius:999px;font-size:13.5px;font-weight:600;box-shadow:var(--shadow);transition:transform .25s;z-index:50;opacity:0}
#toast.show{transform:translate(-50%,0);opacity:1}
.theme-btn{width:42px;height:42px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--text);cursor:pointer;font-size:17px}
/* ---------- Responsif ---------- */
@media(max-width:820px){
 .shell{flex-direction:column}
 .sidebar{width:100%;flex:none;height:auto;position:static;flex-direction:row;align-items:center;flex-wrap:wrap;padding:14px 16px}
 .brand h1{font-size:17px}.brand p{display:none}
 .nav{flex-direction:row;flex-wrap:wrap;margin:0}
 .nav button{width:auto;padding:8px 11px;font-size:13px}
 .side-foot{margin:0 0 0 auto;flex-direction:row;align-items:center}
 .user-chip{display:none}
 .main{padding:20px 14px 50px}
 .grid{grid-template-columns:1fr}
 .fline .fl{flex-basis:80px}
}
</style></head><body>

<div id="auth" class="auth-wrap">
 <div class="auth-card">
  <div class="brand"><img src="/favicon.svg" alt="Vault Wendi"><div><h1>Vault Wendi</h1><p>Brankas kata sandi pribadi</p></div></div>
  <p class="tagline">Terenkripsi ujung-ke-ujung di browser Anda.<br>Server tidak pernah melihat isi vault.</p>
  <p class="warn"><b>Peringatan:</b> kata sandi utama tidak pernah dikirim ke server dan tidak bisa direset. Kalau kata sandi utama hilang, vault hilang selamanya.</p>
  <label class="flabel" for="email">Email</label>
  <input id="email" type="email" placeholder="nama@email.com" autocomplete="username">
  <label class="flabel" for="pw">Kata sandi utama</label>
  <input id="pw" type="password" placeholder="Minimal 10 karakter" autocomplete="current-password">
  <div class="row"><button class="btn" onclick="login()">Masuk</button><button class="ghost" onclick="register()">Daftar</button></div>
  <p id="msg"></p>
  <p class="auth-foot">AES-GCM 256-bit · PBKDF2 600.000 iterasi · zero-knowledge</p>
 </div>
</div>

<div id="app" class="shell" style="display:none">
 <aside class="sidebar">
  <div class="brand"><img src="/favicon.svg" alt="Vault Wendi"><div><h1>Vault Wendi</h1><p>Brankas kata sandi</p></div></div>
  <nav class="nav">
   <button id="nav-items" class="active" onclick="showSection('items')"><span class="ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v2M12 14v2M8 12h2M14 12h2"/></svg></span> Item Vault</button>
   <button id="nav-agents" onclick="showSection('agents')"><span class="ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/><path d="M9 17h6"/></svg></span> Agent Terhubung</button>
   <button id="nav-keys" onclick="showSection('keys')"><span class="ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 4l3 3M14 7l3 3"/></svg></span> API Key MCP</button>
  </nav>
  <div class="side-foot">
   <div class="user-chip"><span class="avatar" id="avatar">W</span><span id="user-email"></span></div>
   <div class="row">
    <button class="theme-btn" id="theme-btn" onclick="toggleTheme()" title="Mode gelap/terang"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg></button>
    <button class="ghost" style="flex:1" onclick="logout()">Keluar</button>
   </div>
  </div>
 </aside>

 <main class="main">
  <section id="sec-items" class="section active">
   <div class="topbar"><h2>Item Vault</h2><span class="spacer"></span>
    <button class="btn" onclick="editId=null;applyTemplate();showForm()">+ Tambah item</button>
    <p class="sub">Semua item terenkripsi di browser sebelum dikirim ke server.</p></div>

   <div id="form" class="panel" style="display:none">
    <h3 style="margin:0" id="form-title">Item baru</h3>
    <label class="flabel" for="f-type">Template</label>
    <select id="f-type" onchange="applyTemplate()">
     <option value="login">Login / kata sandi</option>
     <option value="api_key">API key model</option>
     <option value="env">Variabel environment</option>
     <option value="mcp">Konfigurasi MCP</option>
     <option value="note">Catatan</option>
     <option value="custom">Kosong / custom</option></select>
    <label class="flabel" for="f-name">Nama item</label>
    <input id="f-name" placeholder="Mis. Gmail / Kitani / Composio">
    <label class="flabel">Field</label>
    <div id="f-fields"></div>
    <button type="button" class="ghost" onclick="addFieldRow()">+ Tambah field</button>
    <p><small>Field bebas: nama + nilai, centang rahasia agar disembunyikan dan ada tombol salin. Template hanya pintasan — semua field bisa diubah/dihapus/ditambah.</small></p>
    <div class="row">
     <button class="btn" onclick="saveItem()">Simpan (terenkripsi di browser)</button>
     <button class="ghost" onclick="document.getElementById('form').style.display='none'">Batal</button>
    </div>
   </div>

   <div class="stats" id="stats"></div>
   <div class="toolbar">
    <div class="search"><span class="search-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></span><input id="q" placeholder="Cari item…" oninput="renderItems()"></div>
    <select id="filter-type" onchange="renderItems()">
     <option value="">Semua tipe</option><option value="login">Login</option>
     <option value="api_key">API key model</option><option value="env">Env</option>
     <option value="mcp">MCP</option><option value="note">Catatan</option><option value="custom">Custom</option></select>
   </div>
   <div id="items" class="grid"></div>
  </section>

  <section id="sec-agents" class="section">
   <h2 class="sec-head">Agent Terhubung</h2>
   <p class="sec-desc">Tambah agent (Hermes/AX/dll) tanpa mengetik kata sandi utama di VM: buat kode pairing, lalu jalankan 1 perintah installer di VM agent. Kode berlaku <b>10 menit, sekali pakai</b>, dan setara akses penuh — jangan bagikan. Kunci vault terenkripsi oleh kode itu; server hanya menyimpan ciphertext. Cabut akses per agent di daftar bawah ini.</p>
   <div class="panel">
    <label class="flabel" for="a-name" style="margin-top:0">Nama agent</label>
    <div class="row"><input id="a-name" placeholder="Mis. Hermes vm-17-2" style="flex:2">
    <button class="btn" onclick="createPairing()">Tambah Agent</button></div>
    <p id="a-new" class="newbox"></p>
   </div>
   <div id="agents" class="list"></div>
  </section>

  <section id="sec-keys" class="section">
   <h2 class="sec-head">API Key untuk MCP / Agen</h2>
   <p class="sec-desc">API key hanya untuk <b>autentikasi</b> ke API. Dekripsi item tetap butuh kata sandi utama lokal di MCP — API key saja tidak bisa membuka isi vault. Key hanya tampil sekali; server hanya menyimpan hash-nya.</p>
   <div class="panel">
    <label class="flabel" for="k-name" style="margin-top:0">Nama key</label>
    <div class="row"><input id="k-name" placeholder="Mis. MCP AX" style="flex:2">
    <button class="btn" onclick="createKey()">Buat API key</button></div>
    <p id="k-new" class="newbox"></p>
   </div>
   <div id="keys" class="list"></div>
  </section>
 </main>
</div>
<div id="toast"></div>

<script>
const ITER=600000; let token=localStorage.getItem('vt')||'', key=null, editId=null, keyBitsB64=null, userEmail='';
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const $=id=>document.getElementById(id);
const ICONS={vault:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v2M12 14v2M8 12h2M14 12h2"/></svg>',bot:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/><path d="M9 17h6"/></svg>',key:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 4l3 3M14 7l3 3"/></svg>',moon:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',sun:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',search:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',lock:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg>',sliders:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h13M21 18h-1"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="19" cy="18" r="2"/></svg>',plug:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/></svg>',note:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',box:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',check:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',x:'<svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'};
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200);}
function copyText(v,label){navigator.clipboard.writeText(v).then(()=>toast((label||'Nilai')+' tersalin'));}
function applyTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('vtheme',t);const b=$('theme-btn');if(b)b.innerHTML=t==='light'?ICONS.sun:ICONS.moon;}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==='light'?'dark':'light');}
applyTheme(localStorage.getItem('vtheme')||'dark');
function showSection(name){for(const s of ['items','agents','keys']){$('sec-'+s).classList.toggle('active',s===name);$('nav-'+s).classList.toggle('active',s===name);}}
async function derive(pw,salt,iter){
 const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,256);
 const authBase=await crypto.subtle.importKey('raw',bits,'PBKDF2',false,['deriveBits']);
 const auth=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(pw),iterations:1,hash:'SHA-256'},authBase,256);
 const aes=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);
 return {authHash:b64(auth),aes,bitsB64:b64(bits)};}
async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})}});
 const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error||r.status); return d;}
async function register(){try{const email=$('email').value.trim().toLowerCase(),pw=$('pw').value;
 if(pw.length<10) throw new Error('Kata sandi utama minimal 10 karakter');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const d=await derive(pw,salt,ITER);
 await api('/api/register',{method:'POST',body:JSON.stringify({email,salt:b64(salt),iterations:ITER,authHash:d.authHash})});
 $('msg').style.color='var(--accent)';$('msg').textContent='Terdaftar. Silakan Masuk.';}catch(e){$('msg').style.color='var(--danger)';$('msg').textContent=e.message;}}
async function login(){try{const email=$('email').value.trim().toLowerCase(),pw=$('pw').value;
 const pre=await api('/api/prelogin?email='+encodeURIComponent(email));
 const d=await derive(pw,unb64(pre.salt),pre.iterations);
 const r=await api('/api/login',{method:'POST',body:JSON.stringify({email,authHash:d.authHash})});
 token=r.token; localStorage.setItem('vt',token); key=d.aes; keyBitsB64=d.bitsB64; userEmail=email;
 $('auth').style.display='none'; $('app').style.display='flex';
 $('user-email').textContent=email;$('avatar').textContent=(email[0]||'W').toUpperCase();
 loadItems(); loadKeys(); loadAgents();
}catch(e){$('msg').style.color='var(--danger)';$('msg').textContent='Gagal masuk: '+e.message;}}
function logout(){token='';key=null;localStorage.removeItem('vt');location.reload();}
function showForm(){$('form').style.display='block';$('form-title').textContent=editId?'Ubah item':'Item baru';$('form').scrollIntoView({behavior:'smooth',block:'start'});}
const TYPE_LABEL={login:'Login',api_key:'API key',env:'Env',mcp:'MCP',note:'Catatan',custom:'Custom'};
const TYPE_ICON={login:ICONS.lock,api_key:ICONS.key,env:ICONS.sliders,mcp:ICONS.plug,note:ICONS.note,custom:ICONS.box};
const TEMPLATES={
 login:[['Username','',0],['Kata sandi','',1],['Catatan','',0]],
 api_key:[['Provider','',0],['Base URL','',0],['Model','',0],['API Key','',1],['Catatan','',0]],
 env:[['Nama Variabel','',0],['Nilai','',1],['Catatan','',0]],
 mcp:[['URL','',0],['Transport','streamable-http',0],['Header Auth','',0],['Key','',1],['Perintah Stdio','',0],['Catatan','',0]],
 note:[['Catatan','',0]],
 custom:[]};
let allItems=[];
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
 const row=document.createElement('div');row.className='field-row';
 row.innerHTML='<input class="fl fl-in" placeholder="Nama field">'+
  '<input class="fv fv-in" placeholder="Nilai">'+
  '<label class="check"><input type="checkbox" class="fs"> rahasia</label>'+
  '<button type="button" class="mini" title="Hapus field">'+ICONS.x+'</button>';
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
 const fields=[...document.querySelectorAll('#f-fields .field-row')].map(r=>({
  label:r.querySelector('.fl').value.trim(),value:r.querySelector('.fv').value,
  secret:r.querySelector('.fs').checked})).filter(f=>f.label);
 const obj={type:$('f-type').value,name:$('f-name').value,fields};
 const e=await encryptItem(obj);
 if(editId) await api('/api/items/'+editId,{method:'PUT',body:JSON.stringify(e)});
 else await api('/api/items',{method:'POST',body:JSON.stringify(e)});
 editId=null;$('form').style.display='none';toast('Item tersimpan');loadItems();}
function fillForm(o){$('f-type').value=itemType(o);$('f-name').value=o.name||'';
 $('f-fields').innerHTML='';
 normFields(o).forEach(f=>addFieldRow(f.label,f.value,f.secret));showForm();}
async function loadItems(){const {items}=await api('/api/items');allItems=[];
 for(const it of items){let o;try{o=await decryptItem(it);}catch{o={name:'(tidak bisa didekripsi)'};}
  allItems.push({id:it.id,obj:o});}
 renderItems();}
function renderStats(){const counts={};for(const {obj:o} of allItems){const t=itemType(o);counts[t]=(counts[t]||0)+1;}
 let h='<span class="stat"><b>'+allItems.length+'</b>total item</span>';
 for(const t of Object.keys(TYPE_LABEL)) if(counts[t]) h+='<span class="stat"><b>'+counts[t]+'</b>'+TYPE_LABEL[t]+'</span>';
 $('stats').innerHTML=h;}
function renderItems(){renderStats();const box=$('items');box.innerHTML='';
 const q=($('q').value||'').toLowerCase(),ft=$('filter-type').value;let shown=0;
 for(const {id,obj:o} of allItems){const t=itemType(o),fields=normFields(o);
  if(ft&&t!==ft) continue;
  const hay=((o.name||'')+' '+fields.filter(f=>!f.secret).map(f=>f.label+' '+f.value).join(' ')).toLowerCase();
  if(q&&!hay.includes(q)) continue;
  shown++;
  const div=document.createElement('div');div.className='card';
  div.innerHTML='<div class="card-head"><span class="type-ico"></span><div><h3></h3><span class="badge"></span></div></div>'+
   '<div class="flist"></div>'+
   '<div class="card-actions"><button class="ghost" style="flex:1">Ubah</button><button class="danger-ghost">Hapus</button></div>';
  div.querySelector('.type-ico').innerHTML=TYPE_ICON[t];
  div.querySelector('h3').textContent=o.name||'(tanpa nama)';
  div.querySelector('.badge').textContent=TYPE_LABEL[t];
  const list=div.querySelector('.flist');
  if(!fields.length) list.innerHTML='<small>Tidak ada field.</small>';
  for(const f of fields){const line=document.createElement('div');line.className='fline';
   const lab=document.createElement('span');lab.className='fl';lab.textContent=f.label;
   const val=document.createElement('span');val.className='fv';
   val.textContent=f.secret?'••••••••••':(f.value||'—');
   line.append(lab,val);
   if(f.secret&&f.value){const eye=document.createElement('button');eye.className='mini';eye.textContent='Tampil';
    eye.onclick=()=>{const hidden=val.textContent.startsWith('•');val.textContent=hidden?f.value:'••••••••••';eye.textContent=hidden?'Sembunyi':'Tampil';};
    line.appendChild(eye);}
   if(f.value){const b=document.createElement('button');b.className='mini';b.textContent='Salin';
    b.onclick=()=>copyText(f.value,f.label);line.appendChild(b);}
   list.appendChild(line);}
  const [u,d]=div.querySelectorAll('.card-actions button');
  u.onclick=()=>{editId=id;fillForm(o);};
  d.onclick=async()=>{if(confirm('Hapus item ini?')){await api('/api/items/'+id,{method:'DELETE'});toast('Item dihapus');loadItems();}};
  box.appendChild(div);}
 if(!shown) box.innerHTML='<div class="empty"><span class="big">'+ICONS.vault+'</span>'+(allItems.length?'Tidak ada item yang cocok dengan pencarian/filter.':'Vault masih kosong. Tekan <b>+ Tambah item</b> untuk mulai.')+'</div>';}
async function createKey(){try{const r=await api('/api/api-keys',{method:'POST',body:JSON.stringify({name:$('k-name').value||'MCP'})});
 $('k-new').innerHTML='<b>Simpan sekarang, hanya tampil sekali:</b><br>';const s=document.createElement('span');s.textContent=r.apiKey;$('k-new').appendChild(s);
 const b=document.createElement('button');b.className='mini';b.style.marginLeft='10px';b.textContent='Salin API key';b.onclick=()=>copyText(r.apiKey,'API key');$('k-new').appendChild(b);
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
 const b=document.createElement('button');b.className='mini';b.style.marginLeft='10px';b.textContent='Salin perintah installer';
 b.onclick=()=>copyText(cmd,'Perintah installer');$('a-new').appendChild(b);
 loadAgents();}catch(e){$('a-new').textContent='Gagal: '+e.message;}}
async function loadAgents(){try{const {agents}=await api('/api/agents');const box=$('agents');box.innerHTML='';
 for(const k of agents){const div=document.createElement('div');div.className='card';
  div.innerHTML='<span class="type-ico">'+ICONS.bot+'</span><div class="grow"><h3 style="margin:0"></h3><small></small></div><button class="danger-ghost">Cabut akses agent</button>';
  div.querySelector('h3').textContent=k.name;div.querySelector('small').textContent=k.prefix+'… · terhubung '+k.created+(k.last_used?' · terakhir dipakai '+k.last_used:'');
  div.querySelector('button').onclick=async()=>{if(confirm('Cabut akses agent ini? Agent langsung ditolak server.')){await api('/api/api-keys/'+k.id,{method:'DELETE'});toast('Akses agent dicabut');loadAgents();}};
  box.appendChild(div);}
 if(!agents.length) box.innerHTML='<div class="empty"><span class="big">'+ICONS.bot+'</span>Belum ada agent terhubung lewat pairing.</div>';}catch(e){}}
async function loadKeys(){try{const {keys}=await api('/api/api-keys');const box=$('keys');box.innerHTML='';let n=0;
 for(const k of keys.filter(k=>k.kind!=='agent')){n++;const div=document.createElement('div');div.className='card';
  div.innerHTML='<span class="type-ico">'+ICONS.key+'</span><div class="grow"><h3 style="margin:0"></h3><small></small></div><button class="danger-ghost">Cabut key</button>';
  div.querySelector('h3').textContent=k.name;div.querySelector('small').textContent=k.prefix+'… · dibuat '+k.created+(k.last_used?' · terakhir dipakai '+k.last_used:'');
  div.querySelector('button').onclick=async()=>{if(confirm('Cabut API key ini? Agen yang memakainya langsung ditolak.')){await api('/api/api-keys/'+k.id,{method:'DELETE'});toast('API key dicabut');loadKeys();}};
  box.appendChild(div);}
 if(!n) box.innerHTML='<div class="empty"><span class="big">'+ICONS.key+'</span>Belum ada API key. Buat satu untuk MCP/agen.</div>';}catch(e){}}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&$('auth').style.display!=='none'&&document.activeElement&&document.activeElement.id!=='email')login();});
</script></body></html>
`;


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
