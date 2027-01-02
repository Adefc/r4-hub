(function () {
  const loc = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['Rp ', ''] });
  const f0 = loc.format(',.0f'), f1 = loc.format(',.1f'), f2 = loc.format(',.2f');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const OP = {
    st: { sort: 'est_pct', dir: -1, q: '', status: '', eq: '', esort: 'rev', edir: -1 },
    thr: { 'Indosat': 0.8, 'XL Axiata': 0.8, 'Telkomsel': 0.8 },
    // fokus operator per bulan (kalender user 2 Jan): butuh/hari per provider = kekurangan ÷ sisa hari di jendela fokus provider itu
    FOCUS: { '2027-01': { 'Indosat': ['2027-01-01', '2027-01-10'], 'XL Axiata': ['2027-01-11', '2027-01-22'], 'Telkomsel': ['2027-01-23', '2027-01-31'] } },
    fx(x, o, i) { const f = x && x.target ? OP.focus(o, i) : null; if (!f || !f.ef) return x; const est = (x.mtd || 0) * f.ef; return { ...x, est, est_pct: est / x.target }; },
    focus(op, i) {
      if (!i) return null; const F = OP.FOCUS[String(i.month || i.cutoff).slice(0, 7)]; if (!F) return null;
      const dd = (a, b) => Math.round((OP.day(b) - OP.day(a)) / 864e5), rng = (f) => +f[0].slice(8) + '–' + OP.dshort(f[1]), c = i.cutoff, dl = i.days_left;
      const sh = (o) => (o === 'XL Axiata' ? 'XL' : o);
      if (op === 'SEMUA' || !F[op]) return { left: dl, label: 'sisa bulan (' + dl + ' hr)', win: null,
        note: 'dibagi sisa ' + dl + ' hari bulan ini (fokus: ' + Object.entries(F).map(([o, f]) => sh(o) + ' ' + rng(f)).join(', ') + ')' };
      const f = F[op], win = 'Fokus ' + rng(f);
      // estimasi di jendela fokus = laju MTD bulan ini x hari s/d akhir jendela (ef); di luar jendela tetap akhir bulan
      const inw = c >= f[0] && c <= f[1], E = inw ? { ef: +f[1].slice(8) / +c.slice(8), estL: 's/d ' + OP.dshort(f[1]), estNote: 'estimasi = laju MTD s/d akhir fokus ' + OP.dshort(f[1]) }
        : { ef: null, estL: '', estNote: 'estimasi = laju MTD s/d akhir bulan (' + (c < f[0] ? 'fokus belum mulai' : 'fokus sudah lewat') + ')' };
      if (c < f[0]) { const n = dd(f[0], f[1]) + 1; return { ...E, left: n, label: win + ' (' + n + ' hr)', win, note: 'belum masuk fokus: dibagi ' + n + ' hari fokus ' + rng(f) }; }
      if (c < f[1]) { const n = dd(c, f[1]); return { ...E, left: n, label: win + ' (sisa ' + n + ' hr)', win, note: 'dibagi sisa ' + n + ' hari fokus (s/d ' + OP.dshort(f[1]) + ')' }; }
      return { ...E, left: dl, label: 'sisa bulan (' + dl + ' hr)', win: win + ' selesai', note: 'fokus ' + rng(f) + ' sudah lewat: dibagi sisa ' + dl + ' hari bulan ini' };
    },
    colors: { 'Indosat': '#f5b800', 'XL Axiata': '#1f5fd1', 'Telkomsel': '#e0202f', 'Smartfren': '#b0177e' },
    tenorColors: { 'Prepaid': '#9aa5b8', '1 Bulan': '#7fd1c7', '3 Bulan': '#4db6ac', '6 Bulan': '#3b6fe0', '12 Bulan': '#7c4ddb', '24 Bulan': '#f08c2e', 'Lainnya': '#d0d5de' },
    tshColors: ['#3b6fe0', '#1f9d6b', '#7c4ddb', '#f08c2e', '#e0457b', '#4db6ac', '#9aa5b8', '#c08a2b', '#5b6478', '#2f9fd6'],
    ops: ['Indosat', 'XL Axiata', 'Telkomsel', 'Smartfren'],
    rp(v) { if (v == null || isNaN(v)) return '—'; const a = Math.abs(v), s = v < 0 ? '-' : '';
      if (a >= 1e9) return s + 'Rp ' + f2(a / 1e9) + ' M'; if (a >= 1e6) return s + 'Rp ' + f1(a / 1e6) + ' jt'; if (a >= 1e3) return s + 'Rp ' + f0(a / 1e3) + ' rb'; return s + 'Rp ' + f0(a); },
    rpFull(v) { return v == null ? '—' : 'Rp ' + f0(v); },
    num(v) { return v == null ? '—' : f0(v); },
    pct(v, d = 1) { return v == null ? '—' : (d === 0 ? f0(v * 100) : f1(v * 100)) + '%'; },
    sp(v) { return v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + f1(Math.abs(v) * 100) + '%'; },
    axis(v) { const a = Math.abs(v); if (a >= 1e9) return f1(v / 1e9) + ' M'; if (a >= 1e6) return f0(v / 1e6) + ' jt'; return f0(v); },
    cls(v) { return v == null ? 'mute' : v >= 0 ? 'ok' : 'bad'; },
    stat(v) { return v == null ? 'mute' : v >= 1 ? 'ok' : v >= 0.85 ? 'warn' : 'bad'; },
    statColor(v) { return v == null ? '#9aa5b8' : v >= 1 ? '#1f9d6b' : v >= 0.85 ? '#f08c2e' : '#e0457b'; },
    p() { const q = dash.params() || {}; const region = q.terr || 'BALI NUSRA'; const op = ['Indosat', 'XL Axiata', 'Telkomsel'].includes(q.op) ? q.op : 'SEMUA';
      let tsh = typeof q.tsh === 'string' ? q.tsh : (region === 'BALI NUSRA' ? OP.defTsh : ''); if (tsh === 'SEMUA') tsh = '';
      const tr = OP.rows('tsh'); if (tsh && tr && !tr.some((x) => x.tsh === tsh && (region === 'SEMUA' || x.territory === region))) tsh = '';
      return { region, terr: tsh ? 'TSH:' + tsh : region, op, tsh }; },
    defTsh: 'Ade',
    sfx(op) { return { SEMUA: 'all', Indosat: 'isat', 'XL Axiata': 'xl', Telkomsel: 'tsel' }[op]; },
    rows(id) { const d = dash.data(id); return d.status === 'ok' ? d.data : null; },
    status(id) { return dash.data(id).status; },
    day: d3.utcParse('%Y-%m-%d'),
    dlong(s) { if (!s) return '—'; const d = OP.day(s); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); },
    dshort(s) { if (!s) return '—'; const d = OP.day(s); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; },
    month(s) { if (!s) return '—'; const d = OP.day(s); return MONL[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); },
    mark(el, src, field, where) { el.setAttribute('data-source', src); el.setAttribute('data-field', field); if (where) el.setAttribute('data-where', where); return el; },
    span(text, src, field, where, cls, tag) { const s = document.createElement(tag || 'span'); s.textContent = text; if (cls) s.className = cls; if (src) OP.mark(s, src, field, where); return s; },
    w(obj) { return Object.entries(obj).map(([k, v]) => k + '=' + String(v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D')).join('&'); },
    el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },
    fail(el, id) { el.replaceChildren(OP.el('p', 'bv-empty', 'Data "' + id + '" gagal dimuat.')); },
    wait(el, id) { if (OP.status(id) === 'error') OP.fail(el, id); else el.replaceChildren(OP.el('span', 'bv-empty', '—')); },
    tip(host) { let t = host.querySelector(':scope > .bv-tip'); if (!t) { t = OP.el('div', 'bv-tip'); t.hidden = true; host.append(t); } return t; },
    showTip(host, t, x, y, title, lines) {
      t.replaceChildren(OP.el('b', null, title));
      for (const [k, v, c, pc] of lines) { const r = OP.el('div', 'r'); const a = OP.el('span', 'k', k);
        if (c) { const i = document.createElement('i'); i.style.cssText = 'display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;background:' + c; a.prepend(i); }
        const vv = OP.el('span', pc == null ? 'v w' : 'v', v); r.append(a, vv); if (pc != null) r.append(OP.el('span', 'p', pc)); t.append(r); }
      t.hidden = false; const W = host.clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
      t.style.left = Math.max(0, Math.min(W - tw, x + 12)) + 'px'; t.style.top = Math.max(0, y - th - 8) + 'px';
    },
    redrawStores() { ['stores', 'storecount', 'list'].forEach((n) => dash.draw(n)); },
    redrawEro() { ['erorows', 'erocount'].forEach((n) => dash.draw(n)); },
  };
  window.OP = OP;

  dash.onData(() => {
    const p = OP.p();
    document.querySelectorAll('#f-terr').forEach((s) => { if (document.activeElement !== s) s.value = p.region; });
    document.querySelectorAll('#f-op').forEach((s) => { if (document.activeElement !== s) s.value = p.op; });
  });
  const swl = document.getElementById('op-swload'); let swT = 0;
  const busy = (fn) => { if (swl) swl.classList.add('on'); clearTimeout(swT); setTimeout(() => { try { fn(); } finally { swT = setTimeout(() => { if (swl) swl.classList.remove('on'); }, 450); } }, 30); };
  document.querySelectorAll('#f-terr').forEach((s) => s.addEventListener('change', () => busy(() => dash.setParams({ terr: s.value, tsh: 'SEMUA' }))));
  OP.busy = busy;
  // tema gelap (default) / terang, diingat per browser
  (() => { const root = document.querySelector('.bv'), b = document.getElementById('op-theme'); if (!root || !b) return;
    const set = (light) => { root.classList.toggle('op-light', light); b.setAttribute('aria-pressed', light ? 'true' : 'false'); };
    try { set(localStorage.getItem('op-theme') === 'light'); } catch (e) { /* storage tidak tersedia */ }
    b.addEventListener('click', () => { const light = !root.classList.contains('op-light'); set(light); try { localStorage.setItem('op-theme', light ? 'light' : 'dark'); } catch (e) { /* abaikan */ } });
  })();
  document.querySelectorAll('#f-op').forEach((s) => s.addEventListener('change', () => busy(() => dash.setParams({ op: s.value }))));
  document.querySelectorAll('#store-search').forEach((s) => s.addEventListener('input', () => { OP.st.q = s.value.trim().toLowerCase(); OP.redrawStores(); }));
  document.querySelectorAll('#store-status').forEach((s) => s.addEventListener('change', () => { OP.st.status = s.value; OP.redrawStores(); }));
  document.querySelectorAll('#ero-search').forEach((s) => s.addEventListener('input', () => { OP.st.eq = s.value.trim().toLowerCase(); OP.redrawEro(); }));
  document.querySelectorAll('#ero-openall').forEach((b) => b.addEventListener('click', () => { OP.st.eall = true; dash.draw('erorows'); }));
  document.querySelectorAll('#ero-closeall').forEach((b) => b.addEventListener('click', () => { OP.st.eall = false; OP.st.eopen = new Set(); dash.draw('erorows'); }));
  document.querySelectorAll('.bv-nav a').forEach((a) => a.addEventListener('click', (ev) => {
    const id = (a.getAttribute('href') || '').slice(1); const t = id && document.getElementById(id);
    if (!t) return; ev.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelectorAll('.bv-nav a').forEach((x) => x.classList.toggle('on', x === a));
    try { dash.setLink(id); } catch (e) {}
  }));
  /* animasi saat terlihat di layar: kartu naik + grafik tumbuh; keluar layar = reset, jadi diputar ulang saat scroll balik */
  (function () {
    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) || !('IntersectionObserver' in window)) return;
    const sel = '.bv-intro, .bv-kpis > .bv-card, .bv-row > .bv-card, .bv-r6 > .bv-card, .bv-sec, .bv-scroll, .bv-chgrid, .bv-r5, .bv-erok > .bv-card, .bv-grid4 > .bv-card';
    const els = Array.from(document.querySelectorAll(sel)); if (!els.length) return;
    els.forEach((el) => { const p = el.parentElement; const sib = p ? Array.from(p.children).filter((x) => x.matches(sel)) : [el]; const k = Math.max(0, sib.indexOf(el));
      el.classList.add('bv-anim'); el.style.transitionDelay = Math.min(k, 6) * 70 + 'ms'; el.style.setProperty('--d', Math.min(k, 6) * 70 + 'ms'); });
    const reveal = (el) => { if (el.classList.contains('in')) return; clearTimeout(el.__opT); el.classList.remove('done'); el.classList.add('in'); el.__opT = setTimeout(() => el.classList.add('done'), 2600); };
    const reset = (el) => { if (!el.classList.contains('in')) return; clearTimeout(el.__opT); el.classList.remove('in', 'done'); };
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) reveal(en.target); else { const r = en.boundingClientRect, h = window.innerHeight || 800; if (r.bottom < 0 || r.top > h) reset(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
    const check = () => { const h = window.innerHeight || 800; els.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < h * 0.96 && r.bottom > 0) reveal(el); else if (r.bottom < 0 || r.top > h) reset(el); }); };
    let raf = 0; document.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; check(); }); }, true);
    setTimeout(check, 60); setTimeout(check, 1200);
    window.addEventListener('beforeprint', () => els.forEach((el) => el.classList.add('in', 'done')));
  })();
  /* sidebar & header ikut turun saat scroll, menu aktif mengikuti bagian yang sedang terlihat (seperti Boltech) */
  (function () {
    const side = document.querySelector('.bv-side'), shell = document.querySelector('.bv-shell'); if (!side || !shell) return;
    const links = Array.from(document.querySelectorAll('.bv-nav a')); const ids = links.map((a) => (a.getAttribute('href') || '').slice(1));
    const scroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p; } return null; };
    let raf = 0;
    function update() { raf = 0; const sc = scroller(shell); const top = sc ? sc.getBoundingClientRect().top : 0; const viewH = sc ? sc.clientHeight : window.innerHeight;
      let hd = document.querySelector('.bv-top'), hh = 0;
      if (hd && shell.offsetWidth <= 860) { hd.style.transform = ''; hd.classList.remove('float'); hd.__off = 0; hd = null; }
      if (hd) { const mn = hd.parentElement; const nat = hd.getBoundingClientRect().top - (hd.__off || 0);
        const maxOff = Math.max(0, mn.getBoundingClientRect().bottom - nat - hd.offsetHeight);
        const hoff = Math.min(Math.max(0, top + 6 - nat), maxOff); hd.__off = hoff;
        hd.style.transform = hoff ? 'translateY(' + Math.round(hoff) + 'px)' : ''; hd.classList.toggle('float', hoff > 0); hh = hd.offsetHeight; }
      if (side.offsetWidth) { const sn = side.getBoundingClientRect().top - (side.__off || 0); const so = Math.max(0, Math.min(top + 12 - sn, shell.offsetHeight - side.offsetHeight)); side.__off = so;
        side.style.transform = so ? 'translateY(' + Math.round(so) + 'px)' : ''; }
      let cur = ids[0]; ids.forEach((id) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top - top - hh <= Math.min(160, viewH * 0.3)) cur = id; });
      if (sc && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) cur = ids[ids.length - 1];
      if (!sc && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      links.forEach((a, i) => a.classList.toggle('on', ids[i] === cur));
      if (cur !== update._last) { update._last = cur; const la = links[ids.indexOf(cur)], nv = la && la.parentElement;
        if (nv && nv.scrollWidth > nv.clientWidth + 4) nv.scrollTo({ left: Math.max(0, la.offsetLeft - nv.offsetLeft - 8), behavior: 'smooth' }); } }
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    document.addEventListener('scroll', req, true); window.addEventListener('resize', req); req(); setTimeout(req, 800);
    window.addEventListener('beforeprint', () => { side.style.transform = ''; const hd = document.querySelector('.bv-top'); if (hd) hd.style.transform = ''; });
  })();
  /* tombol Full: tabel tampil layar penuh (Esc / Tutup untuk kembali); posisinya dikunci ke layar saat halaman di-scroll */
  (function () {
    let full = null, raf = 0;
    const scroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p; } return null; };
    const place = () => { raf = 0; if (!full) return; const sc = scroller(full); let vt = 0, vh = window.innerHeight;
      if (sc) { const r = sc.getBoundingClientRect(); vt = Math.max(0, r.top); vh = Math.min(window.innerHeight, r.bottom) - vt; }
      const cur = parseFloat(full.style.top) || 0; const r = full.getBoundingClientRect();
      full.style.top = Math.round(cur + (vt + 14 - r.top)) + 'px'; full.style.height = Math.max(240, vh - 28) + 'px'; };
    const req = () => { if (full && !full.__pop && !raf) raf = requestAnimationFrame(place); };
    // top layer (Popover API): tabel full-screen selalu menempel ke layar, tidak ikut bergeser saat di-scroll; fallback ke posisi manual di bawah
    const canPop = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
    const close = () => { if (!full) return; if (full.__pop) { try { full.hidePopover(); } catch (e) { /* sudah tertutup */ } full.removeAttribute('popover'); full.classList.remove('op-pop'); full.__pop = false; }
      full.classList.remove('full'); full.style.top = ''; full.style.height = ''; const b = full.querySelector('.op-fbtn'); if (b) b.setAttribute('aria-pressed', 'false'); full = null; };
    document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('.op-fbtn'); if (!b) return; const w = document.getElementById(b.getAttribute('data-full')); if (!w) return;
      const was = w === full; close(); if (was) return; full = w; w.classList.add('full'); b.setAttribute('aria-pressed', 'true');
      if (canPop) { try { w.setAttribute('popover', 'manual'); w.classList.add('op-pop'); w.showPopover(); w.__pop = true; } catch (e) { w.removeAttribute('popover'); w.classList.remove('op-pop'); w.__pop = false; } }
      if (!w.__pop) { w.style.top = '14px'; place(); setTimeout(place, 60); } });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') close(); });
    document.addEventListener('scroll', req, true); window.addEventListener('resize', req);
  })();
})();
