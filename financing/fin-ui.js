(function () {
  const DRAW = { day: 'daytable', fin: 'fintable', pm: 'pmtable', wk: 'wktable', bu: 'butable', site: 'sitetable', tsh: 'tshtable', siteweek: 'siteweek', sitepm: 'sitepm', cnp: 'cnptable', cnptsh: 'cnptsh', cust: 'custtable', custtsh: 'custtsh', ti: 'titable', titsh: 'titsh' };
  const TXT = { name: 1, tsh: 1, bu: 1, label: 1, week: 1, start: 1 };
  document.querySelectorAll('table[data-table]').forEach((tbl) => {
    const name = tbl.dataset.table;
    const ths = [...tbl.querySelectorAll('th[data-sort], th[data-field]')];
    ths.forEach((th) => {
      th.classList.add('sortable');
      const go = () => {
        const st = window.FSORT && window.FSORT[name]; if (!st) return;
        const k = th.dataset.sort || th.dataset.field;
        if (st.k === k) st.dir = -st.dir; else { st.k = k; st.dir = TXT[k] ? 1 : -1; }
        ths.forEach((h) => { h.classList.toggle('sorted', h === th); h.classList.toggle('asc', h === th && st.dir > 0); h.classList.toggle('desc', h === th && st.dir < 0); });
        dash.draw(DRAW[name]);
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  });
  document.querySelectorAll('input[data-search]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const name = inp.dataset.search; if (!window.FSORT || !window.FSORT[name]) return;
      window.FSORT[name].q = inp.value.trim();
      dash.draw(DRAW[name]); if (name === 'site') dash.draw('sitecount'); if (name === 'cnp') dash.draw('cnpcount');
    });
  });
  document.querySelectorAll('select[data-group]').forEach((sel) => sel.addEventListener('change', () => {
    const name = sel.dataset.group; if (!window.FSORT || !window.FSORT[name]) return;
    window.FSORT[name].group = sel.value === 'tsh';
    (window.FREDRAW && window.FREDRAW[name] || []).forEach((n) => dash.draw(n));
  }));
  const anims = [...document.querySelectorAll('.fx-anim')];
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    try {
      const aio = new IntersectionObserver((ents) => { let again = false; ents.forEach((e) => { const was = e.target.classList.contains('in'); e.target.classList.toggle('in', e.isIntersecting); if (e.isIntersecting && !was) e.target.querySelectorAll('.fx-big, .v').forEach((b) => { b._fxv = undefined; again = true; }); }); if (again) try { dash.draw('kv'); } catch (er) {} }, { root: document, threshold: 0.06 });
      anims.forEach((el) => aio.observe(el));
      setTimeout(() => anims.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }), 300);
    } catch (e) { anims.forEach((el) => el.classList.add('in')); }
  } else anims.forEach((el) => el.classList.add('in'));
  window.addEventListener('beforeprint', () => anims.forEach((el) => el.classList.add('in')));
  // full screen: real browser full screen on the table's card; if the browser refuses (e.g. iPhone), expand the table in place
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const exitFs = () => { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f && fsEl()) { try { const p = f.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} } };
  const clearFull = () => {
    document.querySelectorAll('.fx-scroll.full').forEach((b) => b.classList.remove('full'));
    document.querySelectorAll('.fx-fs').forEach((b) => b.classList.remove('fx-fs'));
    document.querySelectorAll('button[data-full].on').forEach((b) => b.classList.remove('on'));
  };
  document.querySelectorAll('button[data-full]').forEach((btn) => btn.addEventListener('click', () => {
    const bar = btn.parentElement; const box = bar && bar.nextElementSibling; if (!box) return;
    if (btn.classList.contains('on')) { exitFs(); clearFull(); return; }
    exitFs(); clearFull();
    const host = bar.parentElement;
    const target = host && (host.classList.contains('fx-card') || host.classList.contains('fx-tw') || host.classList.contains('fx-fsw')) ? host : box;
    const inPlace = () => { target.classList.remove('fx-fs'); box.classList.add('full'); btn.classList.add('on'); };
    const req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (!req) { inPlace(); return; }
    target.classList.add('fx-fs'); btn.classList.add('on');
    try { const p = req.call(target); if (p && p.catch) p.catch(inPlace); } catch (e) { inPlace(); }
  }));
  // laptop/mouse: tabel bisa digeser dengan klik-tahan lalu tarik (selain scrollbar, trackpad, Shift+roda)
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const sc = e.target.closest && e.target.closest('.fx-scroll');
    if (!sc || sc.scrollWidth <= sc.clientWidth + 2 || e.target.closest('input,select,button,a,textarea')) return;
    drag = { sc, x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, on: false };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.abs(dx) + Math.abs(dy) < 6) return;
    if (!drag.on) { drag.on = true; drag.sc.classList.add('fx-drag'); drag.sc.style.scrollBehavior = 'auto'; }
    drag.sc.scrollLeft = drag.l - dx; drag.sc.scrollTop = drag.t - dy;
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.on) { const sc = drag.sc; sc.classList.remove('fx-drag'); sc.style.scrollBehavior = ''; const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; sc.addEventListener('click', eat, true); setTimeout(() => sc.removeEventListener('click', eat, true), 0); }
    drag = null;
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  const onFsChange = () => { if (!fsEl() && !document.querySelector('.fx-scroll.full')) clearFull(); };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { exitFs(); clearFull(); } });
  document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
    dash.setParams({ terr: null, lob: null, tsh: null, bu: null, cut: null });
  }));
  document.querySelectorAll('button[data-step]').forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    const p = dash.data('period'); const P = p.status === 'ok' ? p.data[0] : null; if (!P) return;
    const next = window.FX.add(P.cut, +btn.dataset.step);
    if (next < P.min || next > P.max) return;
    dash.setParams({ cut: next === P.max ? null : next });
  }));
  dash.onData(() => {
    const p = dash.data('period'); const P = p.status === 'ok' ? p.data[0] : null;
    document.querySelectorAll('button[data-step]').forEach((btn) => { if (!P) return; const next = window.FX.add(P.cut, +btn.dataset.step); btn.disabled = next < P.min || next > P.max; });
    document.querySelectorAll('[data-show="notlatest"]').forEach((el) => { el.hidden = !(P && !P.is_latest); });
    document.querySelectorAll('[data-show="lm"]').forEach((el) => { el.hidden = !!(P && !P.lmOk); });
  });
  const links = [...document.querySelectorAll('.fx-nav a')];
  const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  let curId = '', lockUntil = 0, ticking = false;
  const setActive = (id) => {
    if (!id || id === curId) return; curId = id;
    links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    const cur = links.find((a) => a.classList.contains('on')); const nv = cur && cur.parentElement;
    if (nv && nv.scrollWidth > nv.clientWidth + 4) nv.scrollTo({ left: cur.offsetLeft - nv.clientWidth / 2 + cur.offsetWidth / 2, behavior: 'smooth' });
  };
  links.forEach((a) => a.addEventListener('click', () => { const id = a.getAttribute('href').slice(1); setActive(id); lockUntil = Date.now() + 1200; try { dash.setLink(id); } catch (e) {} }));
  if (secs.length && 'IntersectionObserver' in window) {
    // a section becomes active when its heading crosses the upper band of the visible area (works with any scroll container)
    try {
      const band = new IntersectionObserver((ents) => {
        if (Date.now() < lockUntil) return;
        const hit = ents.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (hit.length) setActive(hit[hit.length - 1].target.id);
      }, { root: document, rootMargin: '-8% 0px -68% 0px', threshold: 0 });
      secs.forEach((s) => band.observe(s));
      // end of page reached: the last section is active even if its heading never reaches the band
      const mainEl = document.querySelector('.fx-shell > main');
      // visually last element (sections are re-ordered with CSS order)
      let lastEl = null, lastOrd = -Infinity;
      if (mainEl) for (const k of mainEl.children) { const o = +getComputedStyle(k).order || 0; if (o >= lastOrd) { lastOrd = o; lastEl = k; } }
      if (lastEl) {
        const endIo = new IntersectionObserver((ents) => {
          if (Date.now() < lockUntil) return;
          const e = ents[ents.length - 1];
          if (e && e.isIntersecting && e.intersectionRatio >= 0.85) setActive(secs[secs.length - 1].id);
        }, { root: document, threshold: [0.85, 1] });
        endIo.observe(lastEl);
      }
    } catch (e) {}
  }
  // klik judul kolom = urutkan, untuk semua tabel yang belum punya sortir bawaan (baris total/subtotal/grup tetap di tempatnya)
  (function () {
    const SPECIAL = /\b(tot|sub|grp|tshrow|storerow|mutedrow)\b/, NUM = /^[+\-−▲▼]?\s*(Rp\s*)?\d/;
    const txt = (c) => { const s = c.querySelector('.fx-store'); return (s ? s.textContent : c.textContent).replace(/ /g, ' ').trim(); };
    const toNum = (s) => {
      if (!NUM.test(s)) return null;
      const neg = /^[\-−▼]/.test(s), n = parseFloat(s.replace(/^[^\d]*/, '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, ''));
      return isNaN(n) ? null : (neg ? -n : n) * (/\bM\b/.test(s) ? 1e3 : 1);
    };
    const grid = (thead) => {
      const occ = [], map = new Map();
      [...thead.rows].forEach((tr, r) => { let c = 0; [...tr.cells].forEach((th) => { while (occ[r] && occ[r][c]) c++; for (let i = 0; i < th.rowSpan; i++) for (let j = 0; j < th.colSpan; j++) (occ[r + i] = occ[r + i] || [])[c + j] = 1; map.set(th, c); c += th.colSpan; }); });
      return map;
    };
    const mark = () => document.querySelectorAll('.fx-tbl thead th').forEach((th) => {
      if (th.dataset.sort || th.dataset.field || th.colSpan > 1) return;
      th.classList.add('sortable'); th.tabIndex = 0;
    });
    const go = (th) => {
      const tbl = th.closest('table'), tb = tbl.tBodies[0]; if (!tb) return;
      const col = grid(tbl.tHead).get(th), rows = [...tb.rows];
      const plain = rows.filter((r) => !SPECIAL.test(r.className) && r.cells.length > col);
      const vals = plain.map((r) => txt(r.cells[col])), nums = vals.map(toNum);
      const numeric = nums.filter((v) => v !== null).length >= Math.max(1, vals.filter((v) => v && v !== '—').length * 0.6);
      const dir = th.classList.contains('sorted') && th.classList.contains('desc') ? 1 : th.classList.contains('sorted') ? -1 : numeric ? -1 : 1;
      const idx = plain.map((_, i) => i).sort((a, b) => {
        if (numeric) { const x = nums[a], y = nums[b]; if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1; return (x - y) * dir; }
        return vals[a].localeCompare(vals[b], 'id') * dir;
      });
      const sorted = idx.map((i) => plain[i]); let k = 0;
      tb.replaceChildren(...rows.map((r) => (plain.includes(r) ? sorted[k++] : r)));
      tbl.querySelectorAll('thead th').forEach((h) => h.classList.remove('sorted', 'asc', 'desc'));
      th.classList.add('sorted', dir > 0 ? 'asc' : 'desc');
    };
    const pick = (e) => { const th = e.target.closest && e.target.closest('.fx-tbl thead th'); return th && th.classList.contains('sortable') && !th.dataset.sort && !th.dataset.field && th.colSpan === 1 ? th : null; };
    document.addEventListener('click', (e) => { const th = pick(e); if (th) go(th); });
    document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const th = pick(e); if (th) { e.preventDefault(); go(th); } });
    let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(mark, 80); }).observe(document.body, { childList: true, subtree: true });
    mark();
  })();
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 500); }
})();
