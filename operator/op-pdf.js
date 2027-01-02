(function () {
  /* ---------- Save as PDF: laporan dibuat langsung di browser, mengikuti filter territory & operator ---------- */
  const OP = window.OP;
  const PDF_WR = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const PDF_WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  function PdfDoc() {
    const W = 842; let H = 595; const pages = []; let cur = null;
    const clean = (s) => String(s == null ? '' : s).replace(/[—–−]/g, '-').replace(/·/g, '|').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/✓/g, 'v').replace(/✗/g, 'x').replace(/÷/g, '/').replace(/×/g, 'x').replace(/[   ]/g, ' ').replace(/[^\x20-\x7e]/g, '');
    const n = (v) => (Math.round(v * 100) / 100).toString();
    const col = (hex) => { const h = String(hex || '#000').replace('#', ''); return [0, 2, 4].map((i) => n(parseInt(h.substr(i, 2), 16) / 255)).join(' '); };
    const tw = (s, size, bold) => { s = clean(s); const t = bold ? PDF_WB : PDF_WR; let w = 0; for (let i = 0; i < s.length; i++) w += t[s.charCodeAt(i) - 32] || 556; return w * size / 1000; };
    const api = { W, width: tw, H: 595,
      page(h) { H = h || 595; api.H = H; cur = { h: H, c: [] }; pages.push(cur); },
      rect(x, y, w, h, fill, stroke, lw) { let c = ''; if (fill) c += col(fill) + ' rg '; if (stroke) c += col(stroke) + ' RG ' + n(lw || 0.6) + ' w '; c += n(x) + ' ' + n(H - y - h) + ' ' + n(w) + ' ' + n(h) + ' re ' + (fill && stroke ? 'B' : fill ? 'f' : 'S'); cur.c.push(c); },
      line(x1, y1, x2, y2, color, lw, dash) { cur.c.push((dash ? '[' + dash + '] 0 d ' : '') + col(color) + ' RG ' + n(lw || 0.6) + ' w ' + n(x1) + ' ' + n(H - y1) + ' m ' + n(x2) + ' ' + n(H - y2) + ' l S' + (dash ? ' [] 0 d' : '')); },
      path(pts, color, lw, dash) { if (pts.length < 2) return; cur.c.push((dash ? '[' + dash + '] 0 d ' : '') + '1 j ' + col(color) + ' RG ' + n(lw || 1) + ' w ' + pts.map((p, i) => n(p[0]) + ' ' + n(H - p[1]) + (i ? ' l' : ' m')).join(' ') + ' S' + (dash ? ' [] 0 d' : '')); },
      text(x, y, s, o) { o = o || {}; const size = o.size || 9, b = !!o.bold; s = clean(s); if (o.max) { while (s.length > 1 && tw(s, size, b) > o.max) s = s.slice(0, -2) + '.'; }
        const w = tw(s, size, b); if (o.align === 'right') x -= w; else if (o.align === 'center') x -= w / 2;
        cur.c.push('BT /' + (b ? 'F2' : 'F1') + ' ' + n(size) + ' Tf ' + col(o.color || '#1b2333') + ' rg ' + n(x) + ' ' + n(H - y) + ' Td (' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ') Tj ET'); return w; },
      wrap(s, maxw, size, bold) { const words = clean(s).split(' '), lines = []; let l = ''; words.forEach((wd) => { const t = l ? l + ' ' + wd : wd; if (tw(t, size, bold) > maxw && l) { lines.push(l); l = wd; } else l = t; }); if (l) lines.push(l); return lines; },
      bytes() { const objs = []; objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'; objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        const kids = []; pages.forEach((p, i) => { const po = 5 + i * 2, co = po + 1, body = p.c.join('\n'); kids.push(po + ' 0 R');
          objs[po] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + n(p.h) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + co + ' 0 R >>';
          objs[co] = '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream'; });
        objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
        let out = '%PDF-1.4\n'; const offs = []; for (let k = 1; k < objs.length; k++) { offs[k] = out.length; out += k + ' 0 obj\n' + objs[k] + '\nendobj\n'; }
        const xr = out.length; out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n'; for (let k = 1; k < objs.length; k++) out += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
        out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
        const u = new Uint8Array(out.length); for (let k = 0; k < out.length; k++) u[k] = out.charCodeAt(k) & 255; return u; } };
    return api;
  }

  const PC = { navy: '#14234b', fg: '#1b2333', mute: '#6b7385', line: '#d9deea', ok: '#1f9d6b', warn: '#c98a00', bad: '#c0392b', k1: '#3b6fe0', k2: '#1f9d6b', k3: '#7c4ddb', k4: '#f08c2e', k5: '#e0457b', grid: '#e8ecf5' };
  const OPC = { Indosat: '#e0a800', 'XL Axiata': '#1f5fd1', Telkomsel: '#e0202f', Smartfren: '#b0177e' };
  const stc = (v) => (v == null ? PC.mute : v >= 1 ? PC.ok : v >= 0.85 ? PC.warn : PC.bad);
  const sgc = (v) => (v == null ? PC.mute : v >= 0 ? PC.ok : PC.bad);
  const pcc = (c) => ({ ok: PC.ok, warn: PC.warn, bad: PC.bad }[c] || PC.mute);
  const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const tl = (t) => (t === 'SEMUA' ? 'Semua territory' : t.replace(/\b\w+/g, (s) => s[0] + s.slice(1).toLowerCase()));
  const need = (v) => (v == null ? '-' : v <= 0 ? 'tercapai' : OP.rp(v));
  const dfmt = (s) => { const q = String(s).split('-'); return q[2] + '/' + q[1] + '/' + q[0]; };

  function buildReport(scopeTsh, opPick) {
    const p0 = OP.p(), p = { ...p0, terr: p0.region, op: ['SEMUA', 'Indosat', 'XL Axiata', 'Telkomsel'].includes(opPick) ? opPick : p0.op }, info = (OP.rows('info') || [])[0], kpi = OP.rows('kpi'), tsh = OP.rows('tsh'), stores0 = OP.rows('stores'), daily = OP.rows('daily'), chan = OP.rows('channel'), ero0 = OP.rows('ero'), ten = OP.rows('tenor'), prm = OP.rows('promotor');
    if (!info || !kpi || !tsh || !stores0 || !daily || !chan || !ero0 || !ten) return null;
    const inT = (x) => p.terr === 'SEMUA' || x.territory === p.terr;
    const SC = (scopeTsh === undefined || scopeTsh === null ? p0.tsh : scopeTsh) || null, opL = p.op === 'SEMUA' ? 'semua operator' : p.op;
    const tshAll = tsh.filter((x) => inT(x) && x.operator === p.op).sort((a, b) => b.mtd - a.mtd);
    const t = SC ? tshAll.find((x) => x.tsh === SC) : kpi.find((x) => x.territory === p.terr && x.operator === p.op);
    if (!t) return null;
    const rs = SC ? tshAll.filter((x) => x.tsh === SC) : tshAll;
    const stores = stores0.filter((x) => inT(x) && x.operator === p.op && (!SC || x.tsh === SC));
    const area = tl(p.terr) + (SC ? ' | TSH ' + SC : '') + ' | ' + opL;
    const P = PdfDoc(), W = P.W, M = 28, CW = W - 2 * M; let pageNo = 0; const NP = 8;
    const bulan = OP.month(info.month);
    function header(title, h) { P.page(h); pageNo++; const H = P.H; P.rect(0, 0, W, 50, PC.navy);
      P.text(M, 24, 'Operator Performance Dashboard', { size: 16, bold: true, color: '#ffffff' });
      P.text(M, 40, area + ' | ' + bulan + ' | Data s/d ' + dfmt(info.cutoff) + ' | Hari ke-' + info.day + '/' + info.days_in_month + ' | Sisa ' + info.days_left + ' hari', { size: 8.5, color: '#cfd6e8' });
      P.text(W - M, 30, pageNo + '. ' + title, { size: 13, bold: true, color: '#ffffff', align: 'right' });
      P.line(M, H - 23, W - M, H - 23, PC.line, 0.5);
      P.text(M, H - 11, 'Revenue: Price untuk XL & Indosat, Inc Tax untuk Telkomsel. Estimasi = MTD / hari berjalan x ' + info.days_in_month + '. AR = unit operator / unit HP & iPhone. Status: >=100% on track, 85-99% waspada, <85% kritis.', { size: 6.8, color: PC.mute, max: CW - 60 });
      P.text(W - M, H - 11, 'Halaman ' + pageNo + ' / ' + NP, { size: 7, color: PC.mute, align: 'right' }); }
    function secTitle(x, y, s, sub) { P.text(x, y, s, { size: 10.5, bold: true, color: PC.navy }); if (sub) P.text(x + P.width(s, 10.5, true) + 8, y, sub, { size: 7.3, color: PC.mute }); }
    function panel(x, y, w, h, title, sub) { P.rect(x, y, w, h, '#ffffff', PC.line, 0.6); P.text(x + 10, y + 16, title, { size: 9, bold: true, color: PC.navy, max: w - 20 }); if (sub) P.text(x + 10, y + 27, sub, { size: 6.8, color: PC.mute, max: w - 20 }); }
    function table(x, y, cols, rows, o) { o = o || {}; const rh = o.rh || 17, hh = o.hh || 20, wsum = sum(cols, (c) => c.w), fs = o.size || 8;
      P.rect(x, y, wsum, hh, '#e8ecf5'); let cx = x; cols.forEach((c) => { P.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, y + hh / 2 + 3, c.h, { size: o.hsize || 7.3, bold: true, color: PC.mute, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
      let yy = y + hh; rows.forEach((r, ri) => { if (r.__sep) { P.rect(x, yy, wsum, rh, '#dfe5f2'); P.text(x + 5, yy + rh / 2 + 3, r.__sep, { size: fs, bold: true, color: PC.navy, max: wsum - 10 }); yy += rh; return; }
        const tot = r.__tot; if (tot) P.rect(x, yy, wsum, rh, '#eef1f7'); else if (ri % 2) P.rect(x, yy, wsum, rh, '#fafbfd');
        cx = x; cols.forEach((c, ci) => { let v = r[ci]; if (v == null) v = '-'; const cell = typeof v === 'object' ? v : { t: v };
          P.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, yy + rh / 2 + 3, cell.t, { size: fs, bold: tot || cell.bold, color: cell.c || PC.fg, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
        P.line(x, yy + rh, x + wsum, yy + rh, PC.line, 0.4); yy += rh; }); return yy; }
    function hlist(x, y, w, items, o) { o = o || {}; const rh = o.rh || 12.5, lw = o.lw || Math.min(130, w * 0.5), vw = o.vw || 52, bx = x + lw + 4, bw = Math.max(10, w - lw - vw - 8), mx = o.max || Math.max(...items.map((d) => d.v), 1);
      items.forEach((d, k) => { const yy = y + k * rh; P.text(x, yy + 8, d.l, { size: o.size || 7, max: lw - 2 }); P.rect(bx, yy + 2, bw, 7, PC.grid); P.rect(bx, yy + 2, Math.max(0, Math.min(1, d.v / mx)) * bw, 7, d.c || PC.k1);
        if (o.mark != null) P.line(bx + o.mark / mx * bw, yy, bx + o.mark / mx * bw, yy + 11, PC.fg, 0.7); P.text(x + w, yy + 8, d.t, { size: o.size || 7, bold: true, align: 'right', color: d.tc || PC.fg }); }); }
    function vbars(x, y, w, h, vals, labs, o) { o = o || {}; const mx = (o.max || Math.max(...vals, o.ref || 0, 1)) * 1.12, bw = w / vals.length;
      P.line(x, y + h, x + w, y + h, PC.line, 0.5);
      vals.forEach((v, k) => { const hh = Math.max(0, v) / mx * h; P.rect(x + k * bw + bw * 0.18, y + h - hh, bw * 0.64, hh, o.color ? o.color(v, k) : PC.k1); if (labs && labs[k]) P.text(x + k * bw + bw / 2, y + h + 9, labs[k], { size: 6.3, color: PC.mute, align: 'center' });
        if (o.vt) P.text(x + k * bw + bw / 2, y + h - hh - 3, o.vt(v, k), { size: 6.3, bold: k === vals.length - 1, align: 'center' }); });
      if (o.ref) { const ry = y + h - o.ref / mx * h; P.line(x, ry, x + w, ry, PC.bad, 0.8, '3 2'); } }

    /* ---- 1. Ringkasan ---- */
    header('Ringkasan');
    const kp = [
      { l: 'PENCAPAIAN MTD', v: OP.rp(t.mtd), s: OP.pct(t.ach) + ' dari target ' + OP.rp(t.target), c: PC.k1 },
      { l: 'ESTIMASI AKHIR BULAN', v: OP.rp(t.est), s: OP.pct(t.est_pct) + ' dari target | MoM ' + OP.sp(t.mom), c: PC.k2, sc: stc(t.est_pct) },
      { l: 'KEBUTUHAN PER HARI', v: need(t.need_daily), s: 'Rata-rata 7 hari terakhir ' + OP.rp(t.avg7), c: PC.k3, sc: t.avg7 >= t.need_daily ? PC.ok : PC.bad },
      { l: 'WEEK ON WEEK', v: OP.sp(t.wow), vc: sgc(t.wow), s: 'Minggu ini (pro-rata ' + info.week_days + ' hari) ' + OP.rp(t.w_cur) + ' vs minggu lalu ' + OP.rp(t.w_prev), c: PC.k4 },
      { l: 'AR% OPERATOR', v: OP.pct(t.ar), s: OP.num(t.qty) + ' unit operator / ' + OP.num(t.dev) + ' unit HP & iPhone', c: PC.k5 }];
    const kw = (CW - 4 * 10) / 5;
    kp.forEach((k, ix) => { const x = M + ix * (kw + 10), y = 62; P.rect(x, y, kw, 70, '#ffffff', PC.line, 0.6); P.rect(x, y, kw, 4, k.c);
      P.text(x + 12, y + 20, k.l, { size: 7, bold: true, color: PC.mute }); P.text(x + 12, y + 42, k.v, { size: 16, bold: true, color: k.vc || PC.fg, max: kw - 18 });
      P.wrap(k.s, kw - 20, 7.2).slice(0, 2).forEach((ln, li) => P.text(x + 12, y + 55 + li * 9, ln, { size: 7.2, color: li === 0 && k.sc ? k.sc : PC.mute })); });
    const ry = 146, lw0 = 470, H1 = 566 - ry;
    if (!SC) { const d = daily.filter((x) => x.territory === p.terr && x.operator === p.op).sort((a, b) => a.date.localeCompare(b.date)); const nd = t.target / info.days_in_month;
      panel(M, ry, lw0, H1 / 2 - 5, 'Penjualan harian', 'garis merah = kebutuhan rata-rata ' + OP.rp(nd) + '/hari');
      vbars(M + 12, ry + 36, lw0 - 24, H1 / 2 - 60, d.map((x) => x.rev), d.map((x, j) => (j % 2 === 0 ? String(+x.date.slice(8)) : '')), { ref: nd, color: (v) => (v >= nd ? PC.k1 : '#9fb7ef') }); }
    else { panel(M, ry, lw0, H1 / 2 - 5, 'Top 10 store by MTD', 'TSH ' + SC);
      hlist(M + 10, ry + 34, lw0 - 20, stores.slice().sort((a, b) => b.mtd - a.mtd).slice(0, 10).map((s) => ({ l: s.store, v: s.mtd, t: OP.rp(s.mtd) + ' | est ' + OP.pct(s.est_pct), tc: stc(s.est_pct) })), { rh: 13, lw: 190, vw: 110 }); }
    const y2 = ry + H1 / 2 + 5;
    panel(M, y2, lw0, H1 / 2 - 5, 'Pencapaian per provider vs threshold', 'bar = % ach MTD | garis = threshold | hijau hanya jika Ach & Est >= threshold');
    const opRows = ['Indosat', 'XL Axiata', 'Telkomsel'].map((o) => (SC ? tsh.find((x) => x.tsh === SC && x.operator === o) : kpi.find((x) => x.territory === p.terr && x.operator === o))).filter(Boolean).map((x) => OP.fx(x, x.operator, info));
    opRows.forEach((x, k) => { const thr = OP.thr[x.operator], yy = y2 + 44 + k * 34, bx = M + 100, bw = lw0 - 290; const pc = pcc(OP.passCls(x, thr));
      P.text(M + 12, yy + 9, x.operator, { size: 9, bold: true, color: OPC[x.operator] }); P.rect(bx, yy + 2, bw, 9, PC.grid); P.rect(bx, yy + 2, Math.min(1, (x.ach || 0) / 1.2) * bw, 9, OPC[x.operator]); P.line(bx + thr / 1.2 * bw, yy - 2, bx + thr / 1.2 * bw, yy + 15, PC.fg, 1);
      P.text(bx + bw + 8, yy + 9, 'Ach ' + OP.pct(x.ach) + ' | Est ' + OP.pct(x.est_pct), { size: 8, bold: true, color: pc });
      const nt = x.target ? (thr * x.target - x.mtd) / Math.max(1, (OP.focus(x.operator, info) || { left: info.days_left }).left) : null; P.text(bx, yy + 24, 'MTD ' + OP.rp(x.mtd) + ' / ' + OP.rp(x.target) + ' | butuh/hari ke ' + OP.pct(thr, 0) + ': ' + (nt == null ? '-' : nt <= 0 ? 'lolos' : OP.rp(nt)), { size: 7, color: PC.mute }); });
    const ix0 = M + lw0 + 14, iw = CW - lw0 - 14; panel(ix0, ry, iw, H1, 'Key insights');
    const ins = []; ins.push(['Estimasi ' + opL + ' ' + OP.pct(t.est_pct) + ' dari target' + (t.est_pct >= 1 ? ' - on track.' : '; butuh ' + need(t.need_daily) + '/hari vs rata-rata 7 hari ' + OP.rp(t.avg7) + '.'), stc(t.est_pct)]);
    if (t.mom != null) ins.push(['Estimasi vs bulan lalu: ' + OP.sp(t.mom) + '.', sgc(t.mom)]);
    if (t.wow != null) ins.push(['Minggu ini ' + (t.wow >= 0 ? 'naik ' : 'turun ') + OP.pct(Math.abs(t.wow)) + ' vs minggu lalu (pro-rata).', sgc(t.wow)]);
    ins.push(['AR operator ' + OP.pct(t.ar) + ' (' + OP.num(t.qty) + ' unit dari ' + OP.num(t.dev) + ' HP & iPhone).', PC.k5]);
    if (!SC && rs.length) { const s2 = rs.filter((x) => x.est_pct != null).sort((a, b) => b.est_pct - a.est_pct); if (s2.length) ins.push(['TSH terbaik ' + s2[0].tsh + ' (est ' + OP.pct(s2[0].est_pct) + '); paling perlu dorongan ' + s2[s2.length - 1].tsh + ' (est ' + OP.pct(s2[s2.length - 1].est_pct) + ').', PC.k1]); }
    const crit = stores.filter((s) => s.est_pct != null && s.est_pct < 0.85).length; ins.push([crit + ' dari ' + stores.filter((s) => s.target > 0).length + ' store ber-target estimasinya < 85%.', PC.bad]);
    const ns3 = stores.filter((s) => s.nosale_days >= 3).length; if (ns3) ins.push([ns3 + ' store tidak jual operator 3 hari atau lebih.', PC.warn]);
    let iy = ry + 36; ins.forEach((x) => { P.rect(ix0 + 12, iy - 6, 6, 6, x[1]); const ls = P.wrap(x[0], iw - 40, 8.3); ls.forEach((ln, li) => P.text(ix0 + 26, iy + li * 11, ln, { size: 8.3 })); iy += ls.length * 11 + 8; });

    /* ---- 2. Scorecard TSH ---- */
    header('Scorecard TSH');
    const cols = [{ h: 'TSH', w: 80, align: 'left' }, { h: 'Store', w: 40 }, { h: 'Target', w: 66 }, { h: 'MTD', w: 66 }, { h: '% Ach', w: 46 }, { h: 'Estimasi', w: 66 }, { h: '% Est', w: 46 }, { h: 'Butuh/hari', w: 62 }, { h: 'WoW', w: 46 }, { h: 'MoM', w: 46 }, { h: 'AR', w: 44 }, { h: 'Unit', w: 44 }, { h: 'Mix I | X | T', w: 90 }];
    cols[0].w += CW - sum(cols, (c) => c.w);
    secTitle(M, 72, 'Scorecard per TSH', 'warna % Est: hijau >=100%, kuning 85-99%, merah <85%');
    const mixT = (r) => (r.mix_indosat == null ? '-' : OP.pct(r.mix_indosat, 0) + ' | ' + OP.pct(r.mix_xl, 0) + ' | ' + OP.pct(r.mix_telkomsel, 0));
    const trow = (r, nm) => [nm || r.tsh, (r.active != null ? r.active + '/' : '') + r.stores, OP.rp(r.target), OP.rp(r.mtd), OP.pct(r.ach), OP.rp(r.est), { t: OP.pct(r.est_pct), c: stc(r.est_pct), bold: true }, need(r.need_daily), { t: OP.sp(r.wow), c: sgc(r.wow) }, { t: OP.sp(r.mom), c: sgc(r.mom) }, OP.pct(r.ar), OP.num(r.qty), p.op === 'SEMUA' ? mixT(r) : '-'];
    const trs = rs.map((r) => trow(r)); if (!SC) { const tt = trow(t, 'Total ' + tl(p.terr)); tt.__tot = 1; trs.push(tt); }
    table(M, 80, cols, trs, { rh: 24, size: 8.5 });

    /* ---- 3. Provider x TSH ---- */
    const names = SC ? [SC] : [...new Set(tsh.filter((x) => inT(x) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))];
    const ops3 = ['Indosat', 'XL Axiata', 'Telkomsel'];
    const tenOps = p.op === 'SEMUA' ? ops3 : [p.op];
    const tenRows = []; tenOps.forEach((o) => { tenRows.push({ __sep: o }); const all = []; names.forEach((nm) => { const d = OP.TEN.map((tn) => sum(ten.filter((x) => x.tsh === nm && x.operator === o && x.tenor === tn && inT(x)), (x) => x.qty)); all.push(d); const q = sum(d, (v) => v);
      tenRows.push([nm, ...d.map((v) => (q ? OP.num(v) + ' (' + OP.pct(v / q, 0) + ')' : '0')), { t: OP.num(q), bold: true }]); });
      if (!SC) { const d = OP.TEN.map((_, j) => sum(all, (a) => a[j])); const q = sum(d, (v) => v); const r = ['Total', ...d.map((v) => (q ? OP.num(v) + ' (' + OP.pct(v / q, 0) + ')' : '0')), OP.num(q)]; r.__tot = 1; tenRows.push(r); } });
    const ph = Math.max(595, 120 + (names.length + 3) * 22 + 60 + tenRows.length * 15 + 60);
    header('Provider x TSH', ph);
    secTitle(M, 72, 'Penjualan per provider per TSH vs target', 'threshold 80% | hijau = Ach MTD & Est >= threshold, kuning = Est lolos tapi Ach belum | butuh/hari = (threshold x target - MTD) / sisa hari ' + (OP.focus('Indosat', info) ? 'fokus provider | est provider di jendela fokus = laju MTD s/d akhir fokus' : 'bulan'));
    const pcols = [{ h: 'TSH', w: 70, align: 'left' }]; ops3.forEach((o) => { const ab = o === 'XL Axiata' ? 'XL' : o === 'Indosat' ? 'Isat' : 'Tsel'; [['Target', 54], ['MTD', 54], ['Ach', 38], ['Est', 38], ['Butuh/hr', 54]].forEach(([h, w]) => pcols.push({ h: ab + ' ' + h, w })); });
    pcols[0].w += CW - sum(pcols, (c) => c.w);
    const pcell = (x, o) => { const thr = OP.thr[o]; if (!x) return ['-', '-', '-', '-', '-']; x = OP.fx(x, o, info); const nt = x.target ? (thr * x.target - x.mtd) / Math.max(1, (OP.focus(x.operator, info) || { left: info.days_left }).left) : null;
      return [OP.rp(x.target), OP.rp(x.mtd), { t: OP.pct(x.ach), c: x.ach >= thr ? PC.ok : PC.bad }, { t: OP.pct(x.est_pct), c: pcc(OP.passCls(x, thr)), bold: true }, nt == null ? '-' : nt <= 0 ? { t: 'lolos', c: PC.ok } : { t: OP.rp(nt), c: x.avg7 >= nt ? PC.ok : PC.bad }]; };
    const prs = names.map((nm) => [nm, ...ops3.flatMap((o) => pcell(tsh.find((x) => x.tsh === nm && x.operator === o), o))]);
    if (!SC) { const r = ['Total', ...ops3.flatMap((o) => pcell(kpi.find((x) => x.territory === p.terr && x.operator === o), o))]; r.__tot = 1; prs.push(r); }
    const yp = table(M, 80, pcols, prs, { rh: 22, size: 7.6, hsize: 6.8 });
    secTitle(M, yp + 30, 'Kontribusi tenor paket per TSH (unit / qty)', 'paket 1-24 bulan | angka = unit (porsi dari total unit TSH tsb)');
    const tcols = [{ h: 'TSH', w: 120, align: 'left' }, ...OP.TEN.map((x) => ({ h: x, w: 110 })), { h: 'Total unit', w: 80 }]; tcols[0].w += CW - sum(tcols, (c) => c.w);
    table(M, yp + 38, tcols, tenRows, { rh: 15, hh: 17, size: 7.6 });

    /* ---- 4. Per Channel ---- */
    header('Per Channel');
    const ch = chan.filter((x) => x.territory === (SC ? 'TSH:' + SC : p.terr) && x.operator === p.op && (x.target > 0 || x.mtd !== 0)).sort((a, b) => b.mtd - a.mtd);
    secTitle(M, 72, 'Pencapaian per channel', SC ? 'channel di area TSH ' + SC : 'Erafone = Erafone Multibrand + Megastore + Erafone & More');
    const ccols = [{ h: 'Channel', w: 90, align: 'left' }, { h: 'Store aktif', w: 56 }, { h: 'Target', w: 70 }, { h: 'MTD', w: 70 }, { h: '% Ach', w: 50 }, { h: 'Estimasi', w: 70 }, { h: '% Est', w: 50 }, { h: 'Butuh/hari', w: 66 }, { h: 'WoW', w: 50 }, { h: 'MoM', w: 50 }, { h: 'AR', w: 50 }, { h: 'Unit', w: 50 }];
    ccols[0].w += CW - sum(ccols, (c) => c.w);
    table(M, 80, ccols, ch.map((r) => [r.channel, r.active + '/' + r.stores, r.target ? OP.rp(r.target) : 'tanpa target', OP.rp(r.mtd), OP.pct(r.ach), OP.rp(r.est), { t: OP.pct(r.est_pct), c: stc(r.est_pct), bold: true }, need(r.need_daily), { t: OP.sp(r.wow), c: sgc(r.wow) }, { t: OP.sp(r.mom), c: sgc(r.mom) }, OP.pct(r.ar), OP.num(r.qty)]), { rh: 26, size: 8.6 });

    /* ---- 5. Per Store ---- */
    const groups = []; (SC ? [SC] : rs.map((r) => r.tsh)).forEach((nm) => { const g = stores.filter((s) => s.tsh === nm).sort((a, b) => (b.est_pct ?? -1) - (a.est_pct ?? -1)); if (g.length) { groups.push({ __sep: 'TSH ' + nm + '  (' + g.length + ' store)' }); g.forEach((s) => groups.push(s)); } });
    const srh = 12, sh = Math.max(595, 120 + groups.length * srh + 40);
    header('Per Store', sh);
    secTitle(M, 72, 'Pencapaian per store', 'dikelompokkan per TSH, urut % estimasi | Tdk jual = hari tanpa jualan setelah jual terakhir s/d ' + dfmt(info.cutoff));
    const scol = [{ h: 'Store', w: 200, align: 'left' }, { h: 'Channel', w: 56, align: 'left' }, { h: 'Target', w: 60 }, { h: 'MTD', w: 60 }, { h: '% Ach', w: 42 }, { h: '% Est', w: 42 }, { h: 'Butuh/hari', w: 58 }, { h: 'WoW', w: 42 }, { h: 'MoM', w: 42 }, { h: 'AR', w: 40 }, { h: 'Unit', w: 36 }, { h: 'Tdk jual', w: 44 }];
    scol[0].w += CW - sum(scol, (c) => c.w);
    table(M, 80, scol, groups.map((s) => (s.__sep ? s : [s.store, s.channel, s.target ? OP.rp(s.target) : '-', OP.rp(s.mtd), OP.pct(s.ach), { t: OP.pct(s.est_pct), c: stc(s.est_pct), bold: true }, need(s.need_daily), { t: OP.sp(s.wow), c: sgc(s.wow) }, { t: OP.sp(s.mom), c: sgc(s.mom) }, OP.pct(s.ar), OP.num(s.qty),
      s.nosale_days ? { t: s.mtd > 0 ? s.nosale_days + ' hr' : 'belum', c: s.nosale_days >= 3 ? PC.bad : PC.warn } : '0'])), { rh: srh, hh: 16, size: 7, hsize: 6.8 });

    /* ---- 6. Produktivitas ERO ---- */
    const sf = OP.sfx(p.op), cut = Date.parse(info.cutoff);
    const eros = ero0.filter((e) => inT(e) && (!SC || e.tsh === SC)).map((e) => ({ ...e, rev: e['rev_' + sf], qty: e['qty_' + sf], days: e['days_' + sf], last: e['last_' + sf], ar: e['ar_' + sf], share: e['share_' + sf], inc: e['inc_' + sf] }));
    const sold = eros.filter((e) => e.qty > 0), idle7 = sold.filter((e) => e.last && (cut - Date.parse(e.last)) / 864e5 >= 7).length;
    const eg = []; (SC ? [SC] : rs.map((r) => r.tsh)).forEach((nm) => { const ss = [...new Set(eros.filter((e) => e.tsh === nm).map((e) => e.code))];
      ss.map((c) => ({ c, es: eros.filter((e) => e.code === c).sort((a, b) => (b.rev || 0) - (a.rev || 0)) })).sort((a, b) => sum(b.es, (e) => e.rev) - sum(a.es, (e) => e.rev)).forEach((g) => eg.push(g)); });
    const tot = sum(eg, (g) => g.es.length + 1); const L = [], R = []; let acc = 0; eg.forEach((g) => { (acc < tot / 2 ? L : R).push(g); acc += g.es.length + 1; });
    const erh = 10.6, rowsMax = Math.max(sum(L, (g) => g.es.length + 1), sum(R, (g) => g.es.length + 1));
    header('Produktivitas ERO', Math.max(595, 160 + rowsMax * erh + 40));
    secTitle(M, 72, 'Produktivitas & kontribusi ERO', 'ERO = Sales Name per store | AR = unit operator / unit HP & iPhone yang dijual ERO | Tdk jual = hari tanpa jualan setelah jual terakhir');
    const ek = [['ERO bertransaksi', OP.num(eros.length), PC.fg], ['Sudah jual operator', OP.num(sold.length), PC.ok], ['Belum jual operator', OP.num(eros.length - sold.length), PC.bad], ['Rata-rata unit / ERO', eros.length ? String(Math.round(sum(eros, (e) => e.qty) / eros.length * 10) / 10).replace('.', ',') : '-', PC.fg], ['AR% ERO', OP.pct(sum(eros, (e) => e.dev) ? sum(eros, (e) => e.qty) / sum(eros, (e) => e.dev) : null), PC.fg], ['Tdk jual >= 7 hari', OP.num(idle7), PC.warn], ['Total insentif ERO', OP.rp(sum(eros, (e) => e.inc)), PC.navy]];
    const ekw = (CW - 6 * 10) / 7; ek.forEach((q, j) => { const x = M + j * (ekw + 10); P.rect(x, 82, ekw, 44, '#ffffff', PC.line, 0.6); P.text(x + 10, 96, q[0], { size: 7, bold: true, color: PC.mute }); P.text(x + 10, 118, q[1], { size: 15, bold: true, color: q[2] }); });
    const ecw = (CW - 14) / 2; const ecol = [{ h: 'ERO', w: 120, align: 'left' }, { h: 'HP', w: 28 }, { h: 'Unit', w: 30 }, { h: 'AR', w: 36 }, { h: 'Revenue', w: 52 }, { h: '% store', w: 32 }, { h: 'Hari', w: 24 }, { h: 'Terakhir', w: 44 }, { h: 'Insentif', w: 52 }]; ecol[0].w += ecw - sum(ecol, (c) => c.w);
    const erows = (gs) => { const out = []; gs.forEach((g) => { const e0 = g.es[0]; const gi = g.es.filter((e) => !e.last || e.qty <= 0 || Math.round((cut - Date.parse(e.last)) / 864e5) >= 3).length; out.push({ __sep: e0.store + '  |  ' + e0.tsh + '  |  ' + g.es.filter((e) => e.qty > 0).length + '/' + g.es.length + ' ERO jual  |  ' + OP.num(sum(g.es, (e) => e.qty)) + ' unit  |  ' + OP.rp(sum(g.es, (e) => e.rev)) + (gi ? '  |  ' + gi + ' ERO idle >=3 hr' : '') }); g.es.forEach((e) => { const ago = e.last ? Math.round((cut - Date.parse(e.last)) / 864e5) : null;
      out.push([e.ero, OP.num(e.dev), e.qty > 0 ? { t: OP.num(e.qty), bold: true } : { t: '0', c: PC.bad, bold: true }, OP.pct(e.ar), OP.rp(e.rev), OP.pct(e.share, 0), OP.num(e.days), e.last ? { t: ago ? ago + ' hr' : 'hari ini', c: ago >= 7 ? PC.bad : ago >= 3 ? PC.warn : PC.fg } : { t: 'belum jual', c: PC.bad }, e.inc ? { t: OP.rp(e.inc), bold: true } : { t: '0', c: PC.mute }]); }); }); return out; };
    if (eros.length) { table(M, 136, ecol, erows(L), { rh: erh, hh: 15, size: 6.7, hsize: 6.5 }); if (R.length) table(M + ecw + 14, 136, ecol, erows(R), { rh: erh, hh: 15, size: 6.7, hsize: 6.5 }); }
    else P.text(M, 150, 'Data ERO belum tersedia.', { size: 9, color: PC.mute });

    /* ---- 6b. ERO belum jualan >= 3 hari ---- */
    const idl = OP.eroIdleList(ero0, { ...p, tsh: SC || '' }, info);
    const two = idl.length > 38, per = two ? Math.ceil(idl.length / 2) : idl.length, irh = 12.4;
    header('ERO belum jualan', Math.max(595, 112 + Math.max(per, 1) * irh + 50));
    secTitle(M, 72, 'ERO belum jualan >= 3 hari', idl.length + ' ERO | urut dari yang terlama | 1-2 hari tidak dihitung (wajar: 1 hari off) | data s/d ' + dfmt(info.cutoff) + (p.op === 'SEMUA' ? '' : ' | ' + p.op));
    const idw = two ? (CW - 14) / 2 : CW;
    const icol = [{ h: '#', w: 20 }, { h: 'ERO', w: two ? 100 : 150, align: 'left' }, { h: 'Store', w: 120, align: 'left' }, { h: 'TSH', w: two ? 44 : 80, align: 'left' }, { h: 'Terakhir', w: 42 }, { h: 'Tdk jual', w: 44 }, { h: 'Unit', w: 26 }];
    icol[2].w += idw - sum(icol, (c) => c.w);
    const irow = (x, k) => [String(k + 1), { t: x.ero, bold: true }, x.store, x.tsh, x.last ? dfmt(x.last) : '-', x.never ? { t: 'belum jual', c: PC.bad, bold: true } : { t: x.ago + ' hari', c: x.ago >= 7 ? PC.bad : PC.warn, bold: true }, OP.num(x.qty)];
    if (!idl.length) P.text(M, 100, 'Semua ERO jualan dalam 2 hari terakhir - bagus!', { size: 10, color: PC.ok, bold: true });
    else { table(M, 90, icol, idl.slice(0, per).map((x, k) => irow(x, k)), { rh: irh, hh: 15, size: 7, hsize: 6.8 });
      if (two) table(M + idw + 14, 90, icol, idl.slice(per).map((x, k) => irow(x, k + per)), { rh: irh, hh: 15, size: 7, hsize: 6.8 }); }

    /* ---- 7. Sorotan ---- */
    const ns = stores.filter((s) => s.nosale_days >= 1).sort((a, b) => b.nosale_days - a.nosale_days || a.mtd - b.mtd);
    header('Sorotan', Math.max(595, 62 + 34 + 13 * ns.length + 60));
    const tEro = (prm || []).filter((x) => x.territory === (SC ? 'TSH:' + SC : p.terr) && x.operator === p.op).sort((a, b) => a.rank - b.rank);
    const lists = [
      { t: 'Top 10 estimasi', rows: stores.filter((s) => s.target > 0 && s.est_pct != null).sort((a, b) => b.est_pct - a.est_pct).slice(0, 10).map((s) => [s.store, OP.pct(s.est_pct), stc(s.est_pct)]) },
      { t: 'Perlu perhatian (estimasi terendah)', rows: stores.filter((s) => s.target > 0 && s.est_pct != null).sort((a, b) => a.est_pct - b.est_pct).slice(0, 10).map((s) => [s.store, OP.pct(s.est_pct), stc(s.est_pct)]) },
      { t: 'Tidak jual operator (hari)', rows: ns.map((s) => [s.store, s.mtd > 0 ? s.nosale_days + ' hari' : 'belum jual', s.nosale_days >= 3 ? PC.bad : PC.warn]) },
      { t: 'Top 10 ERO (revenue)', rows: tEro.map((x) => [x.promotor + ' - ' + x.store, OP.rp(x.rev), PC.fg]) }];
    const lw = (CW - 3 * 14) / 4; lists.forEach((Lst, ix) => { const x = M + ix * (lw + 14), y = 62, h = P.H - 62 - 34; P.rect(x, y, lw, h, '#ffffff', PC.line, 0.6); P.text(x + 10, y + 17, Lst.t, { size: 9, bold: true, color: PC.navy, max: lw - 20 });
      if (!Lst.rows.length) { P.text(x + 10, y + 36, 'Tidak ada - bagus!', { size: 8, color: PC.mute }); return; }
      Lst.rows.forEach((r, k) => { const yy = y + 34 + k * 13; P.text(x + 10, yy, String(k + 1), { size: 7, color: PC.mute }); P.text(x + 24, yy, r[0], { size: 6.9, max: lw - 24 - 58 }); P.text(x + lw - 10, yy, r[1], { size: 7.3, bold: true, color: r[2], align: 'right' }); }); });
    return P.bytes();
  }

  OP.buildReport = buildReport;
  dash.draw('pdfmenu', (el) => {
    const p = OP.p(), r = OP.rows('tsh'); el.replaceChildren();
    const lab = tl(p.region);
    const all = OP.el('button', 'op-pdfopt main', 'Semua TSH · ' + lab); all.type = 'button'; all.setAttribute('data-scope', ''); el.append(all);
    (r || []).filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && x.operator === p.op).sort((a, b) => b.mtd - a.mtd).forEach((x) => { const b = OP.el('button', 'op-pdfopt', 'TSH ' + x.tsh); b.type = 'button'; b.setAttribute('data-scope', x.tsh); el.append(b); });
  });

  (function () {
    const b = document.getElementById('op-pdf'), menu = document.getElementById('op-pdfmenu'); if (!b || !menu) return;
    const msg = (k) => menu.querySelectorAll('[data-msg]').forEach((m) => { m.hidden = m.getAttribute('data-msg') !== k; });
    let dl = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then((x) => { dl = x; }).catch(() => {}); } catch (e) {}
    let pick = 'SEMUA'; const ops = menu.querySelectorAll('[data-pdfop]');
    const mark = () => ops.forEach((x) => { const on = x.getAttribute('data-pdfop') === pick; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    ops.forEach((x) => x.addEventListener('click', (ev) => { ev.stopPropagation(); pick = x.getAttribute('data-pdfop'); mark(); msg(''); }));
    const show = (on) => { menu.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) { msg(''); pick = OP.p().op; mark(); } };
    b.addEventListener('click', (ev) => { ev.stopPropagation(); if (b.classList.contains('busy')) return; show(menu.hidden); });
    menu.addEventListener('click', async (ev) => { const opt = ev.target.closest && ev.target.closest('[data-scope]'); if (!opt || b.classList.contains('busy')) return; ev.stopPropagation();
      const scope = opt.getAttribute('data-scope') || ''; let bytes = null;
      try { bytes = buildReport(scope, pick); } catch (e) { console.error(e); msg('err'); return; }
      if (!bytes) { msg('wait'); return; }
      const p = OP.p(), i = (OP.rows('info') || [])[0];
      const fname = 'Operator_' + (scope ? 'TSH_' + scope : p.region) .replace(/\s+/g, '_') + '_' + (pick === 'SEMUA' ? 'SemuaOperator' : pick.replace(/\s+/g, '')) + '_' + (i ? i.cutoff : 'report') + '.pdf';
      if (!dl) { let opened = null; try { const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); opened = window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000); } catch (e) {}
        if (!opened) msg('fb'); else show(false); return; }
      b.classList.add('busy'); show(false);
      try { await dl.save({ filename: fname, data: bytes }); }
      catch (e) { const c = e && e.code; if (c !== 'declined' && c !== 'rate_limited') { show(true); msg(c === 'unavailable' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed' ? 'fb' : 'err'); } }
      finally { b.classList.remove('busy'); } });
    document.addEventListener('click', (ev) => { if (!menu.hidden && !menu.contains(ev.target)) show(false); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') show(false); });
  })();
})();
