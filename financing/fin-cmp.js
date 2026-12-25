// ===== Komparasi 2 TSH (head-to-head) =====
(function () {
  const X = window.FX;
  const n = (v) => +v || 0;
  // default kosong: TSH A dan TSH B harus dipilih dua-duanya
  const pickAB = (names) => {
    const p = dash.params();
    const A = p.cmpA && names.includes(p.cmpA) ? p.cmpA : null;
    const B = p.cmpB && names.includes(p.cmpB) && p.cmpB !== A ? p.cmpB : null;
    return { A, B };
  };
  X.cmpPick = pickAB;

  // Semua metrik per TSH (ikut filter Territory / LOB / BU, tidak ikut filter TSH)
  X.cmpAll = function (trx, sites, period, cust, ti, titarget) {
    const P = period[0]; if (!P) return null;
    const p = X.P();
    const S = new Map();
    for (const s of sites) {
      if (p.terr && s.territory !== p.terr) continue;
      if (p.lob && s.lob !== p.lob) continue;
      if (p.bu && X.bu(s.bu) !== p.bu) continue;
      if (s.tsh) S.set(s.site, s);
    }
    const T = new Map();
    const get = (t) => { if (!T.has(t)) T.set(t, { tsh: t, mtd: X.zero(), lm: X.zero(), lmf: X.zero(), w1: X.zero(), w2: X.zero(), dd: X.zero(), lw: X.zero(), site: new Map(), master: 0, c: { b: 0, p: 0, l: 0, nb: 0, np: 0, lb: 0, lp: 0, ll: 0, w1: 0, w2: 0 }, ti: { q: 0, lmq: 0, lmf: 0, dev: 0, lmdev: 0, v: 0, w1: 0, w2: 0, sdev: new Map(), sti: new Map() }, day: new Map() }); return T.get(t); };
    for (const s of S.values()) get(s.tsh).master++;
    const row = (r) => { const o = { sales: n(r.sales), nota: n(r.nota), a_fin: 0, n_fin: 0 }; for (const k of X.RAW) { o['a_' + k] = n(r['a_' + k]); o['n_' + k] = n(r['n_' + k]); } for (const k of X.FINK) { o.a_fin += o['a_' + k]; o.n_fin += o['n_' + k]; } return o; };
    for (const r of trx) {
      const s = S.get(r.site); if (!s) continue;
      const d = r.date; if (d > P.cut) continue;
      const g = get(s.tsh); const o = row(r);
      if (d >= P.mStart) {
        X.addTo(g.mtd, o);
        const st = g.site.get(r.site) || { s: 0, c: 0, f: 0 }; st.s += o.sales; st.c += o.a_onl; st.f += o.a_fin; g.site.set(r.site, st);
        const dy = g.day.get(d) || { s: 0, f: 0 }; dy.s += o.sales; dy.f += o.a_fin; g.day.set(d, dy);
      }
      if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) X.addTo(g.lm, o);
      if (P.lmOk && d >= P.pmStart && d <= P.pmEnd) X.addTo(g.lmf, o);
      if (d >= P.w1Start && d <= P.w1End) X.addTo(g.w1, o);
      if (d >= P.w2Start && d <= P.w2End) X.addTo(g.w2, o);
      if (d === P.cut) X.addTo(g.dd, o);
      if (d === P.lw) X.addTo(g.lw, o);
    }
    for (const r of cust || []) {
      const s = S.get(r.site); if (!s) continue; const d = r.date; if (d > P.cut) continue;
      const c = get(s.tsh).c; const as = n(r.s_bule) + n(r.s_potensi);
      if (d >= P.mStart) { c.b += n(r.s_bule); c.p += n(r.s_potensi); c.l += n(r.s_lokal); c.nb += n(r.n_bule) + n(r.n_potensi); }
      if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) { c.lb += as; c.ll += as + n(r.s_lokal); }
      if (d >= P.w1Start && d <= P.w1End) c.w1 += as;
      if (d >= P.w2Start && d <= P.w2End) c.w2 += as;
    }
    for (const r of ti || []) {
      const s = S.get(r.site); if (!s) continue; const d = r.date; if (d > P.cut) continue;
      const t = get(s.tsh).ti; const q = n(r.ti_q), dv = n(r.dev_q);
      if (d >= P.mStart) { t.q += q; t.dev += dv; t.v += n(r.ti_v); t.sdev.set(r.site, (t.sdev.get(r.site) || 0) + dv); t.sti.set(r.site, (t.sti.get(r.site) || 0) + q); }
      if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) { t.lmq += q; t.lmdev += dv; }
      if (P.lmOk && d >= P.pmStart && d <= P.pmEnd) t.lmf += q;
      if (d >= P.w1Start && d <= P.w1End) t.w1 += q;
      if (d >= P.w2Start && d <= P.w2End) t.w2 += q;
    }
    const mon = P.cut.slice(0, 7);
    const TG = new Map(); for (const r of titarget || []) if (String(r.month) === mon) TG.set(r.tsh, r);
    const out = new Map();
    for (const [t, g] of T) {
      const m = g.mtd, lm = g.lm, f = P.w1f, c = g.c, q = g.ti;
      const o = { tsh: t, label: TG.get(t) ? TG.get(t).label : t, grp: TG.get(t) ? TG.get(t).grp : '' };
      o.sales = m.sales; o.sales_lm = P.lmOk ? lm.sales : null; o.mom_sales = P.lmOk ? X.chg(m.sales, lm.sales) : null;
      o.proj = m.sales / P.day * P.dim; o.proj_vs_lm = P.lmOk ? X.chg(o.proj, g.lmf.sales) : null;
      o.nota = m.nota; o.ticket = X.div(m.sales, m.nota);
      let act = 0, nofin = 0, sobOk = 0, sobN = 0, gap = 0;
      for (const st of g.site.values()) { if (st.s > 0) { act++; sobN++; if (st.c >= st.s * X.CNPT) sobOk++; else gap += st.s * X.CNPT - st.c; if (!st.f) nofin++; } }
      o.master = g.master; o.active = act; o.nonact = Math.max(0, g.master - act); o.nofin = nofin; o.per_store = X.div(m.sales, act);
      o.day_sales = g.dd.sales; o.day_vs_lw = X.chg(g.dd.sales, g.lw.sales); o.day_fin = g.dd.a_fin; o.day_pct = X.div(g.dd.a_fin, g.dd.sales); o.day_nota = g.dd.nota;
      o.fin = m.a_fin; o.fin_pct = X.div(m.a_fin, m.sales); o.fin_pct_lm = P.lmOk ? X.div(lm.a_fin, lm.sales) : null;
      o.fin_pct_chg = o.fin_pct != null && o.fin_pct_lm != null ? o.fin_pct - o.fin_pct_lm : null;
      o.mom_fin = P.lmOk ? X.chg(m.a_fin, lm.a_fin) : null; o.fin_trx = m.n_fin; o.fin_ticket = X.div(m.a_fin, m.n_fin);
      for (const k of X.FINK) { o['f_' + k] = m['a_' + k]; o['ar_' + k] = X.div(m['a_' + k], m.sales); o['q_' + k] = m['n_' + k]; o['mom_' + k] = P.lmOk ? X.chg(m['a_' + k], lm['a_' + k]) : null; }
      o.w2_sales = g.w2.sales; o.w1_sales = g.w1.sales * f; o.wow_sales = X.chg(o.w1_sales, o.w2_sales);
      o.w2_fin = g.w2.a_fin; o.w1_fin = g.w1.a_fin * f; o.wow_fin = X.chg(o.w1_fin, o.w2_fin);
      o.w2_pct = X.div(g.w2.a_fin, g.w2.sales); o.w1_pct = X.div(g.w1.a_fin, g.w1.sales);
      for (const [k] of X.PM) o['s_' + k] = X.div(X.pmAmt(m, k), m.sales);
      o.cnp = m.a_onl; o.cnp_q = m.n_onl; o.sob = X.div(m.a_onl, m.sales); o.sob_lm = P.lmOk ? X.div(lm.a_onl, lm.sales) : null;
      o.sob_chg = o.sob != null && o.sob_lm != null ? o.sob - o.sob_lm : null;
      o.sob_ok = sobOk; o.sob_n = sobN; o.sob_rate = X.div(sobOk, sobN); o.cnp_gap = gap;
      const asg = c.b + c.p, ctot = c.b + c.p + c.l;
      o.asing = asg; o.asing_pct = X.div(asg, ctot); o.asing_lm = P.lmOk ? c.lb : null; o.asing_mom = P.lmOk ? X.chg(asg, c.lb) : null;
      o.asing_pct_lm = P.lmOk ? X.div(c.lb, c.ll) : null; o.asing_pct_chg = o.asing_pct != null && o.asing_pct_lm != null ? o.asing_pct - o.asing_pct_lm : null;
      o.asing_n = c.nb; o.asing_ticket = X.div(asg, c.nb); o.s_bule = c.b; o.s_potensi = c.p;
      o.w2_asing = c.w2; o.w1_asing = c.w1 * f; o.asing_wow = X.chg(o.w1_asing, o.w2_asing);
      const tg = TG.get(t);
      o.ti_target = tg ? n(tg.target) : null; o.ti_q = q.q; o.ti_est = q.q / P.day * P.dim;
      o.ti_ach = o.ti_target ? q.q / o.ti_target : null; o.ti_est_ach = o.ti_target ? o.ti_est / o.ti_target : null;
      o.ti_gap = o.ti_target != null ? Math.max(0, o.ti_target - q.q) : null; o.ti_perday = o.ti_gap != null && P.dim > P.day ? o.ti_gap / (P.dim - P.day) : null;
      o.ti_ar = X.div(q.q, q.dev); o.ti_ar_lm = P.lmOk && q.lmdev ? q.lmq / q.lmdev : null; o.ti_ar_chg = o.ti_ar != null && o.ti_ar_lm != null ? o.ti_ar - o.ti_ar_lm : null;
      o.ti_lm = P.lmOk ? q.lmq : null; o.ti_mom = P.lmOk ? X.chg(q.q, q.lmq) : null; o.ti_lmf = P.lmOk ? q.lmf : null;
      o.ti_w2 = q.w2; o.ti_w1 = q.w1 * f; o.ti_wow = X.chg(o.ti_w1, o.ti_w2); o.ti_v = q.v; o.ti_avg = X.div(q.v, q.q); o.dev_q = q.dev;
      let noti = 0; for (const [st, dv] of q.sdev) if (dv > 0 && !(q.sti.get(st) > 0)) noti++;
      o.ti_noclose = noti;
      o._day = g.day;
      out.set(t, o);
    }
    return out;
  };

  // metrik: [section, key, label, fmt, better]  better: 1 = lebih tinggi lebih baik, -1 = lebih rendah lebih baik, 0 = netral
  const M = [
    ['Ringkasan', 'sales', 'Sales MTD', 'rp', 1], ['Ringkasan', 'mom_sales', 'Sales vs bulan lalu (MoM)', 'spct', 1], ['Ringkasan', 'proj', 'Proyeksi sales akhir bulan', 'rp', 1],
    ['Ringkasan', 'proj_vs_lm', 'Proyeksi vs bulan lalu penuh', 'spct', 1], ['Ringkasan', 'nota', 'Jumlah nota', 'int', 1], ['Ringkasan', 'ticket', 'Rata-rata per nota', 'rp', 1],
    ['Ringkasan', 'master', 'Jumlah store', 'int', 0], ['Ringkasan', 'active', 'Store aktif jualan', 'int', 0], ['Ringkasan', 'nonact', 'Store non-aktif jualan', 'int', -1],
    ['Ringkasan', 'per_store', 'Sales per store aktif', 'rp', 1], ['Ringkasan', 'nofin', 'Store aktif tanpa financing', 'int', -1],
    ['Review harian', 'day_sales', 'Sales tanggal review', 'rp', 1], ['Review harian', 'day_vs_lw', 'Sales vs hari sama minggu lalu', 'spct', 1], ['Review harian', 'day_fin', 'Financing tanggal review', 'rp', 1],
    ['Review harian', 'day_pct', 'FIN% tanggal review', 'pct', 1], ['Review harian', 'day_nota', 'Nota tanggal review', 'int', 1],
    ['Financing', 'fin', 'Financing MTD', 'rp', 1], ['Financing', 'fin_pct', 'FIN% (financing / sales)', 'pct', 1], ['Financing', 'fin_pct_chg', 'FIN% vs bulan lalu', 'pp', 1],
    ['Financing', 'mom_fin', 'Financing MoM', 'spct', 1], ['Financing', 'fin_trx', 'Qty financing', 'int', 1], ['Financing', 'fin_ticket', 'Rata-rata per transaksi financing', 'rp', 1],
    ['Financing', 'f_hci', 'HCI', 'rp', 1, 'hci'], ['Financing', 'ar_hci', 'HCI FIN%', 'pct', 1, 'hci'],
    ['Financing', 'f_ind', 'Indodana', 'rp', 1, 'ind'], ['Financing', 'ar_ind', 'Indodana FIN%', 'pct', 1, 'ind'],
    ['Financing', 'f_kdv', 'Kredivo', 'rp', 1, 'kdv'], ['Financing', 'ar_kdv', 'Kredivo FIN%', 'pct', 1, 'kdv'],
    ['Financing', 'f_akl', 'Akulaku', 'rp', 1, 'akl'], ['Financing', 'ar_akl', 'Akulaku FIN%', 'pct', 1, 'akl'],
    ['Financing', 'f_spl', 'SPayLater', 'rp', 1, 'spl'], ['Financing', 'ar_spl', 'SPayLater FIN%', 'pct', 1, 'spl'],
    ['Financing', 'f_fo', 'Fin lainnya', 'rp', 1, 'fo'], ['Financing', 'ar_fo', 'Fin lainnya FIN%', 'pct', 1, 'fo'],
    ['Mingguan', 'w2_sales', 'Sales {w2}', 'rp', 1], ['Mingguan', 'w1_sales', 'Sales {w1}', 'rp', 1], ['Mingguan', 'wow_sales', 'Sales WoW', 'spct', 1],
    ['Mingguan', 'w2_fin', 'Financing {w2}', 'rp', 1], ['Mingguan', 'w1_fin', 'Financing {w1}', 'rp', 1], ['Mingguan', 'wow_fin', 'Financing WoW', 'spct', 1],
    ['Mingguan', 'w2_pct', 'FIN% {w2}', 'pct', 1], ['Mingguan', 'w1_pct', 'FIN% {w1}', 'pct', 1],
    ['Payment method', 's_cash', 'Tunai', 'pct', 0], ['Payment method', 's_debit', 'Kartu debit', 'pct', 0], ['Payment method', 's_qris', 'QRIS', 'pct', 0],
    ['Payment method', 's_cc0', 'Kartu kredit cicilan 0%', 'pct', 0], ['Payment method', 's_ccr', 'Kartu kredit reguler', 'pct', 0], ['Payment method', 's_fin', 'Financing', 'pct', 0],
    ['Payment method', 's_va', 'Transfer / VA / e-wallet', 'pct', 0], ['Payment method', 's_vch', 'Voucher & poin', 'pct', 0], ['Payment method', 's_ti', 'Trade-in', 'pct', 0], ['Payment method', 's_onl', 'Click & pickup', 'pct', 0],
    ['Bule vs lokal', 'asing', 'Sales customer asing MTD', 'rp', 1], ['Bule vs lokal', 'asing_pct', '% asing dari sales', 'pct', 1], ['Bule vs lokal', 'asing_pct_chg', '% asing vs bulan lalu', 'pp', 1],
    ['Bule vs lokal', 'asing_mom', 'Value asing MoM', 'spct', 1], ['Bule vs lokal', 'asing_wow', 'Value asing WoW ({w1} vs {w2})', 'spct', 1], ['Bule vs lokal', 'asing_n', 'Nota asing', 'int', 1], ['Bule vs lokal', 'asing_ticket', 'Rata-rata per nota asing', 'rp', 1],
    ['CNP · SOB%', 'cnp', 'Value CNP MTD', 'rp', 1], ['CNP · SOB%', 'sob', 'SOB% (target 3%)', 'pct', 1], ['CNP · SOB%', 'sob_chg', 'SOB% vs bulan lalu', 'pp', 1],
    ['CNP · SOB%', 'sob_rate', 'Store capai SOB% 3%', 'pct0', 1], ['CNP · SOB%', 'cnp_gap', 'Kekurangan CNP store di bawah 3%', 'rp', -1],
    ['Trade-in', 'ti_target', 'Target unit', 'int', 0], ['Trade-in', 'ti_q', 'Unit trade-in MTD', 'int', 1], ['Trade-in', 'ti_ach', 'Achievement', 'pct', 1],
    ['Trade-in', 'ti_est_ach', 'Est. achievement akhir bulan', 'pct', 1], ['Trade-in', 'ti_gap', 'Kurang ke 100%', 'int', -1], ['Trade-in', 'ti_ar', 'AR% trade-in', 'pct', 1],
    ['Trade-in', 'ti_ar_chg', 'AR% trade-in vs bulan lalu', 'pp', 1], ['Trade-in', 'ti_mom', 'Unit MoM', 'spct', 1], ['Trade-in', 'ti_wow', 'Unit WoW ({w1} vs {w2})', 'spct', 1],
    ['Trade-in', 'ti_avg', 'Rata-rata nilai trade-in', 'rp', 0], ['Trade-in', 'ti_noclose', 'Store belum closing trade-in bulan ini', 'int', -1]
  ];
  X.CMP_M = M;

  dash.calc('cmp', {
    inputs: ['trx', 'sites', 'period', 'cust', 'ti', 'titarget'],
    title: 'Komparasi 2 TSH',
    description: 'Head-to-head TSH A vs TSH B untuk semua metrik dashboard (ikut filter Territory / LOB / BU dan tanggal review). Rank = posisi di antara semua TSH; rata-rata = rata-rata semua TSH.',
    fn: (trx, sites, period, cust, ti, titarget) => {
      const all = X.cmpAll(trx, sites, period, cust, ti, titarget); if (!all || !all.size) return [];
      const P = period[0];
      const names = [...all.keys()].sort((a, b) => a.localeCompare(b));
      const tg = new Map([...all.values()].map((o) => [o.tsh, o]));
      const { A, B } = pickAB(names, new Map([...all.values()].map((o) => [o.tsh, o.sales])), tg);
      const a = A && B ? all.get(A) : null, b = A && B ? all.get(B) : null;
      const lab = (s) => s.replace('{w1}', P.w1_lab).replace('{w2}', P.w2);
      return M.map(([sec, key, label, fmt, better, fk], i) => {
        const vals = [...all.values()].map((o) => o[key]).filter((v) => v != null && isFinite(v));
        const va = a ? a[key] : null, vb = b ? b[key] : null;
        const rank = (v) => (v == null || !better ? null : 1 + vals.filter((x) => (better > 0 ? x > v : x < v)).length);
        const ok = va != null && vb != null && isFinite(va) && isFinite(vb);
        const d = ok ? va - vb : null;
        let win = null; if (ok && better) win = Math.abs(d) < 1e-9 ? 'seri' : (better > 0 ? d > 0 : d < 0) ? 'A' : 'B';
        return {
          i, sec, key, label: lab(label), fmt, better, fk: fk || null, A, B, A_label: a ? a.label : A, B_label: b ? b.label : B, names: i === 0 ? names : null,
          a: va, b: vb, diff: d, rel: ok && (fmt === 'rp' || fmt === 'int') && vb ? va / vb - 1 : null, win,
          rank_a: rank(va), rank_b: rank(vb), n_tsh: vals.length, avg: vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : null
        };
      });
    }
  });

  dash.calc('cmpday', {
    inputs: ['trx', 'sites', 'period', 'cust', 'ti', 'titarget'],
    title: 'Komparasi 2 TSH per hari',
    description: 'Sales dan FIN% per hari bulan review untuk TSH A dan TSH B.',
    fn: (trx, sites, period, cust, ti, titarget) => {
      const all = X.cmpAll(trx, sites, period, [], [], titarget); if (!all || !all.size) return [];
      const P = period[0];
      const names = [...all.keys()].sort((a, b) => a.localeCompare(b));
      const tg = new Map([...all.values()].map((o) => [o.tsh, o]));
      const { A, B } = pickAB(names, new Map([...all.values()].map((o) => [o.tsh, o.sales])), tg);
      if (!A || !B) return [];
      const a = all.get(A), b = all.get(B); const out = [];
      for (let d = P.mStart; d <= P.cut; d = X.add(d, 1)) {
        const x = a._day.get(d) || { s: 0, f: 0 }, y = (b && b._day.get(d)) || { s: 0, f: 0 };
        out.push({ date: d, A, B, sa: x.s, sb: y.s, fa: x.f, fb: y.f, ara: X.div(x.f, x.s), arb: X.div(y.f, y.s), is_cut: d === P.cut });
      }
      return out;
    }
  });

  // ---------- drawings ----------
  const F = window.FF;
  const CA = '#79b8ff', CB = '#5fe0b8';
  const isNum = (v) => v !== null && v !== undefined && isFinite(v);
  const fmtV = (fmt, v) => (F[fmt] || F.text)(v);
  const diffTxt = (r) => {
    if (!isNum(r.diff)) return '—';
    if (r.fmt === 'pct' || r.fmt === 'pct0' || r.fmt === 'spct' || r.fmt === 'pp') return F.pp(r.diff);
    const s = (r.diff > 0 ? '+' : r.diff < 0 ? '−' : '') + (r.fmt === 'rp' ? F.rp(Math.abs(r.diff)).replace('Rp ', 'Rp ') : F.int(Math.abs(r.diff)));
    return r.rel != null ? s + ' (' + (r.rel > 0 ? '+' : r.rel < 0 ? '−' : '') + F.pct(Math.abs(r.rel)).replace('%', '') + '%)' : s;
  };
  X.cmpDiffTxt = diffTxt;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  dash.draw('cmppick', (sel) => {
    const d = dash.data('cmp');
    if (d.status !== 'ok' || !d.data.length) return;
    const r = d.data[0]; const side = sel.dataset.side; const names = r.names || [];
    const cur = side === 'a' ? r.A : r.B; const other = side === 'a' ? r.B : r.A;
    sel.replaceChildren(new Option('Pilih TSH', ''), ...names.filter((t) => t !== other).map((t) => new Option(t, t)));
    sel.value = cur || '';
    sel.onchange = () => { const v = sel.value || null; dash.setParams(side === 'a' ? { cmpA: v, cmpB: r.B === v ? null : r.B } : { cmpB: v, cmpA: r.A }); };
  });
  dash.draw('cmpswap', (btn) => {
    const d = dash.data('cmp');
    btn.textContent = '⇄ Tukar';
    if (d.status !== 'ok' || !d.data.length) { btn.disabled = true; return; }
    const r = d.data[0]; btn.disabled = !r.A || !r.B;
    btn.onclick = () => dash.setParams({ cmpA: r.B, cmpB: r.A });
  });
  dash.draw('cmpname', (e) => {
    const d = dash.data('cmp');
    if (d.status !== 'ok' || !d.data.length) { e.textContent = '—'; return; }
    e.textContent = (e.dataset.side === 'a' ? d.data[0].A : d.data[0].B) || '—';
  });

  const SEC_ORDER = ['Ringkasan', 'Review harian', 'Financing', 'Mingguan', 'Payment method', 'Bule vs lokal', 'CNP · SOB%', 'Trade-in'];
  X.cmpScore = (rows) => {
    const s = { A: 0, B: 0, seri: 0, sec: {} };
    for (const r of rows) { if (!r.win) continue; s[r.win]++; const o = s.sec[r.sec] || (s.sec[r.sec] = { A: 0, B: 0, seri: 0 }); o[r.win]++; }
    return s;
  };
  // keunggulan / ketertinggalan A terbesar, dinilai dari selisih rank di antara semua TSH
  X.cmpTop = (rows, k) => {
    const core = rows.filter((r) => r.better && r.win && r.win !== 'seri' && !r.fk && r.rank_a && r.rank_b);
    const g = (r) => Math.abs(r.rank_a - r.rank_b);
    return { up: core.filter((r) => r.win === 'A').sort((x, y) => g(y) - g(x)).slice(0, k), dn: core.filter((r) => r.win === 'B').sort((x, y) => g(y) - g(x)).slice(0, k) };
  };
  // grafik harian & tabel metrik baru muncul setelah TSH A dan B dipilih
  const cmpShow = (on) => { for (const id of ['cmp-harian', 'cmp-detail']) { const x = document.getElementById(id); if (x) x.style.display = on ? '' : 'none'; } };
  dash.draw('cmpscore', (box) => {
    const d = dash.data('cmp');
    if (d.status === 'loading') return;
    box.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { cmpShow(false); box.replaceChildren(el('div', 'fx-empty', 'Belum ada data.')); return; }
    const rows = d.data; const r0 = rows[0];
    cmpShow(!!(r0.A && r0.B));
    if (!r0.A || !r0.B) { box.replaceChildren(el('div', 'fx-empty fx-cmp-ask', 'Pilih TSH A dan TSH B untuk membandingkan.')); return; }
    const s = X.cmpScore(rows);
    const tot = s.A + s.B + s.seri || 1;
    const head = el('div', 'fx-vs-head');
    const side = (nm, lab, v, c, cls) => { const x = el('div', 'fx-vs-side ' + cls); x.style.setProperty('--c', c); x.append(el('span', 'nm', nm), el('small', null, lab !== nm ? lab : ''), el('b', null, String(v)), el('em', null, 'metrik unggul')); return x; };
    const mid = el('div', 'fx-vs-mid'); mid.append(el('b', null, 'VS'), el('small', null, s.seri + ' seri'));
    head.append(side(r0.A, r0.A_label, s.A, CA, 'a'), mid, side(r0.B || '—', r0.B_label || '', s.B, CB, 'b'));
    const bar = el('div', 'fx-vs-bar'); const ia = el('i'); ia.style.width = (s.A / tot * 100) + '%'; ia.style.background = CA; const is = el('i'); is.style.width = (s.seri / tot * 100) + '%'; is.style.background = 'var(--cds-chart-grid)'; const ib = el('i'); ib.style.width = (s.B / tot * 100) + '%'; ib.style.background = CB; bar.append(ia, is, ib);
    const grid = el('div', 'fx-vs-secs');
    for (const sec of SEC_ORDER) {
      const o = s.sec[sec]; if (!o) continue;
      const c = el('div', 'fx-vs-sec'); const w = o.A > o.B ? 'a' : o.B > o.A ? 'b' : '';
      if (w) c.classList.add('w-' + w);
      c.append(el('span', null, sec), el('b', null, o.A + ' : ' + o.B), el('small', null, w === 'a' ? r0.A + ' unggul' : w === 'b' ? r0.B + ' unggul' : 'imbang'));
      grid.append(c);
    }
    // kesimpulan otomatis: 3 keunggulan & 3 ketertinggalan A (dinilai dari selisih rank)
    const { up, dn } = X.cmpTop(rows, 3);
    const ul = el('ul', 'fx-ins');
    const li = (cls, color, txt) => { const l = el('li'); const dd = el('span', 'd', cls); dd.style.background = color; l.append(dd, el('span', null, txt)); ul.append(l); };
    const lead = s.A === s.B ? 'Imbang: ' + r0.A + ' dan ' + r0.B + ' sama-sama unggul di ' + s.A + ' metrik.' : (s.A > s.B ? r0.A : r0.B) + ' unggul di ' + Math.max(s.A, s.B) + ' dari ' + (s.A + s.B + s.seri) + ' metrik yang punya arah baik/buruk.';
    li('i', CA, lead);
    if (up.length) li('▲', 'var(--color-ok)', r0.A + ' lebih baik di: ' + up.map((r) => r.sec + ' – ' + r.label + ' (' + fmtV(r.fmt, r.a) + ' vs ' + fmtV(r.fmt, r.b) + ')').join('; ') + '.');
    if (dn.length) li('▼', 'var(--color-bad)', r0.A + ' tertinggal di: ' + dn.map((r) => r.sec + ' – ' + r.label + ' (' + fmtV(r.fmt, r.a) + ' vs ' + fmtV(r.fmt, r.b) + ')').join('; ') + '.');
    box.replaceChildren(head, bar, grid, ul);
  });

  window.FSORT = window.FSORT || {};
  dash.draw('cmptable', (tb) => {
    const d = dash.data('cmp');
    if (d.status === 'loading') return;
    if (d.status !== 'ok' || !d.data.length || !d.data[0].A || !d.data[0].B) { tb.replaceChildren(); return; }
    const rows = d.data; const r0 = rows[0]; const frag = [];
    const secSel = (window.FSORT.cmp && window.FSORT.cmp.sec) || '';
    let last = '';
    for (const r of rows) {
      if (secSel && r.sec !== secSel) continue;
      if (r.sec !== last) { last = r.sec; const g = el('tr', 'grp'); const td = el('td'); td.append(el('span', 'fx-grp-l', r.sec)); td.colSpan = 8; g.append(td); frag.push(g); }
      const tr = el('tr');
      const c0 = el('td', 'l'); if (r.fk) { const dot = el('i', 'fx-dot'); dot.style.background = window.FCOL.FC[r.fk]; c0.append(dot); } c0.append(document.createTextNode(r.label)); tr.append(c0);
      const ca = el('td', 'v-a', fmtV(r.fmt, r.a)), cb = el('td', 'v-b', fmtV(r.fmt, r.b));
      if (r.win === 'A') ca.classList.add('win'); if (r.win === 'B') cb.classList.add('win');
      const cd = el('td', null, diffTxt(r));
      if (r.better && isNum(r.diff) && Math.abs(r.diff) > 1e-9) cd.classList.add((r.better > 0 ? r.diff > 0 : r.diff < 0) ? 'ok' : 'bad');
      const cw = el('td', 'c'); if (r.win) { const t = el('span', 'fx-st ' + (r.win === 'A' ? 'is-a' : r.win === 'B' ? 'is-b' : ''), r.win === 'A' ? r0.A : r.win === 'B' ? r0.B : 'Seri'); cw.append(t); } else cw.textContent = '·';
      const rk = (v) => (v ? '#' + v + ' / ' + r.n_tsh : '—');
      tr.append(ca, cb, cd, cw, el('td', 'mute', rk(r.rank_a)), el('td', 'mute', rk(r.rank_b)), el('td', 'mute', fmtV(r.fmt, r.avg)));
      frag.push(tr);
    }
    tb.replaceChildren(...frag);
  });
  dash.draw('cmpsec', (sel) => {
    const st = window.FSORT.cmp || (window.FSORT.cmp = { sec: '' });
    sel.replaceChildren(new Option('Semua bagian', ''), ...SEC_ORDER.map((s) => new Option(s, s)));
    sel.value = st.sec;
    sel.onchange = () => { st.sec = sel.value; dash.draw('cmptable'); };
  });

  dash.draw('cmpday', (box) => {
    const d = dash.data('cmpday');
    if (d.status === 'loading') return;
    box.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { box.replaceChildren(el('div', 'fx-empty', 'Belum ada data.')); return; }
    const rows = d.data; const W = Math.max(320, box.clientWidth || 720), H = W < 520 ? 230 : 270;
    const m = { t: 14, r: 40, b: 26, l: 40 }; const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const mx = Math.max(1, ...rows.map((r) => Math.max(r.sa, r.sb))) * 1.1;
    const amx = Math.max(0.05, ...rows.map((r) => Math.max(r.ara || 0, r.arb || 0))) * 1.15;
    const sw = iw / rows.length, bw = Math.max(2, sw * 0.36);
    const NS = 'http://www.w3.org/2000/svg';
    const s = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    const gg = s('g', { class: 'fx-grid' });
    for (let i = 0; i <= 4; i++) { const y = m.t + ih - ih * i / 4; gg.append(s('line', { x1: m.l, x2: m.l + iw, y1: y, y2: y })); const t = s('text', { x: m.l - 6, y: y + 3, 'text-anchor': 'end' }); t.textContent = F.jt(mx * i / 4); gg.append(t); const t2 = s('text', { x: m.l + iw + 6, y: y + 3 }); t2.textContent = F.pct0(amx * i / 4); gg.append(t2); }
    svg.append(gg);
    const tip = (() => { let t = box.querySelector(':scope > .fx-tip'); if (!t) { t = el('div', 'fx-tip'); t.hidden = true; } return t; })();
    rows.forEach((r, i) => {
      const x = m.l + i * sw + sw * 0.12; const g = s('g', { class: 'fx-col' + (r.is_cut ? ' cut' : '') });
      const ha = r.sa / mx * ih, hb = r.sb / mx * ih;
      g.append(s('rect', { x, y: m.t + ih - ha, width: bw, height: ha, fill: CA, rx: 1.5 }), s('rect', { x: x + bw + 1, y: m.t + ih - hb, width: bw, height: hb, fill: CB, rx: 1.5 }));
      g.append(s('rect', { x: m.l + i * sw, y: m.t, width: sw, height: ih, fill: 'transparent' }));
      if (i % (W < 520 ? 3 : 2) === 0 || r.is_cut) { const t = s('text', { x: m.l + i * sw + sw / 2, y: H - 8, 'text-anchor': 'middle', class: 'fx-unit' }); t.textContent = String(+r.date.slice(8)); g.append(t); }
      g.addEventListener('mousemove', (ev) => {
        const lines = [[X.dlabel(r.date)], [r.A + ' sales', F.rp(r.sa), CA], [r.B + ' sales', F.rp(r.sb), CB], [r.A + ' FIN%', F.pct(r.ara)], [r.B + ' FIN%', F.pct(r.arb)]];
        tip.replaceChildren(...lines.map(([k, v, c], j) => { const rr = el('div', j ? 'r' : null); if (!j) { rr.append(el('b', null, k)); return rr; } const a = el('span', 'k'); if (c) { const ii = el('i'); ii.style.background = c; a.append(ii); } a.append(document.createTextNode(k)); rr.append(a, el('span', null, v)); return rr; }));
        tip.hidden = false; const bb = box.getBoundingClientRect(); let lx = ev.clientX - bb.left + 12; if (lx > bb.width - 200) lx = ev.clientX - bb.left - 210; tip.style.left = Math.max(0, lx) + 'px'; tip.style.top = Math.max(0, ev.clientY - bb.top - 20) + 'px';
      });
      g.addEventListener('mouseleave', () => { tip.hidden = true; });
      svg.append(g);
    });
    const line = (k, c, dash2) => { const pts = rows.map((r, i) => [m.l + i * sw + sw / 2, r[k] == null ? null : m.t + ih - r[k] / amx * ih]).filter((p) => p[1] != null); if (pts.length < 2) return; const pth = s('path', { d: 'M' + pts.map((p) => p.join(',')).join('L'), fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-dasharray': dash2 || '' }); pth.style.pointerEvents = 'none'; svg.append(pth); };
    line('ara', '#f08c2e', ''); line('arb', '#7c4ddb', '5 4');
    box.replaceChildren(svg, tip);
  });
})();
