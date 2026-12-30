/* ux.js v3 (22 Des 2026): lapisan UI/UX bersama untuk semua dashboard (Operator, Bolttech, Financing,
   Google Review, Racing Apple, menu). Hanya tampilan: tidak mengubah data, angka, isi sel, filter,
   sort, Capture HD atau dataset. Salinan identik di tiap folder repo + file ux.js tiap artifact.
   Prinsip dari video UI/UX: respon saat disentuh, gerak pakai spring, kaca buram, sudut konsentris,
   latar diredupkan saat popup, popup tumbuh dari tombol yang diketuk, angka rata (tabular),
   "tunjukkan, jangan daftar" (bar pencapaian), tepi tabel yang terpotong memberi tanda bisa digeser. */
(function () {
  if (window.__uxLayer) return; window.__uxLayer = 1;
  var D = document, H = D.documentElement;
  var SPRING = 'cubic-bezier(.34,1.56,.64,1)';
  var css = [
    ':root{--ux-spring:' + SPRING + ';--ux-ok:#5fe0b8;--ux-warn:#f2c26b;--ux-bad:#ff8a80}',
    /* tipografi angka: rata kolom, angka besar lebih rapat */
    'table td,table th,[class*="-big"],[class*="-gnum"],[class*="kpi-v"],[class*="kpi__val"],[class*="-val"]{font-variant-numeric:tabular-nums}',
    '[class*="-big"],[class*="-gnum"],[class*="kpi-v"],[class*="kpi__val"]{letter-spacing:-.025em}',
    'h1,h2{letter-spacing:-.015em}',
    /* respon saat disentuh + spring saat dilepas */
    'button,[role="button"],summary,a.dash-bnav-i,.dash-bnav-i,.dash-bnav-back,[class*="-capb"],[class*="-cbtn"],select{-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    'button,[role="button"],summary,.dash-bnav-i,.dash-bnav-back,[class*="-capb"],[class*="-cbtn"],.ux-card{transition:scale .45s var(--ux-spring),background-color .2s,color .2s,border-color .2s,box-shadow .25s,opacity .2s}',
    ':is(button,[role="button"],summary,.dash-bnav-i,.dash-bnav-back,[class*="-capb"],[class*="-cbtn"]):active:not(:disabled){scale:.95;transition-duration:.06s}',
    '.ux-card:active{scale:.985;transition-duration:.06s}',
    ':focus-visible{outline:2px solid #ff8c42;outline-offset:2px;border-radius:6px}',
    /* popup Capture HD: latar diredupkan + buram, kartu tumbuh dari tombol, sudut konsentris */
    '[class*="-capwrap"]{background:rgba(5,8,14,.72)!important;-webkit-backdrop-filter:blur(10px) saturate(140%);backdrop-filter:blur(10px) saturate(140%)}',
    '[class*="-capcard"]{border-radius:24px!important;animation:ux-grow .5s var(--ux-spring) both}',
    '[class*="-capwrap"][hidden] [class*="-capcard"]{animation:none}',
    '@keyframes ux-grow{from{opacity:0;transform:translate(var(--ux-dx,0px),var(--ux-dy,24px)) scale(.55)}60%{opacity:1}to{opacity:1;transform:none}}',
    /* kaca buram pada bar bawah dan header beku (GitHub Pages) */
    '.dash-bnav{background:rgba(13,17,23,.62)!important;-webkit-backdrop-filter:blur(30px) saturate(180%)!important;backdrop-filter:blur(30px) saturate(180%)!important}',
    '.dash-hdr.dash-hdr-fix{background-color:rgba(20,24,36,.78)!important;-webkit-backdrop-filter:blur(30px) saturate(180%)!important;backdrop-filter:blur(30px) saturate(180%)!important}',
    '.dash-back{-webkit-backdrop-filter:blur(30px) saturate(180%);backdrop-filter:blur(30px) saturate(180%)}',
    /* tepi kanan memudar = masih ada kolom/tombol di kanan, geser */
    '.ux-sx.ux-r{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 34px),rgba(0,0,0,.15));mask-image:linear-gradient(to right,#000 calc(100% - 34px),rgba(0,0,0,.15))}',
    '.ux-sx{overscroll-behavior-x:contain;scroll-behavior:smooth}',
    /* bar pencapaian di sel % Ach (gambar latar, isi sel tidak berubah) */
    'td.ux-bar{background-image:linear-gradient(var(--ux-c),var(--ux-c)),linear-gradient(rgba(127,127,127,.16),rgba(127,127,127,.16));background-repeat:no-repeat;background-size:calc((100% - 16px) * var(--ux-p)) 3px,calc(100% - 16px) 3px;background-position:8px calc(100% - 3px),8px calc(100% - 3px)}',
    /* v2: filter ringkas di HP ("Filter lainnya"); semua filter tetap ada */
    '.ux-morebtn{display:none;align-items:center;gap:6px;font:600 12.5px/1.2 inherit;font-family:inherit;color:inherit;background:color-mix(in srgb,currentColor 8%,transparent);border:1px dashed color-mix(in srgb,currentColor 35%,transparent);border-radius:999px;padding:7px 12px;cursor:pointer}',
    '.ux-morebtn b{font-weight:700;color:#ff8c42}',
    '.ux-morebtn .ux-chev{display:inline-block;transition:rotate .45s var(--ux-spring)}.ux-col.ux-open .ux-morebtn .ux-chev{rotate:180deg}',
    '@media (max-width:700px){.ux-morebtn{display:inline-flex}.ux-col:not(.ux-open)>.ux-more{display:none!important}.ux-col.ux-open>.ux-more{animation:ux-drop .45s var(--ux-spring) both}}',
    '@keyframes ux-drop{from{opacity:0;transform:translateY(-6px) scale(.96)}to{opacity:1;transform:none}}',
    /* v2: sorotan geser di grup tombol (tab, filter, bar bawah) */
    '.ux-seg{position:relative}','.ux-segi{isolation:isolate}',
    
    '.ux-ind{position:absolute;left:0;top:0;z-index:-1;will-change:transform;pointer-events:none;transition:transform .5s var(--ux-spring),width .5s var(--ux-spring),height .5s var(--ux-spring),opacity .2s}',
    '.ux-sliding>.ux-act{background:transparent!important;box-shadow:none!important;border-color:transparent!important}',
    /* v2: ikon hidup: memantul saat ditekan, ikon tab aktif "pop" */
    ':is(button,.dash-bnav-i,[class*="-cbtn"]) svg{transition:scale .45s var(--ux-spring),rotate .45s var(--ux-spring)}',
    ':is(button,.dash-bnav-i,[class*="-cbtn"]):active svg{scale:.8;rotate:-8deg;transition-duration:.08s}',
    '.dash-bnav-i.on svg,.ux-act svg{animation:ux-pop .6s var(--ux-spring)}',
    '@keyframes ux-pop{0%{scale:.6}60%{scale:1.15}100%{scale:1}}',
    /* v2: latar hidup (cahaya lembut yang bergerak pelan) */
    '.ux-sky{position:fixed;inset:-20vmax;z-index:2;pointer-events:none;opacity:.5;will-change:transform;background:radial-gradient(34vmax 34vmax at 22% 18%,rgba(255,140,66,.10),transparent 70%),radial-gradient(40vmax 40vmax at 80% 70%,rgba(80,150,255,.09),transparent 70%);animation:ux-drift 38s ease-in-out infinite alternate}',
    '@keyframes ux-drift{from{transform:translate3d(-4vmax,-2vmax,0) rotate(0deg)}to{transform:translate3d(4vmax,3vmax,0) rotate(8deg)}}',
    '@media print{.ux-sky,.ux-morebtn{display:none!important}.ux-col>.ux-more{display:revert!important}}',
    /* v2: jarak: ritme 8/12 px di HP, satu tepi kiri */
    '@media (max-width:700px){#dash-root{--dash-gutter:12px}.bv-pills,.fx-pills,.ra-topr,.gx .ctl{gap:8px!important}p{line-height:1.5}}',
    '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.ux-sky{display:none!important}}',
    '@media print{td.ux-bar{background-image:none!important}.ux-sx.ux-r{-webkit-mask-image:none;mask-image:none}}'
  ].join('\n');
  var st = D.createElement('style'); st.id = 'ux-layer'; st.textContent = css; (D.head || H).appendChild(st);

  /* popup tumbuh dari titik ketukan terakhir */
  D.addEventListener('pointerdown', function (e) {
    H.style.setProperty('--ux-dx', Math.round(e.clientX - innerWidth / 2) + 'px');
    H.style.setProperty('--ux-dy', Math.round(e.clientY - innerHeight / 2) + 'px');
  }, true);

  /* tanda geser: elemen yang bisa digeser ke samping (tabel, baris tombol, bar bawah) */
  function edge(el) {
    var more = el.scrollWidth - el.clientWidth - el.scrollLeft > 4;
    el.classList.toggle('ux-r', more);
  }
  function scanScroll(root) {
    var cand = root.querySelectorAll('table, .dash-bnav-track, .ra-topr, .fx-pills, .ctl');
    for (var i = 0; i < cand.length; i++) {
      var el = cand[i];
      if (el.tagName === 'TABLE') { // naik maks 3 tingkat ke wadah yang bisa digeser
        var p = el.parentElement, n = 0; el = null;
        while (p && n < 3) { var ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll') { el = p; break; } p = p.parentElement; n++; }
        if (!el) continue;
      }
      if (!el.__uxsx) { el.__uxsx = 1; el.classList.add('ux-sx'); el.addEventListener('scroll', function () { edge(this); }, { passive: true }); }
      edge(el);
    }
  }

  /* bar pencapaian: kolom yang judulnya "Ach" / data-field="ach" */
  var RE_H = /(^|[^a-z])ach([^a-z]|$)/i, RE_V = /(-?\d+(?:[.,]\d+)?)\s*%/;
  function headCols(table) {
    var th = table.tHead; if (!th) return null;
    var grid = [], cols = {};
    for (var r = 0; r < th.rows.length; r++) {
      grid[r] = grid[r] || []; var c = 0, cells = th.rows[r].cells;
      for (var k = 0; k < cells.length; k++) {
        while (grid[r][c]) c++;
        var cell = cells[k], cs = cell.colSpan || 1, rs = cell.rowSpan || 1;
        for (var y = 0; y < rs; y++) { grid[r + y] = grid[r + y] || []; for (var x = 0; x < cs; x++) grid[r + y][c + x] = cell; }
        c += cs;
      }
    }
    var last = grid[grid.length - 1] || [];
    for (var i = 0; i < last.length; i++) {
      var h = last[i]; if (!h) continue;
      var t = (h.textContent || '').trim();
      if ((RE_H.test(t) && !/gap|butuh/i.test(t)) || h.getAttribute('data-field') === 'ach') cols[i] = 1;
    }
    return cols;
  }
  function barTable(table) {
    var cols = headCols(table); if (!cols) return;
    var any = false; for (var k in cols) { any = true; break; }
    var bodies = table.tBodies;
    for (var b = 0; b < bodies.length; b++) {
      var rows = bodies[b].rows;
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].cells, c = 0;
        for (var j = 0; j < cells.length; j++) {
          var td = cells[j], on = false;
          if (any && cols[c] && !td.querySelector('[class*="mini"],[class*="bar"],svg,canvas')) {
            var m = RE_V.exec(td.textContent || '');
            if (m) {
              var v = parseFloat(m[1].replace(',', '.'));
              if (isFinite(v)) {
                on = true;
                td.style.setProperty('--ux-p', Math.max(0, Math.min(1, v / 100)).toFixed(3));
                // warna ikut warna teks sel (ambang tiap dashboard sudah ada di sana)
                td.style.setProperty('--ux-c', 'color-mix(in srgb,currentColor 75%,transparent)');
              }
            }
          }
          if (on !== td.classList.contains('ux-bar')) td.classList.toggle('ux-bar', on);
          c += td.colSpan || 1;
        }
      }
    }
  }

  /* kartu yang bisa diketuk (menu): beri respon tekan */
  function cards(root) {
    var a = root.querySelectorAll('a[href][class*="card"],[class*="card"][data-href],[class*="tile"][href]');
    for (var i = 0; i < a.length; i++) a[i].classList.add('ux-card');
  }


  /* v2: filter ringkas: di HP hanya filter utama yang tampil, sisanya di balik "Filter lainnya" */
  var MAIN = /territory|tsh|tanggal review|data s\/d|store|periode|region/i;
  function morePills(root) {
    var cs = root.querySelectorAll('.bv-pills,.fx-pills');
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i]; if (c.__uxmore) { countMore(c); continue; }
      var kids = c.children, more = [];
      for (var k = 0; k < kids.length; k++) {
        var el = kids[k], tag = el.tagName;
        if (tag === 'SMALL' || tag === 'SCRIPT' || el.classList.contains('ux-morebtn')) continue; // pesan error PDF tetap terlihat
        var sel = el.querySelector('select,input');
        var label = ((sel && sel.getAttribute('aria-label')) || '') + ' ' + (el.textContent || '').slice(0, 30);
        if (!MAIN.test(label)) more.push(el);
      }
      if (more.length < 2) continue;
      c.__uxmore = 1; c.classList.add('ux-col');
      for (var m = 0; m < more.length; m++) more[m].classList.add('ux-more');
      var b = D.createElement('button'); b.type = 'button'; b.className = 'ux-morebtn'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () { var w = this.parentElement, o = !w.classList.contains('ux-open'); w.classList.toggle('ux-open', o); this.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      c.appendChild(b); c.__uxbtn = b;
      c.addEventListener('change', function () { countMore(this); });
      countMore(c);
    }
  }
  function countMore(c) {
    var n = 0, s = c.querySelectorAll('.ux-more select');
    for (var i = 0; i < s.length; i++) if (s[i].selectedIndex > 0 && !/pdf/i.test(s[i].getAttribute('aria-label') || '')) n++;
    var h = 'Filter lainnya' + (n ? ' <b>· ' + n + ' aktif</b>' : '') + ' <span class="ux-chev">▾</span>';
    if (c.__uxbtn && c.__uxbtn.innerHTML !== h) c.__uxbtn.innerHTML = h;
  }

  /* v2: sorotan geser: grup tombol dengan satu yang aktif */
  var lastPos = {};
  function isAct(el) {
    return el.classList.contains('on') || el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true' ||
      el.getAttribute('aria-selected') === 'true' || (el.hasAttribute('aria-current') && el.getAttribute('aria-current') !== 'false');
  }
  function segKey(p) { return (p.id || p.className.replace(/\bux-\S+/g, '').trim()) + '#' + Array.prototype.indexOf.call(p.parentElement ? p.parentElement.children : [], p); }
  function segs(root) {
    var cand = root.querySelectorAll('.on,.active,[aria-pressed="true"],[aria-selected="true"],[aria-current]:not([aria-current="false"])');
    var seen = [];
    for (var i = 0; i < cand.length; i++) {
      var a = cand[i]; if (a.tagName !== 'BUTTON' && a.tagName !== 'A') continue;
      var p = a.parentElement; if (!p || seen.indexOf(p) >= 0) continue; seen.push(p);
      var items = [], act = [];
      for (var k = 0; k < p.children.length; k++) { var ch = p.children[k]; if (ch.tagName === 'BUTTON' || ch.tagName === 'A') { items.push(ch); if (isAct(ch)) act.push(ch); } }
      if (items.length < 2 || act.length !== 1) continue;
      // hanya baris atau kolom tombol (bukan kalender/grid), dan bukan menu yang punya animasi sendiri
      var row = items.every(function (e) { return e.offsetTop === items[0].offsetTop; }), colm = items.every(function (e) { return e.offsetLeft === items[0].offsetLeft; });
      if (!row && !colm) continue;
      if (p.closest('.snav,.sidebar,[class*="calendar"],[class*="cal-"],.tabbar,.op-fbar')) continue;
      a = act[0];
      var acs = getComputedStyle(a), ap = acs.position || 'static'; if (ap !== 'static' && ap !== 'relative') continue;
      if (!a.offsetWidth) continue;
      if ((getComputedStyle(p).position || 'static') === 'static') p.classList.add('ux-seg'); p.classList.add('ux-segi');
      for (var j = 0; j < items.length; j++) items[j].classList.toggle('ux-act', items[j] === a);
      var ind = p.__uxind; if (!ind || ind.parentElement !== p) { ind = D.createElement('span'); ind.className = 'ux-ind'; ind.setAttribute('aria-hidden', 'true'); p.appendChild(ind); p.__uxind = ind; }
      var key = segKey(p), pos = { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight };
      var prev = lastPos[key];
      // salin tampilan tombol aktif ke sorotan
      var bg = acs.backgroundImage !== 'none' ? acs.backgroundImage : acs.backgroundColor;
      ind.style.background = bg; ind.style.borderRadius = acs.borderRadius; ind.style.boxShadow = acs.boxShadow;
      var moved = prev && (prev.x !== pos.x || prev.y !== pos.y || prev.w !== pos.w);
      if (!ind.__placed && prev) { ind.style.transition = 'none'; place(ind, prev); ind.offsetWidth; ind.style.transition = ''; }
      ind.__placed = 1; place(ind, pos); lastPos[key] = pos;
      if (moved && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) {
        p.classList.add('ux-sliding'); clearTimeout(p.__uxt);
        p.__uxt = setTimeout(function (q) { return function () { q.classList.remove('ux-sliding'); }; }(p), 420);
      }
    }
  }
  function place(ind, r) { ind.style.width = r.w + 'px'; ind.style.height = r.h + 'px'; ind.style.transform = 'translate(' + r.x + 'px,' + r.y + 'px)'; }

  /* v2: latar hidup */
  function sky() { if (!D.querySelector('.ux-sky') && D.body) { var s = D.createElement('div'); s.className = 'ux-sky'; s.setAttribute('aria-hidden', 'true'); D.body.appendChild(s); } }

  var busy = false;
  function run() {
    busy = false;
    try { var t = D.querySelectorAll('table'); for (var i = 0; i < t.length; i++) barTable(t[i]); } catch (e) { console.error('ux bars', e); }
    try { scanScroll(D); } catch (e) { console.error('ux scroll', e); }
    try { cards(D); } catch (e) { console.error('ux cards', e); }
    try { morePills(D); } catch (e) { console.error('ux more', e); }
    try { segs(D); } catch (e) { console.error('ux seg', e); }
    try { sky(); } catch (e) { console.error('ux sky', e); }
  }
  function schedule() { if (!busy) { busy = true; setTimeout(run, 120); } }
  new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.type === 'attributes') {
        if (r.attributeName !== 'class') { schedule(); return; }
        var strip = function (v) { return (v || '').replace(/(^|\s)ux-\S+/g, '').trim(); };
        if (strip(r.oldValue) !== strip(r.target.getAttribute('class'))) { schedule(); return; } // abaikan kelas ux- milik sendiri
        continue;
      }
      if (r.addedNodes.length || r.type === 'characterData') { schedule(); return; }
    }
  }).observe(D.body || H, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'aria-pressed', 'aria-selected', 'aria-current'] });
  // geser sorotan langsung setelah tombol diketuk (tanpa menunggu jeda)
  D.addEventListener('click', function () { setTimeout(function () { try { segs(D); } catch (e) {} }, 30); }, true);
  addEventListener('resize', schedule);
  schedule();
})();
