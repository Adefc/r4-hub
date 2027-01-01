/* Static runtime for the dashboards on this site.
 * Implements the small `dash` API the dashboard pages use (data, calc, draw,
 * onData, params, setLink) on top of plain data files in each folder's data/.
 * Each page folder has: index.html (this loader), page.html (the dashboard),
 * its script files, data/ and datasets.json (dataset id -> file). */
(function () {
  'use strict';
  var DATA = {};      // id -> {status, data, columns, meta, message}
  var CALCS = {};     // id -> {inputs, fn, title, description, value, columns, valid, usesParams, status, message}
  var DRAWS = {};     // name -> fn | {mount, update, unmount}
  var ONDATA = [];
  var PARAMS = {}, DEFAULTS = {};
  var ROOT = null, BOOTED = false, GEN = 0, CALC_STACK = [];
  var FAILED = [];
  var DASH_DIR = document.currentScript ? new URL('./', document.currentScript.src).href : '../dash/';  // folder dash.js (untuk skin.css)
  var ELSTATE = new WeakMap(); // el -> {gen, made, mounted, width}

  function isRows(v) { return Array.isArray(v); }
  function colsOf(rows) {
    if (rows && rows.columns) return rows.columns.slice();
    if (isRows(rows) && rows.length && rows[0] && typeof rows[0] === 'object') return Object.keys(rows[0]);
    return [];
  }

  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    var head = text.slice(0, text.indexOf('\n') < 0 ? text.length : text.indexOf('\n'));
    var cnt = function (c) { return head.split(c).length - 1; };
    var delim = ',', best = cnt(',');
    if (cnt(';') > best) { delim = ';'; best = cnt(';'); }
    if (cnt('\t') > best) { delim = '\t'; }
    var rows = d3.dsvFormat(delim).parse(text, function (r) {
      for (var k in r) { if (r[k] === '') r[k] = null; else if (typeof r[k] === 'string') r[k] = r[k].replace(/\r$/, ''); }
      return r;
    });
    rows.columns = rows.columns.map(function (c) { return c.replace(/\r$/, ''); });
    return rows;
  }

  // loading bar: share of files fetched (datasets + page), shown in #dash-loading
  var LTOT = 2, LDONE = 0;
  function bump() {
    LDONE++; var el = document.getElementById('dash-loading'); if (!el) return;
    el.style.setProperty('--p', Math.min(1, LDONE / LTOT).toFixed(3));
    var st = el.querySelector('.dl-st'); if (st) st.textContent = LDONE >= LTOT ? 'Menyiapkan tampilan…' : 'Memuat data ' + LDONE + ' dari ' + LTOT;
  }
  // loading screen untuk HP: logo, nama dashboard, bar tebal, status
  function loaderUI(el) {
    if (!el || el.querySelector('.dl-bar')) return;
    var name = (document.title || 'Dashboard').split(/\s[—–-]\s/)[0].replace(/\s*(Performance\s*)?Dashboard\s*$/i, '') || 'Dashboard';
    el.innerHTML = '<div class="dl-logo">R4</div><div class="dl-name"></div><div class="dl-bar"><i></i></div><div class="dl-st">Membuka dashboard…</div>';
    el.querySelector('.dl-name').textContent = name;
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  }
  // Nama store dari sistem terpotong 30-35 huruf ("IBOX LIPPO MALL KUTA (KUTA ICO"): buang kurung yang tidak ditutup dan potongan huruf setelah ")"
  var NAME_KEYS = ['store', 'site_desc', 'store_name', 'name'];
  function cleanName(v) {
    if (typeof v !== 'string' || v.indexOf('(') < 0) return v;
    var o = (v.split('(').length > v.split(')').length) ? v.replace(/\s*\([^()]*$/, '') : v;
    return o.replace(/\)\s+[A-Z]{1,3}$/, ')').trim() || v;
  }
  function fixName(r) { if (r && typeof r === 'object') NAME_KEYS.forEach(function (k) { if (typeof r[k] === 'string') r[k] = cleanName(r[k]); }); }
  window.DashCleanName = cleanName;
  function load(base, sets) {
    var ids = Object.keys(sets);
    LTOT = ids.length;
    return Promise.all(ids.map(function (id) {
      var s = sets[id];
      var url = base + s.file + '?v=' + encodeURIComponent(s.updated || '');
      var get = function (n) {
        return fetch(url, { cache: 'no-cache' }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + s.file);
          return r.text();
        }).catch(function (e) {
          if (n <= 0) throw e;
          return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return get(n - 1); });
        });
      };
      return get(3).then(function (t) {
        bump();
        var data, meta = null;
        if (s.format === 'csv' || s.format === 'tsv') data = parseCSV(t);
        else if (s.format === 'json') {
          var j = JSON.parse(t);
          if (Array.isArray(j)) data = j;
          else if (j && typeof j === 'object' && (Array.isArray(j.rows) || Array.isArray(j.data) || Array.isArray(j.results))) {
            data = j.rows || j.data || j.results; meta = j.meta || null;
          } else data = j;
        } else data = t;
        if (Array.isArray(data)) data.forEach(fixName);
        DATA[id] = { status: 'ok', data: data, columns: colsOf(data), meta: meta, message: null };
      }).catch(function (e) {
        console.error(e);
        FAILED.push(s.file + ' (' + String(e.message || e) + ')');
        DATA[id] = { status: 'error', data: [], columns: [], meta: null, message: String(e.message || e) };
      });
    }));
  }

  function valueOf(id) {
    if (CALCS[id]) { computeCalc(id); var c = CALCS[id]; return c.status === 'ok' ? c.value : null; }
    var d = DATA[id];
    if (!d || d.status !== 'ok') return [];
    return typeof d.data === 'string' ? [] : d.data;
  }

  function computeCalc(id) {
    var c = CALCS[id];
    if (c.valid) return;
    if (CALC_STACK.indexOf(id) >= 0) { c.status = 'error'; c.message = 'cycle'; c.value = null; return; }
    CALC_STACK.push(id); c.usesParams = false;
    try {
      var args = (c.inputs || []).map(valueOf);
      var bad = (c.inputs || []).filter(function (i) { var d = CALCS[i] || DATA[i]; return !d || d.status !== 'ok'; });
      if (bad.length) { c.status = (DATA[bad[0]] || CALCS[bad[0]] || {}).status || 'missing'; c.value = null; c.message = 'input ' + bad[0]; }
      else { c.value = c.fn.apply(null, args); c.status = 'ok'; c.message = null; }
    } catch (e) {
      console.error('calc ' + id, e); c.status = 'error'; c.message = String(e && e.message || e); c.value = null;
    }
    CALC_STACK.pop();
    c.valid = true;
  }

  function invalidateForParams() {
    var dirty = {}, changed = true;
    Object.keys(CALCS).forEach(function (id) { if (CALCS[id].usesParams) dirty[id] = true; });
    while (changed) {
      changed = false;
      Object.keys(CALCS).forEach(function (id) {
        if (dirty[id]) return;
        if ((CALCS[id].inputs || []).some(function (i) { return dirty[i]; })) { dirty[id] = true; changed = true; }
      });
    }
    Object.keys(dirty).forEach(function (id) { CALCS[id].valid = false; });
  }

  function visible(el) { return el.isConnected && !el.closest('[hidden]') && !(el.parentElement && el.parentElement.closest('[data-draw]')); }

  function drawEl(name, el) {
    var spec = DRAWS[name]; if (!spec) return;
    var st = ELSTATE.get(el) || {};
    st.gen = GEN; st.width = Math.round(el.clientWidth);
    ELSTATE.set(el, st);
    try {
      if (typeof spec === 'function') spec.call(el, el);
      else {
        if (!st.mounted) { el.replaceChildren(); st.made = spec.mount ? spec.mount(el) : undefined; st.mounted = true; }
        if (spec.update) spec.update(el, st.made);
      }
    } catch (e) {
      console.error('draw ' + name, e);
      if (typeof spec === 'object' && st.mounted) { try { spec.unmount && spec.unmount(el, st.made); } catch (e2) {} st.mounted = false; }
    }
    if (window.ResizeObserver && !st.ro) { st.ro = true; RO.observe(el); }
  }

  function drawName(name) {
    if (!ROOT) return;
    ROOT.querySelectorAll('[data-draw]').forEach(function (el) {
      if (el.getAttribute('data-draw') === name && visible(el)) drawEl(name, el);
    });
  }

  function drawAll() {
    if (!BOOTED) return;
    GEN++;
    ONDATA.slice().forEach(function (fn) { try { fn(); } catch (e) { console.error('onData', e); } });
    ROOT.querySelectorAll('[data-draw]').forEach(function (el) {
      if (visible(el)) drawEl(el.getAttribute('data-draw'), el);
    });
  }

  function drawPending() {
    if (!BOOTED) return;
    ROOT.querySelectorAll('[data-draw]').forEach(function (el) {
      var st = ELSTATE.get(el);
      if ((!st || st.gen !== GEN) && visible(el)) drawEl(el.getAttribute('data-draw'), el);
    });
  }

  var pendingAll = false, pendingSome = false;
  function schedule(all) {
    if (all) pendingAll = true; else pendingSome = true;
    requestAnimationFrame(function () {
      if (pendingAll) { pendingAll = pendingSome = false; drawAll(); }
      else if (pendingSome) { pendingSome = false; drawPending(); }
    });
  }

  var RO = window.ResizeObserver ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var el = en.target, st = ELSTATE.get(el);
      if (!st || !visible(el)) return;
      var w = Math.round(el.clientWidth);
      if (Math.abs(w - st.width) > 1) { st.width = w; drawEl(el.getAttribute('data-draw'), el); }
    });
  }) : null;

  var lastRootW = 0;
  var dash = {
    data: function (id) {
      if (CALCS[id]) {
        computeCalc(id);
        var c = CALCS[id];
        if (CALC_STACK.length) { /* reading a calc from a calc */ }
        return { status: c.status, data: c.status === 'ok' ? c.value : null, columns: colsOf(c.value), message: c.message, refreshing: false, truncated: false, meta: null };
      }
      var d = DATA[id];
      if (!d) return { status: 'missing', data: [], columns: [], message: 'Dataset ' + id + ' tidak ada', refreshing: false, truncated: false, meta: null };
      return { status: d.status, data: d.data, columns: d.columns, message: d.message, refreshing: false, truncated: false, meta: d.meta };
    },
    calc: function (id, o) {
      (window.__CALC_IDS = window.__CALC_IDS || []).push(id);
      CALCS[id] = { inputs: o.inputs || [], fn: o.fn, title: o.title, description: o.description, valid: false, status: 'loading', value: null };
    },
    loader: function () {},
    onData: function (fn) { ONDATA.push(fn); if (BOOTED) { try { fn(); } catch (e) { console.error(e); } } else { try { fn(); } catch (e) { console.error(e); } } },
    draw: function (name, fn) {
      if (fn === undefined) { if (BOOTED) drawName(name); return; }
      DRAWS[name] = fn;
      if (BOOTED) drawName(name);
    },
    params: function () {
      if (CALC_STACK.length) CALCS[CALC_STACK[CALC_STACK.length - 1]].usesParams = true;
      return Object.assign({}, PARAMS);
    },
    setParams: function (o) {
      Object.keys(o || {}).forEach(function (k) { if (o[k] === null || o[k] === undefined) delete PARAMS[k]; else PARAMS[k] = o[k]; });
      saveParams(); invalidateForParams(); schedule(true);
    },
    resetParams: function () { PARAMS = Object.assign({}, DEFAULTS); saveParams(); invalidateForParams(); schedule(true); },
    setLink: function (name) { try { history.replaceState(null, '', name ? '#' + name : location.pathname + location.search); } catch (e) {} },
    refresh: function () {},
    colors: ['#3b82f6', '#f97316', '#10b981', '#a855f7', '#ef4444', '#eab308', '#06b6d4', '#ec4899'],
    loading: function () { return false; }
  };

  function saveParams() {
    try {
      var u = new URL(location.href);
      var diff = {};
      Object.keys(PARAMS).forEach(function (k) { if (DEFAULTS[k] !== PARAMS[k]) diff[k] = PARAMS[k]; });
      Object.keys(DEFAULTS).forEach(function (k) { if (!(k in PARAMS)) diff[k] = null; });
      if (Object.keys(diff).length) u.searchParams.set('f', JSON.stringify(diff)); else u.searchParams.delete('f');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function readParams() {
    PARAMS = Object.assign({}, DEFAULTS);
    try {
      var f = new URL(location.href).searchParams.get('f');
      if (f) { var o = JSON.parse(f); Object.keys(o).forEach(function (k) { if (o[k] === null) delete PARAMS[k]; else PARAMS[k] = o[k]; }); }
    } catch (e) {}
  }

  window.dash = dash;
  window.claude = window.claude || {
    use: function (name) {
      if (name !== 'downloads') return Promise.reject(new Error('Tidak tersedia: ' + name));
      return Promise.resolve({
        save: function (o) {
          var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: o.mime || (/\.pdf$/i.test(o.filename) ? 'application/pdf' : 'application/octet-stream') });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = o.filename || 'download';
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
          return Promise.resolve(true);
        }
      });
    }
  };

  function runScripts(holder, base) {
    var scripts = Array.prototype.slice.call(holder.querySelectorAll('script'));
    return scripts.reduce(function (p, s) {
      return p.then(function () {
        var src = s.getAttribute('src');
        var get = src ? fetch(base + src, { cache: 'no-cache' }).then(function (r) { return r.text(); }) : Promise.resolve(s.textContent);
        return get.then(function (code) {
          var n = document.createElement('script');
          n.textContent = '(function(){\n' + code + '\n})();\n//# sourceURL=' + (src || 'inline-script.js');
          s.replaceWith(n);
        });
      });
    }, Promise.resolve());
  }

  window.DashBoot = function (opt) {
    ROOT = document.getElementById('dash-root');
    var base = opt.base || './';
    var status = document.getElementById('dash-loading');
    // skin menu (2 Jan 2027): dash/skin.css + <menu>/skin.css di akhir body supaya menang atas <style> halaman
    if (opt.skin) [DASH_DIR + 'skin.css?v=1', base + 'skin.css?v=1'].forEach(function (h) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.body.appendChild(l);
    });
    loaderUI(status);
    return Promise.all([
      fetch(base + 'datasets.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
      fetch(base + 'page.html', { cache: 'no-cache' }).then(function (r) { return r.text(); })
    ]).then(function (res) {
      var cfg = res[0], html = res[1];
      DEFAULTS = cfg.params || {}; readParams();
      if (cfg.title) document.title = cfg.title;
      return load(base + 'data/', cfg.datasets).then(function () { return html; });
    }).then(function (html) {
      ROOT.innerHTML = html;
      return runScripts(ROOT, base);
    }).then(function () {
      if (status) { status.style.setProperty('--p', '1'); status.classList.add('is-done'); setTimeout(function () { status.remove(); }, 450); }
      if (FAILED.length) {
        var b = document.createElement('div'); b.className = 'dash-warn';
        b.textContent = 'Sebagian data gagal dimuat: ' + FAILED.join(', ') + '. Coba muat ulang halaman.';
        document.body.insertBefore(b, ROOT);
      }
      BOOTED = true;
      try { window.DashBottomNav && window.DashBottomNav(ROOT); } catch (e) { console.error('bottom nav', e); }
      try { window.DashFreezeHeader && window.DashFreezeHeader(ROOT); } catch (e) { console.error('freeze header', e); }
      drawAll();
      lastRootW = ROOT.clientWidth;
      new MutationObserver(function (recs) {
        var need = false;
        recs.forEach(function (r) {
          if (r.type === 'attributes') { if ((r.oldValue !== null) !== r.target.hasAttribute('hidden')) need = true; }
          else if (r.addedNodes.length) need = true;
        });
        if (need) schedule(false);
      }).observe(ROOT, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
      window.addEventListener('resize', function () {
        var w = ROOT.clientWidth;
        if (Math.abs(w - lastRootW) > 1) { lastRootW = w; schedule(true); }
      });
      if (location.hash) {
        var t = document.getElementById(location.hash.slice(1));
        if (t) setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 300);
      }
    }).catch(function (e) {
      console.error(e);
      if (status) status.textContent = 'Gagal memuat dashboard: ' + (e.message || e);
    });
  };
})();

/* Bottom section bar: replaces each page's side menu with a horizontal bar fixed at the bottom. */
(function () {
  var LAYOUTS = [
    { side: '.ra-side', nav: '.ra-nav', item: '.ra-navi', cls: 'dl-ra' },
    { side: '.fx-side', nav: '.fx-nav', item: '.fx-nav a', cls: 'dl-fx' },
    { side: '.bv-side', nav: '.bv-nav', item: '.bv-nav a', cls: 'dl-bv' },
    { side: '#sidemenu', nav: null, item: '#sidemenu .sb-i', cls: 'dl-gx' },
    { side: '.lb-navsrc', nav: '.lb-navsrc', item: '.lb-navsrc a', cls: 'dl-lb' }
  ];
  function targetOf(it) {
    var id = it.getAttribute('data-go') || it.getAttribute('data-nav') || (it.getAttribute('href') || '').replace(/^#/, '');
    return id ? document.getElementById(id) : null;
  }
  /* Bar bawah besar: Menu + 3 bagian utama + "Lainnya" (lembar berisi bagian lain). Ikon di atas label, aktif = pil oranye.
     Bagian utama dari atribut data-main di menu samping ("id" atau "id=Label pendek"); tanpa itu, 3 bagian pertama. */
  var SVG = function (d) { return '<svg viewBox="0 0 24 24">' + d + '</svg>'; };
  var IC = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    more: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    star: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5L5.5 21l2-7.5L2 9h7z"/>',
    line: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    cup: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
    pct: '<path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    swap: '<path d="M7 4v16"/><path d="M17 4v16"/><path d="M3 8l4-4 4 4"/><path d="M13 16l4 4 4-4"/>',
    user: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    dot: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>'
  };
  var KW = [[/ringkas|overview|dashboard/, 'grid'], [/rating|highlight|sorot/, 'star'], [/leader|rank/, 'cup'], [/minggu|weekly|nasional|bulan/, 'cal'],
    [/harian|daily|dod|trend|tren|progress|kategori/, 'line'], [/region|hor/, 'pin'], [/peta|heat/, 'map'], [/ar%|ar |attach/, 'pct'], [/coverage|store|toko/, 'store'],
    [/servis|service/, 'tool'], [/ulasan|review|detail/, 'chat'], [/ketentuan|info|catatan/, 'info'], [/kompar|okt|nov|vs/, 'swap'],
    [/tsh|ero|wfl|leader/, 'user'], [/modul|nilai|quiz/, 'book']];
  function iconFor(label) { var t = label.toLowerCase(); for (var i = 0; i < KW.length; i++) if (KW[i][0].test(t)) return SVG(IC[KW[i][1]]); return SVG(IC.dot); }
  var BIG_CSS = [
    'html.dl-big body{padding-bottom:calc(96px + env(safe-area-inset-bottom))!important}',
    '.dash-bnav.big{padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;border-top:1px solid rgba(255,255,255,.1)}',
    '.dash-bnav.big .dash-bnav-track{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;overflow:visible;max-width:620px}',
    '.dash-bnav.big .dash-bnav-i,.dash-bnav.big .dash-bnav-back{position:static;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:66px;padding:8px 4px;margin:0;border:0;border-radius:18px;background:transparent;box-shadow:none;color:#c3cad6;font:600 13.5px/1.15 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;white-space:normal}',
    '.dash-bnav.big .dash-bnav-back{background:transparent!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
    '.dash-bnav.big svg,.dash-sheet svg{width:26px;height:26px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.dash-bnav.big .dash-lbl{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.dash-bnav.big .dash-bnav-i.on,.dash-sheet .dash-bnav-i.on{background:linear-gradient(160deg,#ff9a4d,#ea6a1f)!important;color:#fff;box-shadow:0 8px 20px rgba(234,106,31,.4)!important;text-shadow:0 1px 1px rgba(120,40,0,.35)}',
    '.dash-bnav.big .ux-ind,.dash-sheet .ux-ind{display:none!important}',
    '.dash-sheet-bg{position:fixed;inset:0;z-index:58;background:rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .2s}',
    '.dash-sheet{position:fixed;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));z-index:59;max-width:620px;max-height:calc(100vh - 150px);overflow-y:auto;margin:0 auto;padding:14px 12px 12px;border-radius:22px 22px 0 0;background:#161a24;border:1px solid rgba(255,255,255,.1);border-bottom:0;box-shadow:0 -12px 30px rgba(0,0,0,.4);transform:translateY(16px);opacity:0;pointer-events:none;transition:transform .22s,opacity .2s}',
    'html.dash-sheet-open .dash-sheet{transform:none;opacity:1;pointer-events:auto}html.dash-sheet-open .dash-sheet-bg{opacity:1;pointer-events:auto}',
    '.dash-sheet h3{margin:0 4px 10px;font:700 15px/1.2 system-ui,sans-serif;color:#e6e9ef}',
    '.dash-sheet-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
    '.dash-sheet .dash-bnav-i{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:76px;padding:10px 6px;border-radius:16px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#e6e9ef;font:600 13.5px/1.2 system-ui,sans-serif;text-align:center;white-space:normal}',
    '.dash-bnav.big .dash-bnav-i>i,.dash-sheet .dash-bnav-i>i{display:none}',
    /* tema terang (Operator) */
    'html.dash-lt .dash-bnav.big{background:rgba(255,255,255,.9)!important;border-top-color:rgba(30,24,28,.08);box-shadow:0 -8px 24px rgba(30,24,28,.1)}',
    'html.dash-lt .dash-bnav.big .dash-bnav-i,html.dash-lt .dash-bnav.big .dash-bnav-back{color:#4b5563}',
    'html.dash-lt .dash-sheet{background:#fff;border-color:rgba(30,24,28,.1)}html.dash-lt .dash-sheet h3{color:#1d1a1e}',
    'html.dash-lt .dash-sheet .dash-bnav-i{background:#f6f4f2;border-color:rgba(30,24,28,.08);color:#2b2730}',
    'html.dash-lt .dash-bnav.big .dash-bnav-i.on,html.dash-lt .dash-sheet .dash-bnav-i.on{color:#fff}',
    /* bar geser: semua bagian berurutan, aktif ikut bergeser ke tengah; tombol Menu tetap di kiri */
    '.dash-bnav.big.all .dash-bnav-track{position:relative;display:flex;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none}',
    '.dash-bnav.big.all .dash-bnav-track::-webkit-scrollbar{display:none}',
    '.dash-bnav.big.all .dash-bnav-i,.dash-bnav.big.all .dash-bnav-back{flex:0 0 80px;scroll-snap-align:center}',
    '.dash-bnav.big.all .dash-bnav-back{position:sticky!important;left:0;z-index:1;background:#12161f!important;box-shadow:8px 0 12px -4px rgba(13,17,23,.9)!important}',
    'html.dash-lt .dash-bnav.big.all .dash-bnav-back{background:#fff!important;box-shadow:8px 0 12px -4px rgba(255,255,255,.9)!important}',
    /* tombol Menu = tombol sendiri, beda gaya + garis pemisah, terpisah dari deretan bagian halaman (permintaan Adee 30 Des) */
    '.dash-bnav.big .dash-bnav-back{position:relative!important;margin-right:12px!important;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.18)!important;border-radius:18px!important;color:#e6e9ef!important}',
    '.dash-bnav.big .dash-bnav-back::after{content:"";position:absolute;right:-8px;top:12px;bottom:12px;width:1px;background:rgba(255,255,255,.22)}',
    '.dash-bnav.big.all .dash-bnav-back{position:sticky!important;background:#1d2330!important}',
    'html.dash-lt .dash-bnav.big .dash-bnav-back{background:#f1efed!important;border-color:rgba(30,24,28,.14)!important;color:#2b2730!important}html.dash-lt .dash-bnav.big .dash-bnav-back::after{background:rgba(30,24,28,.18)}',
    /* layar lebar (laptop/tablet): tombol Menu di ujung kiri layar, bagian lain tetap di tengah */
    '@media (min-width:760px){.dash-bnav.big .dash-bnav-track{padding-left:110px;padding-right:110px;max-width:none}.dash-bnav.big:not(.all) .dash-bnav-track{max-width:720px;grid-template-columns:repeat(4,minmax(0,1fr))}' +
    '.dash-bnav.big .dash-bnav-back,.dash-bnav.big.all .dash-bnav-back{position:fixed!important;left:12px;bottom:calc(8px + env(safe-area-inset-bottom));width:84px;z-index:61;box-shadow:none!important}' +
    '.dash-bnav.big .dash-bnav-back::after{right:-12px}}'
  ].join('\n');
  function bigNav(root, L, bar, track, items, clones, back) {
    var src = root.querySelector(L.nav || L.side) || root.querySelector(L.side);
    var spec = ((src && src.getAttribute('data-main')) || '').split(',').filter(Boolean);
    var ids = items.map(function (it) { var t = targetOf(it); return t ? t.id : ''; });
    var main = [], short = {};
    spec.forEach(function (x) { var kv = x.split('='); main.push(kv[0].trim()); if (kv[1]) short[kv[0].trim()] = kv[1].trim(); });
    if (!main.length) main = ids.slice(0, 3);
    var st = document.createElement('style'); st.textContent = BIG_CSS; document.head.appendChild(st);
    document.documentElement.classList.add('dl-big'); bar.classList.add('big');

    clones.forEach(function (c, k) { // isi ulang: ikon + label
      var label = (items[k].textContent || '').replace(/\s+/g, ' ').trim();
      var svg = c.querySelector('svg');
      var lbl = document.createElement('span'); lbl.className = 'dash-lbl';
      Array.prototype.slice.call(c.childNodes).forEach(function (n) { if (n !== svg && !(n.tagName === 'I')) lbl.appendChild(n); });
      if (!lbl.textContent.trim() || lbl.textContent.trim() === '—') lbl.textContent = label;
      if (!svg) c.insertAdjacentHTML('afterbegin', iconFor(label));
      c.appendChild(lbl);
      if (short[ids[k]]) lbl.textContent = short[ids[k]];
    });
    if (back) back.innerHTML = SVG(IC.home) + '<span class="dash-lbl">Menu</span>';

    var sheetBg = document.createElement('div'); sheetBg.className = 'dash-sheet-bg';
    var sheet = document.createElement('div'); sheet.className = 'dash-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Bagian lainnya');
    var h = document.createElement('h3'); h.textContent = 'Bagian lainnya';
    var grid = document.createElement('div'); grid.className = 'dash-sheet-grid'; sheet.append(h, grid);
    var more = document.createElement('button'); more.type = 'button'; more.className = 'dash-bnav-i dash-more';
    more.innerHTML = SVG(IC.more); var moreLbl = document.createElement('span'); moreLbl.className = 'dash-lbl'; more.appendChild(moreLbl);

    var mains = [];
    clones.forEach(function (c, k) { if (main.indexOf(ids[k]) >= 0) mains.push(c); else grid.appendChild(c); });
    mains.sort(function (a, b) { return main.indexOf(ids[clones.indexOf(a)]) - main.indexOf(ids[clones.indexOf(b)]); });
    mains.forEach(function (c) { track.appendChild(c); });
    // semua bagian ada di bar (data-main memuat semuanya): bar digeser sesuai urutan halaman, tanpa "Lainnya"
    if (grid.children.length) track.appendChild(more); else bar.classList.add('all');
    document.body.append(sheetBg, sheet);

    function open(on) { document.documentElement.classList.toggle('dash-sheet-open', on); more.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    more.addEventListener('click', function () { open(!document.documentElement.classList.contains('dash-sheet-open')); });
    sheetBg.addEventListener('click', function () { open(false); });
    grid.addEventListener('click', function (e) { if (e.target.closest('.dash-bnav-i')) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });

    function sync() { // "Lainnya" ikut aktif (dengan nama bagiannya) bila bagian aktif ada di lembar
      var vis = Array.prototype.filter.call(grid.children, function (b) { return b.style.display !== 'none'; });
      var on = grid.querySelector('.dash-bnav-i.on');
      more.classList.toggle('on', !!on);
      moreLbl.textContent = on ? on.textContent.trim() : 'Lainnya (' + vis.length + ')';
    }
    new MutationObserver(sync).observe(grid, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    sync();

    var bv = root.querySelector('.bv'); // Operator punya tema terang (.bv.op-light)
    function theme() { document.documentElement.classList.toggle('dash-lt', !!(bv && bv.classList.contains('op-light'))); }
    if (bv) new MutationObserver(theme).observe(bv, { attributes: true, attributeFilter: ['class'] });
    theme();
  }

  window.DashBottomNav = function (root) {
    var L = null;
    for (var i = 0; i < LAYOUTS.length; i++) if (root.querySelector(LAYOUTS[i].side)) { L = LAYOUTS[i]; break; }
    if (!L) return;
    var items = Array.prototype.slice.call(root.querySelectorAll(L.item));
    if (!items.length) return;
    document.documentElement.classList.add('dl-on', L.cls);
    var bar = document.createElement('nav');
    bar.className = 'dash-bnav'; bar.setAttribute('aria-label', 'Bagian dashboard');
    var track = document.createElement('div'); track.className = 'dash-bnav-track'; bar.appendChild(track);
    var back = document.querySelector('.dash-back');
    if (back) { back.classList.add('dash-bnav-back'); track.appendChild(back); }
    var clones = items.map(function (it) {
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'dash-bnav-i';
      Array.prototype.forEach.call(it.childNodes, function (n) { c.appendChild(n.cloneNode(true)); });
      c.addEventListener('click', function () {
        var t = targetOf(it);
        // tautan #id: jalankan handler halaman tanpa lompatan instan, lalu geser halus sendiri
        if (it.href && t) { it.addEventListener('click', function (e) { e.preventDefault(); }, { once: true }); try { history.replaceState(null, '', '#' + t.id); } catch (e) {} }
        it.click();
        // header beku (Ringkasan) selalu tampak di layar, jadi tidak bisa dituju: kembali ke atas halaman
        if (t && t.classList.contains('dash-hdr')) setTimeout(function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }, 30);
        else if (t) setTimeout(function () { var r = t.getBoundingClientRect(); if (Math.abs(r.top) > 40) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
        setActive(clones.indexOf(c), true); hold = 1; clearTimeout(holdT); holdT = setTimeout(function () { hold = 2; }, 1200);
      });
      track.appendChild(c);
      return c;
    });
    root.appendChild(bar);
    var cur = -1, hold = 0, holdT = 0;
    function setActive(i, force) {
      if (i === cur && !force) return;
      cur = i;
      clones.forEach(function (c, k) { c.classList.toggle('on', k === i); if (k === i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
      var c = clones[i]; if (!c) return;
      var left = c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
    function spy() {
      var hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dash-hhf')) || 0;
      var line = Math.max(Math.min(window.innerHeight * 0.3, 200), hh + 40), best = 0;
      items.forEach(function (it, k) {
        var t = targetOf(it); if (!t || !t.getClientRects().length) return;
        if (t.getBoundingClientRect().top <= line) best = k;
      });
      var se = document.scrollingElement || document.documentElement;
      if (se.scrollTop + window.innerHeight >= se.scrollHeight - 4) {
        for (var k = items.length - 1; k >= 0; k--) { var t = targetOf(items[k]); if (t && t.getClientRects().length) { best = Math.max(best, k); break; } }
      }
      setActive(best);
    }
    var raf = 0;
    window.addEventListener('scroll', function () {
      if (hold === 1) { clearTimeout(holdT); holdT = setTimeout(function () { hold = 2; }, 250); return; }
      if (hold === 2) hold = 0;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; spy(); }); }, { passive: true });
    window.addEventListener('resize', function () { var c = cur; cur = -1; setActive(c < 0 ? 0 : c); });
    spy(); if (cur < 0) setActive(0);
    try { bigNav(root, L, bar, track, items, clones, back); } catch (e) { console.error('big nav', e); }
  };
})();

/* Frozen top header: after the page header scrolls off, it stays fixed at the top (compact on phones). */
(function () {
  var HEADS = [
    { sel: '.ra-top', cls: 'dl-ra' },
    { sel: '.fx-top', cls: 'dl-fx' },
    { sel: '.gx > header#head', cls: 'dl-gx' }
  ];
  window.DashFreezeHeader = function (root) {
    var H = null, hd = null;
    for (var i = 0; i < HEADS.length; i++) { hd = root.querySelector(HEADS[i].sel); if (hd) { H = HEADS[i]; break; } }
    if (!hd) return;
    var de = document.documentElement;
    de.classList.add('dl-hdr');
    hd.classList.add('dash-hdr');
    var ph = document.createElement('div'); ph.className = 'dash-hdr-ph'; ph.setAttribute('aria-hidden', 'true');
    hd.parentNode.insertBefore(ph, hd);
    var stuck = false, fullH = 0, fixH = 0, GAP = 0;
    function narrow() { return window.innerWidth < 720; }
    function measureFix() {
      var was = stuck; if (!was) hd.classList.add('dash-hdr-fix');
      hd.classList.toggle('dash-hdr-cmp', narrow());
      fixH = hd.offsetHeight;
      if (!was) hd.classList.remove('dash-hdr-fix', 'dash-hdr-cmp');
      de.style.setProperty('--dash-hhf', (fixH + GAP) + 'px');
    }
    function place() {
      var r = ph.getBoundingClientRect();
      hd.style.left = r.left + 'px'; hd.style.width = r.width + 'px';
    }
    function markTables() {
      Array.prototype.forEach.call(root.querySelectorAll('table'), function (t) {
        var th = t.querySelector('thead th'); if (!th || getComputedStyle(th).position !== 'sticky') return;
        var vp = true;
        for (var p = t.parentElement; p && p !== document.body; p = p.parentElement) {
          var o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') { vp = false; break; }
        }
        t.classList.toggle('dash-vs', vp);
      });
    }
    function setStuck(on) {
      if (on === stuck) return;
      if (on) {
        var hr = hd.getBoundingClientRect(); fullH = hd.offsetHeight; ph.style.height = fullH + 'px'; ph.style.width = hr.width + 'px'; ph.style.display = 'block';
        hd.classList.add('dash-hdr-fix'); hd.classList.toggle('dash-hdr-cmp', narrow()); place();
        fixH = hd.offsetHeight;
        de.style.setProperty('--dash-hh', (fixH + GAP) + 'px');
        de.style.setProperty('--dash-hhf', (fixH + GAP) + 'px');
      } else {
        hd.classList.remove('dash-hdr-fix', 'dash-hdr-cmp'); hd.style.left = ''; hd.style.width = '';
        ph.style.display = ''; ph.style.height = ''; ph.style.width = '';
        de.style.setProperty('--dash-hh', '0px');
      }
      stuck = on;
    }
    function check() {
      if (window.matchMedia && window.matchMedia('print').matches) return;
      var ref = stuck ? ph : hd;
      var top = ref.getBoundingClientRect().top;
      setStuck(top < GAP - 1 && top + (stuck ? fullH : hd.offsetHeight) > -1e6);
    }
    var raf = 0;
    function req() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; check(); }); }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', function () { setStuck(false); measureFix(); markTables(); req(); });
    window.addEventListener('beforeprint', function () { setStuck(false); });
    measureFix(); markTables(); setTimeout(markTables, 1500); check();
  };
})();
