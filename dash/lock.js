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

  var CSS = '#r4lk{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;' +
    'background:#0d1117;color:#e6edf3;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#r4lk form{width:100%;max-width:360px;display:flex;flex-direction:column;gap:12px}' +
    '#r4lk .t{font-size:22px;font-weight:700}#r4lk .s{color:#8b949e;font-size:14px;margin:-6px 0 6px}' +
    '#r4lk label{font-size:14px;color:#8b949e;display:flex;flex-direction:column;gap:6px}' +
    '#r4lk input[type=text],#r4lk input[type=password]{font:inherit;color:inherit;background:#161b22;border:1px solid #30363d;border-radius:12px;padding:14px;min-height:48px;box-sizing:border-box}' +
    '#r4lk input:focus{outline:2px solid #f97316;outline-offset:1px}' +
    '#r4lk .r{flex-direction:row;align-items:center;gap:10px;color:#e6edf3;min-height:44px}#r4lk .r input{width:20px;height:20px;accent-color:#f97316}' +
    '#r4lk button{font:inherit;font-weight:700;color:#fff;background:#f97316;border:0;border-radius:12px;min-height:50px;cursor:pointer}' +
    '#r4lk button[disabled]{opacity:.6}#r4lk .e{color:#ff7b72;font-size:14px;min-height:20px}';

  function gate(msg) {
    var show = function () {
      if (document.getElementById('r4lk')) return;
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      var el = document.createElement('div'); el.id = 'r4lk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'r4lkT');
      el.innerHTML = '<form autocomplete="on"><div class="t" id="r4lkT">Sales Review R4</div><div class="s">Masuk untuk membuka dashboard</div>' +
        '<label>Username<input type="text" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>' +
        '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>' +
        '<label class="r"><input type="checkbox" name="keep" checked>Ingat di perangkat ini</label>' +
        '<div class="e" role="alert" aria-live="polite"></div><button type="submit">Masuk</button></form>';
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
          var keep = f.keep.checked;
          sessionStorage.setItem('r4lock', '1'); sessionStorage.removeItem('r4lock_retry');
          await db('readwrite', function (s) { return s.put({ key: key, session: !keep }, 'priv'); }).catch(function () {});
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
    if (v && v.key && (!v.session || sessionStorage.getItem('r4lock'))) giveKey(v.key);
    else { if (v) logout(); gate(sessionStorage.getItem('r4lock_retry') ? 'Silakan masuk lagi.' : ''); }
  }, function () { gate(''); });
})(typeof window !== 'undefined' ? window : globalThis);
