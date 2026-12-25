/* Kunci data dashboard R4.
   File data di repo terenkripsi: "R4E1" + kunci publik sementara (65 B) + iv (12 B) + AES-GCM(gzip(isi)).
   Kunci AES = HKDF-SHA256(ECDH P-256(kunci sementara, kunci dashboard)). Kunci privat dashboard ada di lock.json,
   dibungkus AES-GCM dengan kunci dari password (PBKDF2-SHA256). Password tidak pernah disimpan di mana pun.
   Mengunci data cukup dengan kunci publik: tools/lock_data.py.
   Muat di <head> sebelum skrip lain. data-core = hanya fungsi (halaman setup). R4Lock.logout() = keluar. */
(function (G) {
  'use strict';
  var C = G.crypto.subtle, TE = new TextEncoder();
  var MAGIC = [82, 52, 69, 49], INFO = TE.encode('r4-dash-v1'), EC = { name: 'ECDH', namedCurve: 'P-256' };

  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }

  async function pwKey(pass, salt, iter) {
    var k = await C.importKey('raw', TE.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // Bungkus kunci privat (pkcs8) dengan password -> isi lock.json.
  async function wrap(pkcs8, pubRaw, pass, user) {
    var salt = G.crypto.getRandomValues(new Uint8Array(16)), iv = G.crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
    var ct = await C.encrypt({ name: 'AES-GCM', iv: iv }, await pwKey(pass, salt, iter), pkcs8);
    return { v: 1, user: user, kdf: 'PBKDF2-SHA256', iter: iter, salt: b64(salt), iv: b64(iv), priv: b64(ct), pub: b64(pubRaw) };
  }
  async function makeLock(pass, user) {
    var kp = await C.generateKey(EC, true, ['deriveBits']);
    return wrap(await C.exportKey('pkcs8', kp.privateKey), await C.exportKey('raw', kp.publicKey), pass, user);
  }
  async function pkcs8Of(lock, pass) {
    try { return await C.decrypt({ name: 'AES-GCM', iv: unb64(lock.iv) }, await pwKey(pass, unb64(lock.salt), lock.iter), unb64(lock.priv)); }
    catch (e) { throw new Error('Password salah'); }
  }
  async function unlock(lock, pass) { return C.importKey('pkcs8', await pkcs8Of(lock, pass), EC, false, ['deriveBits']); }
  // Ganti password: kunci dashboard tetap sama, jadi data tidak perlu dikunci ulang.
  async function rewrap(lock, oldPass, newPass) { return wrap(await pkcs8Of(lock, oldPass), unb64(lock.pub), newPass, lock.user); }

  function isLocked(u8) { if (u8.length <= 81) return false; for (var i = 0; i < 4; i++) if (u8[i] !== MAGIC[i]) return false; return true; }
  async function decrypt(priv, u8) {
    var epk = await C.importKey('raw', u8.slice(4, 69), EC, false, []);
    var hk = await C.importKey('raw', await C.deriveBits({ name: 'ECDH', public: epk }, priv, 256), 'HKDF', false, ['deriveKey']);
    var k = await C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var gz = await C.decrypt({ name: 'AES-GCM', iv: u8.slice(69, 81) }, k, u8.slice(81));
    return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }

  var core = { makeLock: makeLock, unlock: unlock, rewrap: rewrap, isLocked: isLocked, decrypt: decrypt };
  if (typeof document === 'undefined') { G.R4LockCore = core; return; } // tes di node
  G.R4Lock = core;
  var me = document.currentScript;
  if (me.hasAttribute('data-core')) return;

  var ROOT = new URL('../', me.src).href, rawFetch = G.fetch.bind(G), giveKey, keyP = new Promise(function (r) { giveKey = r; });

  function db(mode, fn) {
    return new Promise(function (res, rej) {
      var o = indexedDB.open('r4lock', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('k'); };
      o.onerror = function () { rej(o.error); };
      o.onsuccess = function () {
        var tx = o.result.transaction('k', mode), q = fn(tx.objectStore('k'));
        tx.oncomplete = function () { res(q.result); };
        tx.onerror = function () { rej(tx.error); };
      };
    });
  }
  function logout() { sessionStorage.removeItem('r4lock'); return db('readwrite', function (s) { return s.delete('priv'); }).catch(function () {}); }
  core.logout = function () { logout().then(function () { location.reload(); }); };

  G.fetch = function (input, init) {
    var url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
    if (url.origin !== location.origin || (init && init.method && init.method !== 'GET')) return rawFetch(input, init);
    return rawFetch(input, init).then(function (r) {
      if (!r.ok) return r;
      return r.clone().arrayBuffer().then(function (buf) {
        var u8 = new Uint8Array(buf);
        if (!isLocked(u8)) return r;
        return keyP.then(function (k) { return decrypt(k, u8); }).then(function (plain) {
          return new Response(plain, { status: 200, headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } });
        }, function (e) {
          // kunci di perangkat tidak cocok (mis. kunci dashboard dibuat ulang): keluar dan minta masuk lagi, sekali saja
          if (!sessionStorage.getItem('r4lock_retry')) { sessionStorage.setItem('r4lock_retry', '1'); logout().then(function () { location.reload(); }); }
          throw e;
        });
      });
    });
  };

  var CSS = '#r4lk{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px 20px;overflow:auto;' +
    'color:#e6edf3;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#0a0d14}' +
    // latar: cahaya oranye & biru lembut + grid tipis yang memudar ke tepi (CSS saja, tanpa gambar)
    '#r4lk:before,#r4lk:after{content:"";position:fixed;inset:0;pointer-events:none}' +
    '#r4lk:before{background:radial-gradient(60vmax 60vmax at 0% 0%,rgba(249,115,22,.38),transparent 60%),' +
    'radial-gradient(55vmax 55vmax at 100% 100%,rgba(56,99,235,.32),transparent 60%),radial-gradient(40vmax 40vmax at 90% 10%,rgba(168,85,247,.16),transparent 60%)}' +
    '#r4lk:after{background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);' +
    'background-size:32px 32px;-webkit-mask-image:radial-gradient(circle at 50% 45%,#000 0,transparent 75%);mask-image:radial-gradient(circle at 50% 45%,#000 0,transparent 75%)}' +
    '#r4lk form{position:relative;z-index:1;width:100%;max-width:380px;display:flex;flex-direction:column;gap:14px;padding:28px 22px 24px;border-radius:24px;' +
    'background:rgba(22,27,34,.62);border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);' +
    '-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}' +
    '#r4lk .lg{width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;color:#fff;' +
    'background:linear-gradient(135deg,#fb923c,#ea580c);box-shadow:0 10px 30px rgba(249,115,22,.45);margin-bottom:4px}' +
    '#r4lk .t{font-size:24px;font-weight:700}#r4lk .s{color:#a3adb8;font-size:14px;margin:-8px 0 6px}' +
    '#r4lk label{font-size:14px;color:#a3adb8;display:flex;flex-direction:column;gap:6px}' +
    '#r4lk input{font:inherit;color:inherit;background:rgba(13,17,23,.72);border:1px solid #30363d;border-radius:14px;padding:14px;min-height:50px;box-sizing:border-box}' +
    '#r4lk input:focus{outline:2px solid #f97316;outline-offset:1px;border-color:transparent}' +
    '#r4lk button{font:inherit;font-weight:700;color:#fff;background:linear-gradient(135deg,#fb923c,#ea580c);border:0;border-radius:14px;min-height:52px;cursor:pointer;' +
    'box-shadow:0 10px 24px rgba(234,88,12,.35);margin-top:4px}' +
    '#r4lk button:active{transform:scale(.98)}#r4lk button[disabled]{opacity:.6}#r4lk .e{color:#ff7b72;font-size:14px;min-height:20px;margin:-4px 0}' +
    '#r4lk .f{color:#6e7681;font-size:12px;text-align:center}' +
    '@media (prefers-reduced-transparency:reduce){#r4lk form{background:#161b22;-webkit-backdrop-filter:none;backdrop-filter:none}}';

  function gate(msg) {
    var show = function () {
      if (document.getElementById('r4lk')) return;
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      var el = document.createElement('div'); el.id = 'r4lk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'r4lkT');
      el.innerHTML = '<form autocomplete="on"><div class="lg" aria-hidden="true">R4</div><div class="t" id="r4lkT">Sales Review R4</div><div class="s">Masuk untuk membuka dashboard</div>' +
        '<label>Username<input type="text" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>' +
        '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>' +
        '<div class="e" role="alert" aria-live="polite"></div><button type="submit">Masuk</button><div class="f">Data terkunci · Region 4</div></form>';
      document.body.appendChild(el);
      var f = el.querySelector('form'), err = el.querySelector('.e'), btn = el.querySelector('button');
      if (msg) err.textContent = msg;
      f.username.focus();
      f.addEventListener('submit', async function (ev) {
        ev.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Membuka…';
        try {
          var lock = await (await rawFetch(ROOT + 'lock.json', { cache: 'no-cache' })).json();
          if (f.username.value.trim().toLowerCase() !== lock.user) throw new Error('Username atau password salah');
          var key = await unlock(lock, f.password.value).catch(function () { throw new Error('Username atau password salah'); });
          sessionStorage.setItem('r4lock', '1'); sessionStorage.removeItem('r4lock_retry');
          await db('readwrite', function (s) { return s.put({ key: key, session: true }, 'priv'); }).catch(function () {});
          el.remove(); giveKey(key);
        } catch (e) {
          err.textContent = /salah/.test(e.message) ? e.message : 'Gagal membuka. Cek koneksi lalu coba lagi.';
          btn.disabled = false; btn.textContent = 'Masuk';
        }
      });
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }

  db('readonly', function (s) { return s.get('priv'); }).then(function (v) {
    // selalu minta login: kunci hanya berlaku selama tab/aplikasi ini terbuka (Adee, 25 Des)
    if (v && v.key && sessionStorage.getItem('r4lock')) giveKey(v.key);
    else { if (v) logout(); gate(sessionStorage.getItem('r4lock_retry') ? 'Silakan masuk lagi.' : ''); }
  }, function () { gate(''); });
})(typeof window !== 'undefined' ? window : globalThis);
