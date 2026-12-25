// ===== Helpers (constants & pure functions) =====
window.FX = (function () {
  const FIN = [['hci', 'HCI'], ['ind', 'Indodana'], ['kdv', 'Kredivo'], ['akl', 'Akulaku'], ['spl', 'SPayLater'], ['fo', 'Fin lainnya']];
  const PM = [['cash', 'Tunai'], ['debit', 'Kartu debit'], ['qris', 'QRIS'], ['cc0', 'Kartu kredit cicilan 0%'], ['ccr', 'Kartu kredit reguler'], ['fin', 'Financing'], ['va', 'Transfer / VA / e-wallet'], ['vch', 'Voucher & poin'], ['ti', 'Trade-in'], ['onl', 'Click & pickup / online']];
  const RAW = ['cash', 'debit', 'qris', 'cc0', 'ccr', 'hci', 'ind', 'kdv', 'akl', 'spl', 'fo', 'va', 'vch', 'ti', 'onl', 'ret'];
  const FINK = FIN.map((f) => f[0]);
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const pad = (n) => String(n).padStart(2, '0');
  const D = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const iso = (t) => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  const add = (s, n) => iso(D(s) + n * 864e5);
  const dow = (s) => new Date(D(s)).getUTCDay();
  const monday = (s) => add(s, -((dow(s) + 6) % 7));
  const isoWeek = (s) => {
    const d = new Date(D(s)); const day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day + 3);
    const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((d - first) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  };
  const div = (a, b) => (b ? a / b : null);
  const chg = (a, b) => (b ? a / b - 1 : null);
  const zero = () => { const o = { sales: 0, nota: 0, a_fin: 0, n_fin: 0 }; for (const k of RAW) { o['a_' + k] = 0; o['n_' + k] = 0; } return o; };
  const addTo = (o, r) => { o.sales += r.sales; o.nota += r.nota; o.a_fin += r.a_fin; o.n_fin += r.n_fin; for (const k of RAW) { o['a_' + k] += r['a_' + k]; o['n_' + k] += r['n_' + k]; } return o; };
  const scale = (o, f) => { if (f && f !== 1) for (const k in o) if (typeof o[k] === 'number') o[k] *= f; return o; };
  const sumRange = (rows, a, b) => { const o = zero(); if (!a) return o; for (const r of rows) if (r.date >= a && r.date <= b) addTo(o, r); return o; };
  const pmAmt = (o, k) => (k === 'fin' ? o.a_fin : o['a_' + k]);
  const pmCnt = (o, k) => (k === 'fin' ? o.n_fin : o['n_' + k]);
  const dlabel = (s) => (s ? HARI[dow(s)] + ', ' + (+s.slice(8, 10)) + ' ' + BULAN[+s.slice(5, 7) - 1].slice(0, 3) : '—');
  const bu = (s) => { s = String(s || ''); return /^ibox/i.test(s) ? 'iBox' : /nasa|samsung/i.test(s) ? 'Samsung' : /xiaomi/i.test(s) ? 'Xiaomi' : /huawei/i.test(s) ? 'Huawei' : /honor/i.test(s) ? 'Honor' : 'Erafone'; };
  const DEF_TSH = 'Ade';
  const DEF_TERR = 'BALI NUSRA';  // sama dengan dashboard lain: bawaan Bali Nusra · Ade
  const P = () => { const p = Object.assign({}, dash.params()); if (p.tsh === 'all') p.tsh = null; else if (!p.tsh) p.tsh = DEF_TSH; if (p.terr === 'all') p.terr = null; else if (!p.terr) p.terr = DEF_TERR; return p; };
  return { CNPT: 0.03, DEF_TSH, P, scale, bu, FIN, PM, RAW, FINK, BULAN, HARI, pad, D, iso, add, dow, monday, isoWeek, div, chg, zero, addTo, sumRange, pmAmt, pmCnt, dlabel };
})();

// ===== Calcs =====
dash.calc('period', {
  inputs: ['trx'],
  title: 'Periode review',
  description: 'Tanggal review (default: tanggal data terakhir), MTD, pembanding bulan lalu di tanggal yang sama, dan minggu Senin–Minggu.',
  fn: (trx) => {
    const X = window.FX;
    let max = '', min = '9999';
    for (const r of trx) { if (r.date > max) max = r.date; if (r.date < min) min = r.date; }
    if (!max) return [];
    const p = window.FX.P();
    const cut = p.cut && p.cut >= min && p.cut <= max ? p.cut : max;
    const y = +cut.slice(0, 4), m = +cut.slice(5, 7), day = +cut.slice(8, 10);
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pmStart = X.iso(Date.UTC(y, m - 2, 1));
    const pdim = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
    const lmOk = pmStart >= min;
    const wStart = X.monday(cut);
    const w1Start = wStart;
    const w2Start = X.add(wStart, -7);
    const wd = (X.D(cut) - X.D(wStart)) / 864e5 + 1;
    return [{
      cut, cut_label: X.dlabel(cut), min, max, is_latest: cut === max,
      month_label: X.BULAN[m - 1] + ' ' + y, pm_label: X.BULAN[(m + 10) % 12] + ' ' + (m === 1 ? y - 1 : y),
      day, dim, days_left: dim - day,
      mStart: cut.slice(0, 8) + '01',
      lmOk, pmStart: lmOk ? pmStart : null, pmEndSame: lmOk ? pmStart.slice(0, 8) + X.pad(Math.min(day, pdim)) : null, pmEnd: lmOk ? pmStart.slice(0, 8) + X.pad(pdim) : null,
      wk: 'W' + X.isoWeek(cut), wStart, wdays: (X.D(cut) - X.D(wStart)) / 864e5 + 1,
      pwStart: X.add(wStart, -7), pwEnd: X.add(cut, -7), pwk: 'W' + X.isoWeek(X.add(wStart, -7)),
      w1: 'W' + X.isoWeek(w1Start), w1Start, w1End: cut, w1days: wd, w1f: 7 / wd, w1_partial: wd < 7, w1_lab: 'W' + X.isoWeek(w1Start) + (wd < 7 ? ' est.' : ''),
      w1_note: wd < 7 ? 'W' + X.isoWeek(w1Start) + ' estimasi 7 hari dari ' + wd + ' hari berjalan (' + X.dlabel(w1Start) + ' s/d ' + X.dlabel(cut) + ')' : 'W' + X.isoWeek(w1Start) + ' penuh',
      w2: 'W' + X.isoWeek(w2Start), w2_lab: 'W' + X.isoWeek(w2Start), w2Start: w2Start >= min ? w2Start : min, w2End: X.add(wStart, -1), w2_partial: w2Start < min,
      lw: X.add(cut, -7), lw_label: X.dlabel(X.add(cut, -7)), d7Start: X.add(cut, -7), d7End: X.add(cut, -1)
    }];
  }
});

dash.calc('base', {
  inputs: ['trx', 'sites'],
  title: 'Transaksi terfilter',
  description: 'Penjualan per site per hari digabung dengan master (territory, LOB, TSH, BU) dan disaring sesuai filter di atas. Sales = semua pembayaran kecuali return/replacement.',
  fn: (trx, sites) => {
    const X = window.FX;
    const p = window.FX.P();
    const S = new Map(sites.map((s) => [s.site, s]));
    const out = [];
    for (const r of trx) {
      const s = S.get(r.site);
      if (!s) continue;
      if (p.terr && s.territory !== p.terr) continue;
      if (p.lob && s.lob !== p.lob) continue;
      if (p.tsh && s.tsh !== p.tsh) continue;
      const bu = X.bu(s.bu);
      if (p.bu && bu !== p.bu) continue;
      const o = { site: r.site, date: r.date, name: s.name, tsh: s.tsh, lob: s.lob, territory: s.territory, bu, sales: +r.sales || 0, nota: +r.nota || 0, a_fin: 0, n_fin: 0 };
      for (const k of X.RAW) { o['a_' + k] = +r['a_' + k] || 0; o['n_' + k] = +r['n_' + k] || 0; }
      for (const k of X.FINK) { o.a_fin += o['a_' + k]; o.n_fin += o['n_' + k]; }
      out.push(o);
    }
    return out;
  }
});

dash.calc('kpi', {
  inputs: ['base', 'period', 'sites'],
  title: 'Ringkasan KPI',
  description: 'Sales, financing dan FIN% untuk MTD, hari review, minggu berjalan, dan pembandingnya.',
  fn: (base, period, sites) => {
    const X = window.FX, P = period[0];
    if (!P) return [];
    const S = (a, b) => X.sumRange(base, a, b);
    const mtd = S(P.mStart, P.cut), lm = S(P.pmStart, P.pmEndSame), lmf = S(P.pmStart, P.pmEnd);
    const wtd = S(P.wStart, P.cut), pw = S(P.pwStart, P.pwEnd), dd = S(P.cut, P.cut), lw = S(P.lw, P.lw), d7 = S(P.d7Start, P.d7End);
    const act = new Map();
    for (const r of base) if (r.date >= P.mStart && r.date <= P.cut) act.set(r.site, (act.get(r.site) || 0) + r.a_fin);
    let nofin = 0; for (const v of act.values()) if (!v) nofin++;
    const T = X.CNPT, SS = new Map();
    for (const r of base) if (r.date >= P.mStart && r.date <= P.cut) { const o = SS.get(r.site) || { s: 0, c: 0 }; o.s += r.sales; o.c += r.a_onl; SS.set(r.site, o); }
    let sobN = 0, sobOk = 0, gapSum = 0; for (const o of SS.values()) { if (o.s <= 0) continue; sobN++; if (o.c >= o.s * T) sobOk++; else gapSum += o.s * T - o.c; }
    const cnpBlock = {
      cnp: mtd.a_onl, cnp_q: mtd.n_onl, sob: X.div(mtd.a_onl, mtd.sales), cnp_target: mtd.sales * T, cnp_gap: Math.max(0, mtd.sales * T - mtd.a_onl),
      cnp_lm: P.lmOk ? lm.a_onl : null, sob_lm: P.lmOk ? X.div(lm.a_onl, lm.sales) : null, cnp_mom: P.lmOk ? X.chg(mtd.a_onl, lm.a_onl) : null,
      sob_chg: P.lmOk && lm.sales && mtd.sales ? X.div(mtd.a_onl, mtd.sales) - X.div(lm.a_onl, lm.sales) : null,
      day_cnp: dd.a_onl, day_cnp_q: dd.n_onl, day_sob: X.div(dd.a_onl, dd.sales), cnp_wtd: wtd.a_onl, sob_wtd: X.div(wtd.a_onl, wtd.sales), sob_pw: X.div(pw.a_onl, pw.sales),
      cnp_proj: mtd.a_onl / P.day * P.dim, sob_stores: sobN, sob_stores_ok: sobOk, sob_ok_rate: X.div(sobOk, sobN), sob_gap_stores: gapSum, cnp_target_pct: T
    };
    const p = window.FX.P();
    const total = sites.filter((s) => (!p.terr || s.territory === p.terr) && (!p.lob || s.lob === p.lob) && (!p.tsh || s.tsh === p.tsh) && (!p.bu || X.bu(s.bu) === p.bu)).length;
    return [{
      sales: mtd.sales, fin: mtd.a_fin, fin_pct: X.div(mtd.a_fin, mtd.sales), fin_trx: mtd.n_fin, nota: mtd.nota,
      ticket: X.div(mtd.sales, mtd.nota), fin_ticket: X.div(mtd.a_fin, mtd.n_fin), ret: mtd.a_ret,
      sales_lm: P.lmOk ? lm.sales : null, fin_lm: P.lmOk ? lm.a_fin : null, fin_pct_lm: P.lmOk ? X.div(lm.a_fin, lm.sales) : null,
      mom_sales: P.lmOk ? X.chg(mtd.sales, lm.sales) : null, mom_fin: P.lmOk ? X.chg(mtd.a_fin, lm.a_fin) : null,
      fin_pct_chg: P.lmOk && lm.sales ? X.div(mtd.a_fin, mtd.sales) - X.div(lm.a_fin, lm.sales) : null,
      sales_lmfull: P.lmOk ? lmf.sales : null, fin_lmfull: P.lmOk ? lmf.a_fin : null,
      proj_sales: mtd.sales / P.day * P.dim, proj_fin: mtd.a_fin / P.day * P.dim,
      proj_vs_lm: P.lmOk ? X.chg(mtd.sales / P.day * P.dim, lmf.sales) : null,
      sales_wtd: wtd.sales, sales_pw: pw.sales, wow_sales: X.chg(wtd.sales, pw.sales),
      fin_wtd: wtd.a_fin, fin_pw: pw.a_fin, wow_fin: X.chg(wtd.a_fin, pw.a_fin),
      day_sales: dd.sales, day_fin: dd.a_fin, day_pct: X.div(dd.a_fin, dd.sales), day_nota: dd.nota, day_fin_trx: dd.n_fin,
      day_lw_sales: lw.sales, day_lw_fin: lw.a_fin, day_vs_lw: X.chg(dd.sales, lw.sales), day_fin_vs_lw: X.chg(dd.a_fin, lw.a_fin),
      day_avg7: d7.sales / 7, day_vs_avg7: X.chg(dd.sales, d7.sales / 7), fin_avg7: d7.a_fin / 7, day_fin_vs_avg7: X.chg(dd.a_fin, d7.a_fin / 7),
      stores: total, stores_active: act.size, stores_nofin: nofin, ...cnpBlock
    }];
  }
});

dash.calc('byfin', {
  inputs: ['base', 'period'],
  title: 'Per financier',
  description: 'Nilai dan transaksi financing per financier: MTD, bulan lalu (periode sama), minggu lengkap terakhir vs sebelumnya, dan hari review.',
  fn: (base, period) => {
    const X = window.FX, P = period[0];
    if (!P) return [];
    const S = (a, b) => X.sumRange(base, a, b);
    const mtd = S(P.mStart, P.cut), lm = S(P.pmStart, P.pmEndSame), lmf = S(P.pmStart, P.pmEnd), w1 = X.scale(S(P.w1Start, P.w1End), P.w1f), w2 = S(P.w2Start, P.w2End), dd = S(P.cut, P.cut), lw = S(P.lw, P.lw);
    const rows = X.FIN.concat([['total', 'Total financing']]).map(([k, label]) => {
      const g = (o) => (k === 'total' ? o.a_fin : o['a_' + k]), n = (o) => (k === 'total' ? o.n_fin : o['n_' + k]);
      return {
        key: k, label, mtd: g(mtd), trx: n(mtd), share: X.div(g(mtd), mtd.a_fin), pct_sales: X.div(g(mtd), mtd.sales), ticket: X.div(g(mtd), n(mtd)),
        lm: P.lmOk ? g(lm) : null, mom: P.lmOk ? X.chg(g(mtd), g(lm)) : null, share_lm: P.lmOk ? X.div(g(lm), lm.a_fin) : null, lmfull: P.lmOk ? g(lmf) : null,
        w2: g(w2), w1: g(w1), wow: X.chg(g(w1), g(w2)), q_w2: n(w2), q_w1: n(w1),
        day: g(dd), day_trx: n(dd), day_lw: g(lw)
      };
    });
    return rows;
  }
});

dash.calc('bypm', {
  inputs: ['base', 'period'],
  title: 'Per payment method',
  description: 'Nilai pembayaran per metode: MTD, porsi dari sales, bulan lalu (periode sama), dan hari review. Return/replacement dipisah dan tidak dihitung sebagai sales.',
  fn: (base, period) => {
    const X = window.FX, P = period[0];
    if (!P) return [];
    const S = (a, b) => X.sumRange(base, a, b);
    const mtd = S(P.mStart, P.cut), lm = S(P.pmStart, P.pmEndSame), dd = S(P.cut, P.cut), wtd = S(P.wStart, P.cut), pw = S(P.pwStart, P.pwEnd);
    const rows = X.PM.map(([k, label]) => ({
      key: k, label, mtd: X.pmAmt(mtd, k), trx: X.pmCnt(mtd, k), share: X.div(X.pmAmt(mtd, k), mtd.sales),
      lm: P.lmOk ? X.pmAmt(lm, k) : null, share_lm: P.lmOk ? X.div(X.pmAmt(lm, k), lm.sales) : null, mom: P.lmOk ? X.chg(X.pmAmt(mtd, k), X.pmAmt(lm, k)) : null,
      share_chg: P.lmOk && lm.sales ? X.div(X.pmAmt(mtd, k), mtd.sales) - X.div(X.pmAmt(lm, k), lm.sales) : null,
      wow: X.chg(X.pmAmt(wtd, k), X.pmAmt(pw, k)),
      day: X.pmAmt(dd, k), day_share: X.div(X.pmAmt(dd, k), dd.sales)
    }));
    rows.push({ key: 'ret', label: 'Return / replacement (di luar sales)', mtd: mtd.a_ret, trx: mtd.n_ret, share: null, lm: P.lmOk ? lm.a_ret : null, share_lm: null, mom: P.lmOk ? X.chg(mtd.a_ret, lm.a_ret) : null, share_chg: null, wow: X.chg(wtd.a_ret, pw.a_ret), day: dd.a_ret, day_share: null });
    return rows;
  }
});

dash.calc('byday', {
  inputs: ['base', 'period'],
  title: 'Per hari (bulan review)',
  description: 'Sales, financing per financier, FIN% dan payment method per tanggal di bulan review, dengan sales tanggal yang sama bulan lalu.',
  fn: (base, period) => {
    const X = window.FX, P = period[0];
    if (!P) return [];
    const M = new Map();
    for (const r of base) {
      if (r.date >= P.mStart && r.date <= P.cut) { if (!M.has(r.date)) M.set(r.date, X.zero()); X.addTo(M.get(r.date), r); }
    }
    const L = new Map();
    if (P.lmOk) for (const r of base) if (r.date >= P.pmStart && r.date <= P.pmEnd) { const k = +r.date.slice(8, 10); L.set(k, (L.get(k) || 0) + r.sales); }
    const LF = new Map();
    if (P.lmOk) for (const r of base) if (r.date >= P.pmStart && r.date <= P.pmEnd) { const k = +r.date.slice(8, 10); LF.set(k, (LF.get(k) || 0) + r.a_fin); }
    const out = [];
    for (let d = P.mStart; d <= P.cut; d = X.add(d, 1)) {
      const o = M.get(d) || X.zero(); const dn = +d.slice(8, 10);
      const row = { date: d, label: X.dlabel(d), dow: X.HARI[X.dow(d)], sales: o.sales, nota: o.nota, fin: o.a_fin, fin_trx: o.n_fin, fin_pct: X.div(o.a_fin, o.sales), sales_lm: P.lmOk ? (L.get(dn) || 0) : null, fin_lm: P.lmOk ? (LF.get(dn) || 0) : null, vs_lm: P.lmOk ? X.chg(o.sales, L.get(dn) || 0) : null, is_cut: d === P.cut };
      for (const k of X.FINK) { row['f_' + k] = o['a_' + k]; row['q_' + k] = o['n_' + k]; }
      for (const [k] of X.PM) row['p_' + k] = X.pmAmt(o, k);
      out.push(row);
    }
    return out;
  }
});

dash.calc('byweek', {
  inputs: ['base', 'period'],
  title: 'Per minggu (Senin–Minggu)',
  description: 'Sales, financing per financier dan FIN% per minggu kalender (Senin–Minggu, nomor minggu ISO) sampai tanggal review.',
  fn: (base, period) => {
    const X = window.FX, P = period[0];
    if (!P) return [];
    const W = new Map();
    for (const r of base) {
      if (r.date > P.cut) continue;
      const mon = X.monday(r.date);
      if (!W.has(mon)) W.set(mon, Object.assign(X.zero(), { first: r.date, last: r.date }));
      const o = W.get(mon); X.addTo(o, r); if (r.date < o.first) o.first = r.date; if (r.date > o.last) o.last = r.date;
    }
    return [...W.keys()].sort().map((mon) => {
      const o = W.get(mon); const end = X.add(mon, 6);
      const start = mon < P.min ? P.min : mon, stop = end > P.cut ? P.cut : end;
      const days = (X.D(stop) - X.D(start)) / 864e5 + 1;
      const row = { week: 'W' + X.isoWeek(mon), start, end: stop, days, partial: days < 7, sales: o.sales, fin: o.a_fin, fin_trx: o.n_fin, fin_pct: X.div(o.a_fin, o.sales), sales_day: o.sales / days, fin_day: o.a_fin / days };
      for (const k of X.FINK) row['f_' + k] = o['a_' + k];
      return row;
    });
  }
});

window.FX.groupAgg = function (base, P, keyOf, extra) {
  const X = window.FX;
  const G = new Map();
  const get = (r) => { const k = keyOf(r); if (!G.has(k)) G.set(k, { info: extra(r), mtd: X.zero(), lm: X.zero(), lmf: X.zero(), w1: X.zero(), w2: X.zero(), dd: X.zero(), lw: X.zero(), sites: new Set(), act: new Map() }); return G.get(k); };
  for (const r of base) {
    const g = get(r); g.sites.add(r.site);
    const d = r.date;
    if (d >= P.mStart && d <= P.cut) { X.addTo(g.mtd, r); g.act.set(r.site, (g.act.get(r.site) || 0) + r.a_fin); }
    if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) X.addTo(g.lm, r);
    if (P.lmOk && d >= P.pmStart && d <= P.pmEnd) X.addTo(g.lmf, r);
    if (d >= P.w1Start && d <= P.w1End) X.addTo(g.w1, r);
    if (d >= P.w2Start && d <= P.w2End) X.addTo(g.w2, r);
    if (d === P.cut) X.addTo(g.dd, r);
    if (d === P.lw) X.addTo(g.lw, r);
  }
  const out = [];
  for (const [key, g] of G) {
    X.scale(g.w1, P.w1f);
    const m = g.mtd;
    const row = Object.assign({ key }, g.info, {
      sales: m.sales, nota: m.nota, fin: m.a_fin, fin_trx: m.n_fin, fin_pct: X.div(m.a_fin, m.sales),
      sales_lm: P.lmOk ? g.lm.sales : null, fin_lm: P.lmOk ? g.lm.a_fin : null, mom_sales: P.lmOk ? X.chg(m.sales, g.lm.sales) : null, mom_fin: P.lmOk ? X.chg(m.a_fin, g.lm.a_fin) : null,
      fin_pct_lm: P.lmOk ? X.div(g.lm.a_fin, g.lm.sales) : null, fin_lmfull: P.lmOk ? g.lmf.a_fin : null, sales_lmfull: P.lmOk ? g.lmf.sales : null,
      w2_fin: g.w2.a_fin, w1_fin: g.w1.a_fin, wow_fin: X.chg(g.w1.a_fin, g.w2.a_fin), w2_q: g.w2.n_fin, w1_q: g.w1.n_fin, wow_q: X.chg(g.w1.n_fin, g.w2.n_fin),
      day_sales: g.dd.sales, day_fin: g.dd.a_fin, day_pct: X.div(g.dd.a_fin, g.dd.sales), lw_sales: g.lw.sales, day_vs_lw: X.chg(g.dd.sales, g.lw.sales),
      n_sites: g.sites.size, active: g.act.size, nofin: [...g.act.values()].filter((v) => !v).length
    });
    for (const k of X.FINK) {
      row['f_' + k] = m['a_' + k]; row['c_' + k] = X.div(m['a_' + k], m.a_fin);
      row['q_' + k] = m['n_' + k]; row['lm_' + k] = P.lmOk ? g.lm['a_' + k] : null; row['day_' + k] = g.dd['a_' + k];
      row['w2_' + k] = g.w2['a_' + k]; row['w1_' + k] = g.w1['a_' + k]; row['wow_' + k] = X.chg(g.w1['a_' + k], g.w2['a_' + k]);
    }
    for (const [k] of X.PM) { row['p_' + k] = X.pmAmt(m, k); row['s_' + k] = X.div(X.pmAmt(m, k), m.sales); row['nq_' + k] = X.pmCnt(m, k); }
    const T = X.CNPT;
    Object.assign(row, {
      cnp: m.a_onl, cnp_q: m.n_onl, sob: X.div(m.a_onl, m.sales),
      cnp_lm: P.lmOk ? g.lm.a_onl : null, sob_lm: P.lmOk ? X.div(g.lm.a_onl, g.lm.sales) : null, cnp_mom: P.lmOk ? X.chg(m.a_onl, g.lm.a_onl) : null,
      cnp_target: m.sales * T, cnp_gap: Math.max(0, m.sales * T - m.a_onl), sob_ok: m.sales > 0 && m.a_onl >= m.sales * T ? 1 : 0, has_sales: m.sales > 0 ? 1 : 0,
      cnp_w1: g.w1.a_onl, cnp_w2: g.w2.a_onl, sales_w1: g.w1.sales, sales_w2: g.w2.sales, sob_w1: X.div(g.w1.a_onl, g.w1.sales), sob_w2: X.div(g.w2.a_onl, g.w2.sales),
      day_cnp: g.dd.a_onl, day_sob: X.div(g.dd.a_onl, g.dd.sales)
    });
    row.sob_chg = row.sob !== null && row.sob_lm !== null ? row.sob - row.sob_lm : null;
    out.push(row);
  }
  const tf = out.reduce((a, r) => a + r.fin, 0), ts = out.reduce((a, r) => a + r.sales, 0);
  for (const r of out) { r.contr_fin = X.div(r.fin, tf); r.contr_sales = X.div(r.sales, ts); }
  return out.sort((a, b) => b.fin - a.fin);
};

dash.calc('bysite', {
  inputs: ['base', 'period'],
  title: 'Per store',
  description: 'Per store: financing per financier, FIN%, sales, payment method, MTD vs bulan lalu (periode sama), minggu lengkap terakhir vs sebelumnya, dan hari review.',
  fn: (base, period) => {
    const P = period[0];
    if (!P) return [];
    return window.FX.groupAgg(base, P, (r) => r.site, (r) => ({ site: r.site, name: r.name, tsh: r.tsh, lob: r.lob, territory: r.territory, bu: r.bu }));
  }
});

dash.calc('bybu', {
  inputs: ['base', 'period'],
  title: 'Per BU / channel',
  description: 'Per BU (Erafone, iBox, Samsung, Xiaomi, Huawei, Honor): financing per financier, FIN%, sales, payment method, MTD vs bulan lalu, minggu lengkap terakhir vs sebelumnya, dan jumlah store.',
  fn: (base, period) => {
    const P = period[0];
    if (!P) return [];
    return window.FX.groupAgg(base, P, (r) => r.bu, (r) => ({ bu: r.bu }));
  }
});

dash.calc('bytsh', {
  inputs: ['base', 'period'],
  title: 'Per TSH',
  description: 'Per TSH: financing per financier, FIN%, sales, payment method, MTD vs bulan lalu, minggu lengkap terakhir vs sebelumnya, dan jumlah store.',
  fn: (base, period) => {
    const P = period[0];
    if (!P) return [];
    return window.FX.groupAgg(base, P, (r) => r.tsh, (r) => ({ tsh: r.tsh, lob: r.lob, territory: r.territory }));
  }
});
