// ===== 3 bulan per store: trade-in, CNP SOB%, financing (2 bulan penuh sebelumnya + bulan review s/d tanggal review) =====
(function () {
  const X = window.FX, F = window.FF;
  const isNum = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  const jm = (v) => (!isNum(v) ? '—' : v === 0 ? '–' : Math.abs(v) >= 1e9 ? nf2.format(v / 1e9) + ' M' : nf0.format(v / 1e6)); // juta, >= 1000 jt ditulis M
  const keep = (s, p) => s && (!p.terr || s.territory === p.terr) && (!p.lob || s.lob === p.lob) && (!p.tsh || s.tsh === p.tsh) && (!p.bu || X.bu(s.bu) === p.bu);
  const td = (txt, cls) => { const c = document.createElement('td'); c.textContent = txt; if (cls) c.className = cls; return c; };
  const ST = { open: new Set(), k: 'f2', dir: -1 };
  window.FSORT = window.FSORT || {}; window.FSORT.m3 = ST;

  // bulan: [awal, akhir, label]; i=2 bulan review (MTD s/d tanggal review)
  const months = (P) => {
    const y = +P.cut.slice(0, 4), m = +P.cut.slice(5, 7), out = [];
    for (let i = 2; i >= 0; i--) {
      const a = X.iso(Date.UTC(y, m - 1 - i, 1)), e = i ? X.iso(Date.UTC(y, m - i, 0)) : P.cut;
      const lab = X.BULAN[+a.slice(5, 7) - 1].slice(0, 3);
      out.push({ a, e, ok: a >= P.min.slice(0, 7) + '-01', lab: i ? lab : lab + ' 1–' + (+P.cut.slice(8, 10)) });
    }
    return out;
  };
  X.m3months = months;

  dash.calc('m3site', {
    inputs: ['base', 'ti', 'sites', 'period'],
    title: 'Trade-in, CNP & financing per store 3 bulan',
    description: 'Per store (ikut filter): unit trade-in, CNP SOB% (click & pickup / sales) dan financing (nilai & FIN%) untuk 2 bulan penuh sebelumnya dan bulan review s/d tanggal review.',
    fn: (base, ti, sites, period) => {
      const P = period[0]; if (!P) return [];
      const M = months(P), p = X.P(), S = new Map(sites.map((s) => [s.site, s])), G = new Map();
      const mi = (d) => { for (let i = 0; i < 3; i++) if (M[i].ok && d >= M[i].a && d <= M[i].e) return i; return -1; };
      const get = (s) => {
        if (!G.has(s.site)) { const o = { site: s.site, name: s.name, tsh: s.tsh, territory: s.territory }; for (let i = 0; i < 3; i++) { o['s' + i] = 0; o['f' + i] = 0; o['c' + i] = 0; o['t' + i] = 0; o['d' + i] = 0; } G.set(s.site, o); }
        return G.get(s.site);
      };
      for (const r of base) {
        const i = mi(r.date); if (i < 0) continue;
        const o = get(S.get(r.site)); o['s' + i] += r.sales; o['f' + i] += r.a_fin; o['c' + i] += r.a_onl;
      }
      for (const r of ti) {
        const s = S.get(r.site); if (!keep(s, p)) continue;
        const i = mi(r.date); if (i < 0) continue;
        const q = +r.ti_q || 0, dv = +r.dev_q || 0; if (!q && !dv && !G.has(r.site)) continue;
        const o = get(s); o['t' + i] += q; o['d' + i] += dv;
      }
      return [...G.values()].map((o) => fill(o, M));
    }
  });
  const fill = (o, M) => { for (let i = 0; i < 3; i++) { const ok = !M || M[i].ok; o['sob' + i] = ok ? X.div(o['c' + i], o['s' + i]) : null; o['fp' + i] = ok ? X.div(o['f' + i], o['s' + i]) : null; if (M && !ok) { o['t' + i] = null; o['f' + i] = null; } } return o; };
  const agg = (rows, extra) => {
    const o = Object.assign({}, extra);
    for (const k of ['s', 'f', 'c', 't', 'd']) for (let i = 0; i < 3; i++) { const f = k + i; o[f] = rows.some((r) => isNum(r[f])) ? rows.reduce((a, r) => a + (isNum(r[f]) ? r[f] : 0), 0) : null; }
    for (let i = 0; i < 3; i++) { o['sob' + i] = isNum(o['f' + i]) ? X.div(o['c' + i], o['s' + i]) : null; o['fp' + i] = isNum(o['f' + i]) ? X.div(o['f' + i], o['s' + i]) : null; }
    return o;
  };
  const sortRows = (rows) => rows.slice().sort((a, b) => (b.f2 || 0) - (a.f2 || 0));
  // bulan review vs bulan lalu (rasio saja, karena bulan review belum penuh)
  const tone = (v, prev) => (!isNum(v) || !isNum(prev) ? '' : v > prev + 1e-4 ? ' ok' : v < prev - 1e-4 ? ' bad' : '');
  const rowOf = (r, isT) => {
    const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site;
    const c = td('', 'l'); const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = r.name; c.appendChild(s);
    if (!isT) { const t = document.createElement('span'); t.className = 'fx-tag'; t.textContent = r.site + ' · ' + r.tsh; c.appendChild(t); }
    tr.appendChild(c);
    for (let i = 0; i < 3; i++) tr.appendChild(td(F.int(r['t' + i]), i === 2 ? 'b' : ''));
    for (let i = 0; i < 3; i++) tr.appendChild(td(F.pct(r['sob' + i]), (i === 2 ? 'b' : '') + (i === 2 ? tone(r.sob2, r.sob1) : '')));
    for (let i = 0; i < 3; i++) tr.appendChild(td(jm(r['f' + i]), i === 2 ? 'b' : ''));
    for (let i = 0; i < 3; i++) tr.appendChild(td(F.pct(r['fp' + i]), (i === 2 ? 'b' : '') + (i === 2 ? tone(r.fp2, r.fp1) : '')));
    return tr;
  };

  dash.draw('m3mon', (th) => {
    const P = (dash.data('period').data || [])[0];
    th.textContent = P ? months(P)[+th.dataset.i].lab : '—';
  });
  dash.draw('m3table', (tb) => {
    const d = dash.data('m3site');
    if (d.status !== 'ok') { const tr = document.createElement('tr'); const c = td(d.status === 'loading' ? 'Memuat…' : d.status === 'error' ? 'Data gagal dimuat.' : 'Belum ada data.', 'l mute'); c.colSpan = 13; tr.appendChild(c); tb.replaceChildren(tr); return; }
    const rows = d.data;
    // satu TSH (default Ade): langsung tampil daftar store-nya
    const tshs = new Set(rows.map((r) => r.tsh));
    const st = tshs.size === 1 ? Object.assign({}, ST, { q: '1' }) : ST;
    X.tshTree(tb, { st, rows, row: rowOf, agg, sort: sortRows, draw: 'm3table', cols: 13 });
  });
})();
