(function () {
  /* Save as PDF: laporan dibuat langsung di browser dari data yang sedang tampil (ikut filter). */
  const X = window.FX, F = window.FF;
  const WR = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  function Doc() {
    const W = 842; let H = 595; const pages = []; let cur = null;
    const clean = (s) => String(s == null ? '' : s).replace(/▲/g, '+').replace(/▼/g, '-').replace(/[—–−]/g, '-').replace(/·/g, '|').replace(/≥/g, '>=').replace(/÷/g, '/').replace(/×/g, 'x').replace(/…/g, '...').replace(/Δ/g, 'd').replace(/²/g, '2').replace(/[  ]/g, ' ').replace(/[^\x20-\x7e]/g, '');
    const n = (v) => (Math.round(v * 100) / 100).toString();
    const col = (hex) => { const h = String(hex || '#000').replace('#', ''); return [0, 2, 4].map((i) => n(parseInt(h.substr(i, 2), 16) / 255)).join(' '); };
    const tw = (s, size, bold) => { s = clean(s); const t = bold ? WB : WR; let w = 0; for (let i = 0; i < s.length; i++) w += t[s.charCodeAt(i) - 32] || 556; return w * size / 1000; };
    const api = {
      W, H: 595, width: tw,
      page(h, key) { H = h || 595; api.H = H; cur = { h: H, c: [], key: key || '' }; pages.push(cur); },
      reorder(keys) { const ix = (p) => { const i = keys.indexOf(p.key); return i < 0 ? 999 : i; }; const s = pages.map((p, i) => [p, i]).sort((a, b) => ix(a[0]) - ix(b[0]) || a[1] - b[1]).map((x) => x[0]); pages.length = 0; s.forEach((p) => pages.push(p)); },
      rect(x, y, w, h, fill, stroke, lw) { let c = ''; if (fill) c += col(fill) + ' rg '; if (stroke) c += col(stroke) + ' RG ' + n(lw || 0.6) + ' w '; c += n(x) + ' ' + n(H - y - h) + ' ' + n(w) + ' ' + n(h) + ' re ' + (fill && stroke ? 'B' : fill ? 'f' : 'S'); cur.c.push(c); },
      line(x1, y1, x2, y2, color, lw, dash) { cur.c.push((dash ? '[' + dash + '] 0 d ' : '') + col(color) + ' RG ' + n(lw || 0.6) + ' w ' + n(x1) + ' ' + n(H - y1) + ' m ' + n(x2) + ' ' + n(H - y2) + ' l S' + (dash ? ' [] 0 d' : '')); },
      path(pts, color, lw) { if (pts.length < 2) return; cur.c.push('1 j ' + col(color) + ' RG ' + n(lw || 1) + ' w ' + pts.map((p, i) => n(p[0]) + ' ' + n(H - p[1]) + (i ? ' l' : ' m')).join(' ') + ' S'); },
      text(x, y, s, o) {
        o = o || {}; const size = o.size || 9, b = !!o.bold; s = clean(s);
        if (o.max) { while (s.length > 1 && tw(s, size, b) > o.max) s = s.slice(0, -2) + '.'; }
        const w = tw(s, size, b); if (o.align === 'right') x -= w; else if (o.align === 'center') x -= w / 2;
        cur.c.push('BT /' + (b ? 'F2' : 'F1') + ' ' + n(size) + ' Tf ' + col(o.color || '#1b2333') + ' rg ' + n(x) + ' ' + n(H - y) + ' Td (' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ') Tj ET'); return w;
      },
      wrap(s, maxw, size, bold) { const words = clean(s).split(' '), lines = []; let l = ''; words.forEach((wd) => { const t = l ? l + ' ' + wd : wd; if (tw(t, size, bold) > maxw && l) { lines.push(l); l = wd; } else l = t; }); if (l) lines.push(l); return lines; },
      bytes() {
        const objs = []; objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'; objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        const kids = [];
        pages.forEach((p, i) => { const po = 5 + i * 2, co = po + 1, body = p.c.join('\n').split('##').join(String(i + 1)); kids.push(po + ' 0 R');
          objs[po] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + n(p.h) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + co + ' 0 R >>';
          objs[co] = '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream'; });
        objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
        let out = '%PDF-1.4\n'; const offs = [];
        for (let k = 1; k < objs.length; k++) { offs[k] = out.length; out += k + ' 0 obj\n' + objs[k] + '\nendobj\n'; }
        const xr = out.length; out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
        for (let k = 1; k < objs.length; k++) out += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
        out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
        const u = new Uint8Array(out.length); for (let k = 0; k < out.length; k++) u[k] = out.charCodeAt(k) & 255; return u;
      }
    };
    return api;
  }

  const C = { navy: '#14234b', fg: '#1b2333', mute: '#6b7385', line: '#d9deea', ok: '#1f9d6b', bad: '#c0392b', grid: '#e8ecf5', or: '#f08c2e' };
  const FC = { hci: '#d7263d', ind: '#1f9d6b', kdv: '#3b6fe0', akl: '#8b1a2b', spl: '#f08c2e', fo: '#8a94a6' };
  C.cnp = '#0ea5e9';
  const sg = (v) => (v == null || !isFinite(v) ? C.mute : v > 0.00005 ? C.ok : v < -0.00005 ? C.bad : C.mute);
  const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const rows = (id) => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };

  const ok = (v) => v != null && isFinite(v);
  const byDesc = (a, f) => a.slice().sort((x, y) => (ok(f(y)) ? f(y) : -Infinity) - (ok(f(x)) ? f(x) : -Infinity));

  function build() {
    const P0 = rows('period'), K0 = rows('kpi'), fin = rows('byfin'), pm = rows('bypm'), day = rows('byday'), wk = rows('byweek'), site = rows('bysite'), tsh = rows('bytsh'), bu = rows('bybu');
    if (!P0 || !P0[0] || !K0 || !K0[0] || !fin || !pm || !day || !wk || !site || !tsh || !bu) return null;
    const P = P0[0], K = K0[0], p = X.P(), T = X.CNPT;
    const scope = [p.terr, p.lob && 'LOB ' + p.lob, p.tsh && 'TSH ' + p.tsh, p.bu].filter(Boolean).join(' | ') || 'Semua territory';
    const D = Doc(), W = D.W, M = 28, CW = W - 2 * M; let pg = 0;
    function header(title, h) {
      D.page(h, title); pg++; const H = D.H; D.rect(0, 0, W, 50, C.navy);
      D.text(M, 24, 'Sales & Financing Daily Review', { size: 16, bold: true, color: '#ffffff' });
      D.text(M, 40, scope + ' | Review ' + P.cut_label + ' | MTD ' + P.month_label + ' | Data s/d ' + X.dlabel(P.max), { size: 8.5, color: '#cfd6e8' });
      D.text(W - M, 30, '##. ' + title, { size: 13, bold: true, color: '#ffffff', align: 'right' });
      D.line(M, H - 23, W - M, H - 23, C.line, 0.5);
      D.text(M, H - 11, 'Angka tabel dalam juta rupiah. Sales tanpa return/replacement. FIN% = financing / sales. MoM = MTD vs tanggal yang sama bulan lalu. ' + P.w1_lab + ' = estimasi 7 hari dari run-rate minggu berjalan.', { size: 6.8, color: C.mute, max: CW - 60 });
      D.text(W - M, H - 11, 'Halaman ##', { size: 7, color: C.mute, align: 'right' });
    }
    const sec = (x, y, s, sub) => { D.text(x, y, s, { size: 10.5, bold: true, color: C.navy }); if (sub) D.text(x + D.width(s, 10.5, true) + 8, y, sub, { size: 7.3, color: C.mute, max: CW - D.width(s, 10.5, true) - 10 }); };
    function table(x, y, cols, rs, o) {
      o = o || {}; const rh = o.rh || 16, hh = o.hh || 19, ws = sum(cols, (c) => c.w), fs = o.size || 7.8;
      D.rect(x, y, ws, hh, '#e8ecf5'); let cx = x;
      cols.forEach((c) => { D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, y + hh / 2 + 3, c.h, { size: o.hsize || 7.2, bold: true, color: c.hc || C.mute, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
      let yy = y + hh;
      rs.forEach((r, ri) => {
        if (r.__sep) { D.rect(x, yy, ws, rh, '#dfe5f2'); D.text(x + 5, yy + rh / 2 + 3, r.__sep, { size: fs, bold: true, color: C.navy, max: ws - 10 }); yy += rh; return; }
        const tot = r.__tot; if (tot) D.rect(x, yy, ws, rh, '#eef1f7'); else if (ri % 2) D.rect(x, yy, ws, rh, '#fafbfd');
        cx = x; cols.forEach((c, ci) => { let v = r[ci]; if (v == null) v = '-'; const cell = typeof v === 'object' ? v : { t: v };
          D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, yy + rh / 2 + 3, cell.t, { size: fs, bold: tot || cell.bold, color: cell.c || C.fg, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
        D.line(x, yy + rh, x + ws, yy + rh, C.line, 0.4); yy += rh;
      });
      return yy;
    }
    const fit = (cols, width) => { cols[0].w += (width || CW) - sum(cols, (c) => c.w); return cols; };
    const fcol = (k, h, w) => ({ h, w: w || 46, hc: FC[k] });
    function concl(y, items, title) {
      const lines = items.map(([t, c]) => [D.wrap(t, CW - 40, 8.4), c]);
      const h = 26 + sum(lines, (l) => l[0].length * 11 + 4) + 4;
      D.rect(M, y, CW, h, '#f6f8fc', C.line, 0.6); D.rect(M, y, 4, h, C.or);
      D.text(M + 14, y + 16, title || 'Kesimpulan', { size: 9.5, bold: true, color: C.navy });
      let yy = y + 31;
      lines.forEach(([ls, c]) => { D.rect(M + 14, yy - 6, 5, 5, c || C.navy); ls.forEach((ln, i) => D.text(M + 26, yy + i * 11, ln, { size: 8.4 })); yy += ls.length * 11 + 4; });
      return y + h;
    }
    const estH = (items, extra) => 30 + sum(items, ([t]) => D.wrap(t, CW - 40, 8.4).length * 11 + 4) + (extra || 0);
    const fins = fin.filter((r) => r.key !== 'total');
    const finTot = fin.find((r) => r.key === 'total') || {};
    const nm = (s) => s.name + ' (' + s.tsh + ')';

    /* 1. Ringkasan */
    header('Ringkasan');
    const kp = [
      ['SALES MTD', F.rp(K.sales), 'vs bln lalu ' + F.spct(K.mom_sales), sg(K.mom_sales), '#3b6fe0'],
      ['FINANCING MTD', F.rp(K.fin), 'vs bln lalu ' + F.spct(K.mom_fin) + ' | ' + F.int(K.fin_trx) + ' trx', sg(K.mom_fin), C.or],
      ['FIN% MTD', F.pct(K.fin_pct), 'bln lalu ' + F.pct(K.fin_pct_lm) + ' (' + F.pp(K.fin_pct_chg) + ')', sg(K.fin_pct_chg), '#7c4ddb'],
      ['SOB% CNP MTD', F.pct(K.sob), 'target 3% | ' + F.int(K.sob_stores_ok) + '/' + F.int(K.sob_stores) + ' store capai', K.sob >= T ? C.ok : C.bad, C.cnp],
      ['SALES ' + P.cut_label.toUpperCase(), F.rp(K.day_sales), 'vs ' + P.lw_label + ' ' + F.spct(K.day_vs_lw), sg(K.day_vs_lw), C.navy],
      ['FINANCING ' + P.cut_label.toUpperCase(), F.rp(K.day_fin), 'FIN% ' + F.pct(K.day_pct) + ' | vs mgg lalu ' + F.spct(K.day_fin_vs_lw), sg(K.day_fin_vs_lw), '#d7263d'],
      ['SALES ' + P.wk + ' (WTD)', F.rp(K.sales_wtd), 'vs ' + P.pwk + ' hari sama ' + F.spct(K.wow_sales), sg(K.wow_sales), C.ok],
      ['STORE AKTIF', F.int(K.stores_active) + ' / ' + F.int(K.stores), F.int(K.stores_nofin) + ' store belum ada financing', C.bad, '#e0457b']];
    const kw = (CW - 3 * 10) / 4;
    kp.forEach((k, i) => { const x = M + (i % 4) * (kw + 10), y = 62 + Math.floor(i / 4) * 62; D.rect(x, y, kw, 54, '#ffffff', C.line, 0.6); D.rect(x, y, kw, 4, k[4]);
      D.text(x + 10, y + 18, k[0], { size: 6.8, bold: true, color: C.mute, max: kw - 20 }); D.text(x + 10, y + 36, k[1], { size: 15, bold: true, max: kw - 20 }); D.text(x + 10, y + 48, k[2], { size: 7, color: k[3], max: kw - 20 }); });
    const big = byDesc(fins.filter((r) => r.mtd > 0), (r) => r.mtd)[0], gr = byDesc(fins.filter((r) => ok(r.mom) && r.lm > 0), (r) => r.mom);
    const ins = [];
    ins.push(['Sales MTD ' + F.rp(K.sales) + ' (' + F.spct(K.mom_sales) + ' vs ' + P.pm_label + ' periode sama); proyeksi akhir bulan ' + F.rp(K.proj_sales) + ' (' + F.spct(K.proj_vs_lm) + ' vs ' + P.pm_label + ' penuh).', '#3b6fe0']);
    ins.push(['Financing MTD ' + F.rp(K.fin) + ' dari ' + F.int(K.fin_trx) + ' transaksi, FIN% ' + F.pct(K.fin_pct) + ' (' + F.pp(K.fin_pct_chg) + ' vs bulan lalu). Proyeksi financing akhir bulan ' + F.rp(K.proj_fin) + '.', C.or]);
    if (big) ins.push([big.label + ' penyumbang financing terbesar: ' + F.rp(big.mtd) + ' (' + F.pct0(big.share) + ' dari total financing).', FC[big.key]]);
    if (gr.length > 1) ins.push(['Pertumbuhan financier terbaik ' + gr[0].label + ' ' + F.spct(gr[0].mom) + '; terlemah ' + gr[gr.length - 1].label + ' ' + F.spct(gr[gr.length - 1].mom) + '.', C.ok]);
    ins.push(['CNP (click & pickup) SOB% ' + F.pct(K.sob) + (K.sob >= T ? ' sudah di atas target 3%.' : ' masih di bawah target 3% (kurang ' + F.rp(K.cnp_gap) + ').') + ' ' + F.int(K.sob_stores_ok) + ' dari ' + F.int(K.sob_stores) + ' store sudah capai.', C.cnp]);
    ins.push(['Tanggal review ' + P.cut_label + ': sales ' + F.rp(K.day_sales) + ' (' + F.spct(K.day_vs_lw) + ' vs ' + P.lw_label + '), financing ' + F.rp(K.day_fin) + ' (FIN% ' + F.pct(K.day_pct) + ').', C.navy]);
    if (K.stores_nofin) ins.push([K.stores_nofin + ' dari ' + K.stores_active + ' store aktif belum ada transaksi financing bulan ini.', C.bad]);
    let yy = concl(200, ins, 'Kesimpulan ringkasan');
    const chartDaily = (x0, y0, w0, h0, title) => {
      D.rect(x0, y0, w0, h0, '#ffffff', C.line, 0.6); D.text(x0 + 10, y0 + 16, title, { size: 9, bold: true, color: C.navy }); D.text(x0 + 10, y0 + 27, 'abu = sales tanggal sama bulan lalu | biru = sales bulan ini | oranye = tanggal review (juta)', { size: 6.8, color: C.mute });
      const bx = x0 + 14, by = y0 + 36, bw = w0 - 28, bh = h0 - 56, mx = Math.max(1, ...day.map((d) => Math.max(d.sales, d.sales_lm || 0))) * 1.1, sw = bw / day.length, hasLm = day.length && day[0].sales_lm != null, bwid = sw * (hasLm ? 0.4 : 0.7);
      D.line(bx, by + bh, bx + bw, by + bh, C.line, 0.5);
      day.forEach((d, i) => { const x = bx + i * sw + sw * 0.1;
        if (hasLm) { const hl = (d.sales_lm || 0) / mx * bh; D.rect(x, by + bh - hl, bwid, hl, '#d5dbe8'); }
        const h1 = d.sales / mx * bh, xc = hasLm ? x + bwid + sw * 0.02 : x; D.rect(xc, by + bh - h1, bwid, h1, d.is_cut ? '#f08c2e' : '#3b6fe0');
        if (i % 2 === 0 || day.length < 16) D.text(bx + i * sw + sw / 2, by + bh + 9, String(+d.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
      const arL = (d) => (hasLm && d.sales_lm ? (d.fin_lm || 0) / d.sales_lm : null);
      const pmx = Math.max(0.05, ...day.map((d) => Math.max(d.fin_pct || 0, arL(d) || 0))) * 1.2;
      if (hasLm) D.path(day.filter((d) => arL(d) != null).map((d) => [bx + day.indexOf(d) * sw + sw / 2, by + bh - arL(d) / pmx * bh]), '#8a94a6', 0.9);
      D.path(day.filter((d) => d.fin_pct != null).map((d) => [bx + day.indexOf(d) * sw + sw / 2, by + bh - d.fin_pct / pmx * bh]), C.navy, 1.4);
      D.text(x0 + w0 - 10, y0 + 16, 'garis hitam = FIN% bulan ini | garis abu = FIN% bulan lalu (skala ' + Math.round(pmx * 100) + '% di atas)', { size: 6.8, color: C.mute, align: 'right' });
    };
    if (yy + 200 < D.H - 30) chartDaily(M, yy + 12, CW, Math.min(230, D.H - 40 - yy - 12), 'Sales per hari vs tanggal yang sama bulan lalu');

    /* 2. Review harian */
    const dActive = day.filter((d) => d.sales > 0);
    const hiD = byDesc(dActive, (d) => d.sales)[0], loD = byDesc(dActive, (d) => -d.sales)[0], hiP = byDesc(dActive, (d) => d.fin_pct)[0], loP = byDesc(dActive, (d) => -(d.fin_pct || 0))[0];
    const avgS = dActive.length ? sum(dActive, (d) => d.sales) / dActive.length : 0;
    const under = dActive.filter((d) => (d.fin_pct || 0) < K.fin_pct).length;
    const hItems = [];
    if (hiD) hItems.push(['Sales harian tertinggi ' + hiD.label + ' ' + F.rp(hiD.sales) + ', terendah ' + loD.label + ' ' + F.rp(loD.sales) + '. Rata-rata ' + F.rp(avgS) + ' per hari.', '#3b6fe0']);
    if (hiP) hItems.push(['FIN% harian tertinggi ' + hiP.label + ' (' + F.pct(hiP.fin_pct) + '), terendah ' + loP.label + ' (' + F.pct(loP.fin_pct) + '). ' + under + ' dari ' + dActive.length + ' hari di bawah FIN% MTD ' + F.pct(K.fin_pct) + '.', C.or]);
    hItems.push(['Tanggal review ' + P.cut_label + ': sales ' + F.spct(K.day_vs_lw) + ' vs ' + P.lw_label + ' dan ' + F.spct(K.day_vs_avg7) + ' vs rata-rata 7 hari; financing ' + F.spct(K.day_fin_vs_lw) + ' vs minggu lalu.', sg(K.day_vs_lw)]);
    const zeroFin = fins.filter((r) => r.mtd > 0 && !r.day); if (zeroFin.length) hItems.push(['Tidak ada transaksi di tanggal review untuk: ' + zeroFin.map((r) => r.label).join(', ') + ' - cek kelengkapan data / aktivitas financier.', C.bad]);
    const hH = Math.max(595, 70 + estH(hItems) + 210 + 30 + (day.length + 1) * 14 + 50);
    header('Review harian', hH);
    yy = concl(62, hItems);
    chartDaily(M, yy + 10, CW, 200, 'Sales per hari vs tanggal yang sama bulan lalu');
    yy += 222;
    sec(M, yy + 8, 'Tabel harian', 'juta rupiah');
    table(M, yy + 16, fit([{ h: 'Tanggal', w: 90, align: 'left' }, { h: 'Sales', w: 62 }, { h: 'Nota', w: 44 }, fcol('hci', 'HCI'), fcol('ind', 'IND'), fcol('kdv', 'KDV'), fcol('akl', 'AKL'), fcol('spl', 'SPL'), fcol('fo', 'Lain'), { h: 'Total fin', w: 56 }, { h: 'Qty fin', w: 46 }, { h: 'FIN%', w: 44 }, { h: 'vs bln lalu', w: 56 }]),
      day.slice().reverse().map((r) => [{ t: r.label, bold: r.is_cut }, F.jt(r.sales), F.int(r.nota), F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.int(r.fin_trx), F.pct(r.fin_pct), { t: F.spct(r.vs_lm), c: sg(r.vs_lm) }]), { rh: 14, size: 7.4 });

    /* 3. Financing */
    const wowR = byDesc(fins.filter((r) => ok(r.wow) && r.w2 > 0), (r) => r.wow);
    const fItems = [];
    fItems.push(['Total financing MTD ' + F.rp(finTot.mtd) + ' (' + F.spct(finTot.mom) + ' vs bulan lalu periode sama), rata-rata ' + F.rp(finTot.ticket) + ' per transaksi.', C.or]);
    const shares = byDesc(fins.filter((r) => r.mtd > 0), (r) => r.mtd).map((r) => r.label + ' ' + F.pct0(r.share));
    fItems.push(['Komposisi financing: ' + shares.join(', ') + '.', C.navy]);
    if (gr.length) fItems.push(['MoM: naik paling tinggi ' + gr[0].label + ' ' + F.spct(gr[0].mom) + '; ' + gr.filter((r) => r.mom < 0).map((r) => r.label + ' ' + F.spct(r.mom)).join(', ') + (gr.some((r) => r.mom < 0) ? ' masih turun.' : 'semua financier tumbuh.'), C.ok]);
    if (wowR.length) fItems.push([P.w1_lab + ' vs ' + P.w2 + ': total ' + F.spct(finTot.wow) + '; terbaik ' + wowR[0].label + ' ' + F.spct(wowR[0].wow) + ', terlemah ' + wowR[wowR.length - 1].label + ' ' + F.spct(wowR[wowR.length - 1].wow) + '.', sg(finTot.wow)]);
    if (zeroFin.length) fItems.push([zeroFin.map((r) => r.label).join(', ') + ' tidak ada transaksi di tanggal review.', C.bad]);
    header('Financing per financier');
    yy = concl(62, fItems);
    sec(M, yy + 22, 'Financing per financier', 'MTD, bulan lalu periode sama, ' + P.w2 + ' penuh vs ' + P.w1_lab);
    yy = table(M, yy + 30, fit([{ h: 'Financier', w: 110, align: 'left' }, { h: 'MTD', w: 60 }, { h: 'Qty', w: 44 }, { h: '% fin', w: 46 }, { h: '% sales', w: 46 }, { h: 'Rata2/trx', w: 52 }, { h: 'Bln lalu', w: 60 }, { h: 'MoM', w: 50 }, { h: P.w2, w: 56 }, { h: P.w1_lab, w: 60 }, { h: 'WoW', w: 50 }, { h: 'Hari review', w: 60 }, { h: 'Qty hari', w: 46 }]),
      fin.map((r) => { const a = [{ t: r.label, c: FC[r.key], bold: true }, F.jt(r.mtd), F.int(r.trx), F.pct(r.share), F.pct(r.pct_sales), F.jt1(r.ticket), F.jt(r.lm), { t: F.spct(r.mom), c: sg(r.mom) }, F.jt(r.w2), F.jt(r.w1), { t: F.spct(r.wow), c: sg(r.wow) }, F.jt(r.day), F.int(r.day_trx)]; if (r.key === 'total') a.__tot = 1; return a; }), { rh: 18 });
    let bx0 = M; const barY = yy + 24; D.text(M, barY - 6, 'Porsi financing MTD', { size: 8, bold: true, color: C.navy });
    fins.filter((r) => r.mtd > 0).forEach((r) => { const w = CW * (r.share || 0); D.rect(bx0, barY, w, 14, FC[r.key]); if (w > 50) D.text(bx0 + 4, barY + 10, r.label + ' ' + F.pct0(r.share), { size: 7, bold: true, color: '#ffffff', max: w - 6 }); bx0 += w; });

    /* 4. Mingguan */
    const mv = site.filter((s) => s.w1_fin || s.w2_fin).map((s) => Object.assign({}, s, { dlt: (s.w1_fin || 0) - (s.w2_fin || 0) }));
    const upS = byDesc(mv, (s) => s.dlt).slice(0, 8), dnS = byDesc(mv, (s) => -s.dlt).slice(0, 8);
    const full = wk.filter((r) => !r.partial), bestW = byDesc(full, (r) => r.fin)[0];
    const mItems = [];
    mItems.push(['Financing ' + P.w1_lab + ' ' + F.rp(finTot.w1) + ' vs ' + P.w2 + ' ' + F.rp(finTot.w2) + ' (' + F.spct(finTot.wow) + '). ' + P.w1_note + '.', sg(finTot.wow)]);
    if (bestW) mItems.push(['Minggu penuh dengan financing tertinggi: ' + bestW.week + ' ' + F.rp(bestW.fin) + ' (FIN% ' + F.pct(bestW.fin_pct) + ').', C.navy]);
    if (upS.length && upS[0].dlt > 0) mItems.push(['Store naik terbesar: ' + upS.slice(0, 3).filter((s) => s.dlt > 0).map((s) => s.name + ' +' + F.jt(s.dlt) + ' jt').join(', ') + '.', C.ok]);
    if (dnS.length && dnS[0].dlt < 0) mItems.push(['Store turun terbesar: ' + dnS.slice(0, 3).filter((s) => s.dlt < 0).map((s) => s.name + ' ' + F.jt(s.dlt) + ' jt').join(', ') + '.', C.bad]);
    const nDown = mv.filter((s) => s.dlt < 0).length; mItems.push([nDown + ' dari ' + mv.length + ' store financing-nya turun di ' + P.w1_lab + ' dibanding ' + P.w2 + '.', C.mute]);
    header('Tren mingguan', Math.max(595, 70 + estH(mItems) + 40 + (wk.length + 1) * 15 + 50 + 9 * 15 + 40));
    yy = concl(62, mItems);
    sec(M, yy + 22, 'Per minggu (Senin-Minggu)', '* = minggu belum penuh (nilai aktual, belum diestimasi)');
    yy = table(M, yy + 30, fit([{ h: 'Minggu', w: 50, align: 'left' }, { h: 'Periode', w: 120, align: 'left' }, { h: 'Hari', w: 32 }, { h: 'Sales', w: 60 }, fcol('hci', 'HCI'), fcol('ind', 'IND'), fcol('kdv', 'KDV'), fcol('akl', 'AKL'), fcol('spl', 'SPL'), fcol('fo', 'Lain'), { h: 'Total fin', w: 56 }, { h: 'FIN%', w: 44 }, { h: 'Fin/hari', w: 52 }]),
      wk.slice().reverse().map((r) => [r.week + (r.partial ? ' *' : ''), X.dlabel(r.start) + ' - ' + X.dlabel(r.end), F.int(r.days), F.jt(r.sales), F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt1(r.fin_day)]), { rh: 15 });
    const half = (CW - 16) / 2, mvCols = (w) => fit([{ h: 'Store', w: 150, align: 'left' }, { h: 'TSH', w: 80, align: 'left' }, { h: P.w2, w: 50 }, { h: P.w1_lab, w: 56 }, { h: 'Selisih', w: 50 }], w);
    sec(M, yy + 22, 'Store naik terbesar'); sec(M + half + 16, yy + 22, 'Store turun terbesar');
    const mvRow = (s) => [s.name, s.tsh, F.jt(s.w2_fin), F.jt(s.w1_fin), { t: (s.dlt > 0 ? '+' : '') + F.jt(s.dlt), c: sg(s.dlt), bold: true }];
    table(M, yy + 30, mvCols(half), upS.filter((s) => s.dlt > 0).map(mvRow), { rh: 15, size: 7.2 });
    table(M + half + 16, yy + 30, mvCols(half), dnS.filter((s) => s.dlt < 0).map(mvRow), { rh: 15, size: 7.2 });

    /* 4b. Komparasi financing per minggu */
    const wc = rows('wkcmp');
    if (wc && wc.length) {
      const wkOf = (dim) => [...new Map(wc.filter((r) => r.dim === dim).map((r) => [r.mon, r])).values()].sort((a, b) => (a.mon < b.mon ? -1 : 1));
      const cellOf = (dim, k, mon) => wc.find((r) => r.dim === dim && r.key === k && r.mon === mon);
      const wks = wkOf('fin'), curW = wks.find((w) => w.current), lastI = wks.length - 1;
      const series = (dim, k) => wks.map((w) => { const r = cellOf(dim, k, w.mon); return r ? r.est : 0; });
      const pc = (a, b) => (b ? a / b - 1 : null);
      const tot = series('fin', 'total');
      const wItems = [];
      wItems.push(['Total financing per minggu: ' + wks.map((w, i) => w.week + (w.current ? ' est.' : '') + ' ' + F.jt(tot[i]) + ' jt').join(', ') + '. ' + (lastI > 0 ? wks[lastI].week + (curW ? ' est.' : '') + ' vs ' + wks[lastI - 1].week + ': ' + F.spct(pc(tot[lastI], tot[lastI - 1])) + '.' : ''), sg(pc(tot[lastI], tot[lastI - 1]))]);
      const perF = X.FIN.filter(([k]) => series('fin', k).some((v) => v)).map(([k, l]) => { const s = series('fin', k); return [l, pc(s[lastI], s[lastI - 1]), s]; });
      if (lastI > 0) wItems.push(['Per financier ' + wks[lastI].week + (curW ? ' est.' : '') + ' vs ' + wks[lastI - 1].week + ': ' + perF.map(([l, c]) => l + ' ' + F.spct(c)).join(', ') + '.', C.navy]);
      const down3 = perF.filter(([, , s]) => s.length >= 3 && s[lastI] < s[lastI - 1] && s[lastI - 1] < s[lastI - 2]).map(([l]) => l);
      if (down3.length) wItems.push(['Turun 2 minggu berturut-turut: ' + down3.join(', ') + ' - perlu perhatian.', C.bad]);
      const up3 = perF.filter(([, , s]) => s.length >= 3 && s[lastI] > s[lastI - 1] && s[lastI - 1] > s[lastI - 2]).map(([l]) => l);
      if (up3.length) wItems.push(['Naik 2 minggu berturut-turut: ' + up3.join(', ') + '.', C.ok]);
      if (curW) { const z = X.FIN.filter(([k]) => { const s = series('fin', k); return s[lastI - 1] > 0 && !s[lastI]; }).map(([, l]) => l); if (z.length) wItems.push(['Belum ada transaksi di ' + curW.week + ' berjalan: ' + z.join(', ') + ' - cek kelengkapan data.', C.bad]); }
      const tk = [...new Set(wc.filter((r) => r.dim === 'tsh').map((r) => r.key))];
      if (tk.length > 1 && lastI > 0) { const tch = byDesc(tk.map((k) => { const a = cellOf('tsh', k, wks[lastI].mon), b = cellOf('tsh', k, wks[lastI - 1].mon); return { k, c: pc(a ? a.est : 0, b ? b.fin : 0) }; }).filter((o) => ok(o.c)), (o) => o.c); if (tch.length > 1) wItems.push(['TSH naik terbesar ' + tch[0].k + ' ' + F.spct(tch[0].c) + '; turun terbesar ' + tch[tch.length - 1].k + ' ' + F.spct(tch[tch.length - 1].c) + '.', C.or]); }
      if (curW) wItems.push([curW.week + ' berjalan ' + curW.days + ' hari (' + X.dlabel(curW.start) + ' s/d ' + X.dlabel(curW.end) + '), nilai est. = aktual / ' + curW.days + ' x 7.', C.mute]);
      const tkeys = byDesc(tk, (k) => { const r = cellOf('tsh', k, wks[lastI].mon); return r ? r.est : 0; });
      const matrix = (y0, dim, keys, labelOf, colorOf) => {
        const cols = [{ h: dim === 'fin' ? 'Financier' : 'TSH', w: 120, align: 'left' }], blocks = [];
        wks.forEach((w) => { const sub = dim === 'fin' ? (w.current ? ['Aktual', 'Est.', 'Qty est.', 'vs mg'] : ['Value', 'Qty', 'vs mg']) : (w.current ? ['Aktual', 'Est.', 'FIN%', 'vs mg'] : ['Value', 'FIN%', 'vs mg']); blocks.push([w, sub.length]); sub.forEach((s) => cols.push({ h: s, w: 40 })); });
        fit(cols);
        let bx = M + cols[0].w; D.rect(M, y0, cols[0].w, 15, C.navy);
        blocks.forEach(([w, n], i) => { const bw = n * 40 * (1); const ww = sum(cols.slice(1 + blocks.slice(0, i).reduce((a, b) => a + b[1], 0), 1 + blocks.slice(0, i + 1).reduce((a, b) => a + b[1], 0)), (c) => c.w); D.rect(bx, y0, ww, 15, i % 2 ? '#1d3166' : C.navy); D.text(bx + ww / 2, y0 + 10.5, w.week + (w.current ? ' berjalan' : '') + '  ' + (+w.start.slice(8)) + '/' + (+w.start.slice(5, 7)) + '-' + (+w.end.slice(8)) + '/' + (+w.end.slice(5, 7)), { size: 7.2, bold: true, color: '#ffffff', align: 'center', max: ww - 6 }); bx += ww; });
        const rs = keys.map((k) => { const row = [{ t: labelOf(k), bold: true, c: colorOf(k) }]; let prev = null;
          wks.forEach((w, i) => { const r = cellOf(dim, k, w.mon), v = r ? r.est : 0, c = prev ? v / prev - 1 : null;
            if (w.current) row.push({ t: F.jt(r ? r.fin : 0), c: C.mute }); row.push({ t: F.jt(v), bold: true }); row.push(dim === 'fin' ? F.int(r ? r.est_trx : 0) : F.pct(r ? r.fin_pct : null)); row.push(i ? { t: F.spct(c), c: sg(c) } : '-'); prev = v; });
          if (k === 'total') row.__tot = 1; return row; });
        return table(M, y0 + 15, cols, rs, { rh: 15, size: 7.2, hsize: 6.8 });
      };
      const fkeys = X.FIN.map(([k]) => k).filter((k) => series('fin', k).some((v) => v)).concat(['total']);
      header('Komparasi financing per minggu', Math.max(595, 70 + estH(wItems) + 40 + (fkeys.length + 2) * 15 + 50 + (tkeys.length + 2) * 15 + 40));
      yy = concl(62, wItems, 'Kesimpulan komparasi mingguan (Senin-Minggu)');
      sec(M, yy + 22, 'Financing per financier per minggu', 'juta | minggu berjalan diestimasi 7 hari | vs mg = perubahan vs minggu sebelumnya');
      yy = matrix(yy + 30, 'fin', fkeys, (k) => (k === 'total' ? 'Total financing' : (X.FIN.find((f) => f[0] === k) || [k, k])[1]), (k) => FC[k] || C.fg);
      sec(M, yy + 22, 'Financing per TSH per minggu', 'juta | FIN% = financing / sales minggu tersebut');
      matrix(yy + 30, 'tsh', tkeys, (k) => k, () => C.fg);
    }

    /* 5. Payment method */
    const pmv = pm.filter((r) => r.key !== 'ret'), pTop = byDesc(pmv, (r) => r.mtd), pUp = byDesc(pmv.filter((r) => ok(r.share_chg)), (r) => r.share_chg);
    const pmF = pmv.find((r) => r.key === 'fin') || {}, ret = pm.find((r) => r.key === 'ret') || {};
    const cdq = sum(pmv.filter((r) => ['cash', 'debit', 'qris'].includes(r.key)), (r) => r.share);
    const pItems = [];
    pItems.push(['Tiga terbesar: ' + pTop.slice(0, 3).map((r) => r.label + ' ' + F.pct0(r.share)).join(', ') + '. Tunai + debit + QRIS = ' + F.pct0(cdq) + ' dari sales.', C.navy]);
    pItems.push(['Financing ' + F.pct(pmF.share) + ' dari sales (bulan lalu ' + F.pct(pmF.share_lm) + ', ' + F.pp(pmF.share_chg) + ').', C.or]);
    if (pUp.length > 1) pItems.push(['Porsi naik terbesar vs bulan lalu: ' + pUp[0].label + ' ' + F.pp(pUp[0].share_chg) + '; turun terbesar ' + pUp[pUp.length - 1].label + ' ' + F.pp(pUp[pUp.length - 1].share_chg) + '.', C.ok]);
    pItems.push(['Return/replacement MTD ' + F.rp(ret.mtd) + ' (' + F.int(ret.trx) + ' nota) tidak dihitung sebagai sales.', C.mute]);
    header('Payment method');
    yy = concl(62, pItems);
    sec(M, yy + 22, 'Payment method', 'porsi = nilai / sales');
    yy = table(M, yy + 30, fit([{ h: 'Payment method', w: 160, align: 'left' }, { h: 'MTD', w: 64 }, { h: 'Nota', w: 50 }, { h: 'Porsi', w: 50 }, { h: 'Porsi bln lalu', w: 66 }, { h: 'd porsi', w: 54 }, { h: 'MoM', w: 54 }, { h: 'WoW (WTD)', w: 60 }, { h: 'Hari review', w: 60 }, { h: 'Porsi hari', w: 56 }]),
      pm.map((r) => [r.label, F.jt(r.mtd), F.int(r.trx), F.pct(r.share), F.pct(r.share_lm), { t: F.pp(r.share_chg), c: sg(r.share_chg) }, { t: F.spct(r.mom), c: sg(r.mom) }, { t: F.spct(r.wow), c: sg(r.wow) }, F.jt(r.day), F.pct(r.day_share)]), { rh: 16 });

    /* 6. CNP */
    const sales = site.filter((s) => s.has_sales);
    const tg = new Map(); sales.forEach((s) => { const o = tg.get(s.tsh) || { tsh: s.tsh, sales: 0, cnp: 0, gap: 0, ok: 0, n: 0, cl: 0, sl: 0 }; o.sales += s.sales; o.cnp += s.cnp; o.gap += s.cnp_gap; o.ok += s.sob_ok; o.n++; o.cl += s.cnp_lm || 0; o.sl += s.sales_lm || 0; tg.set(s.tsh, o); });
    const tc = byDesc([...tg.values()].map((o) => Object.assign(o, { sob: X.div(o.cnp, o.sales), sobl: X.div(o.cl, o.sl) })), (o) => o.sob);
    const gaps = byDesc(sales.filter((s) => !s.sob_ok), (s) => s.cnp_gap).slice(0, 15);
    const cItems = [];
    cItems.push(['SOB% CNP MTD ' + F.pct(K.sob) + (K.sob >= T ? ' - sudah di atas target 3%.' : ' - di bawah target 3%, kurang ' + F.rp(K.cnp_gap) + ' value CNP.') + ' Bulan lalu ' + F.pct(K.sob_lm) + ' (' + F.pp(K.sob_chg) + ').', K.sob >= T ? C.ok : C.bad]);
    cItems.push([F.int(K.sob_stores_ok) + ' dari ' + F.int(K.sob_stores) + ' store (' + F.pct0(K.sob_ok_rate) + ') sudah capai 3%. Total kekurangan store di bawah target ' + F.rp(K.sob_gap_stores) + '.', C.cnp]);
    if (tc.length > 1) cItems.push(['SOB% TSH tertinggi ' + tc[0].tsh + ' (' + F.pct(tc[0].sob) + '), terendah ' + tc[tc.length - 1].tsh + ' (' + F.pct(tc[tc.length - 1].sob) + ').', C.navy]);
    cItems.push(['Tanggal review: CNP ' + F.rp(K.day_cnp) + ', SOB% ' + F.pct(K.day_sob) + '. Minggu berjalan ' + F.pct(K.sob_wtd) + ' vs minggu lalu ' + F.pct(K.sob_pw) + '.', sg((K.sob_wtd || 0) - (K.sob_pw || 0))]);
    if (gaps.length) cItems.push(['Prioritas kejar (kekurangan terbesar): ' + gaps.slice(0, 3).map((s) => s.name + ' ' + F.jt1(s.cnp_gap) + ' jt').join(', ') + '.', C.bad]);
    header('CNP (click & pickup) - SOB%', Math.max(595, 70 + estH(cItems) + 40 + (tc.length + 2) * 15 + 50 + (gaps.length + 1) * 15 + 40));
    yy = concl(62, cItems, 'Kesimpulan CNP - target SOB% >= 3% per store');
    sec(M, yy + 22, 'SOB% per TSH', 'store capai = SOB% >= 3%');
    const sobC = (v) => ({ t: F.pct(v), bold: true, c: v == null ? C.mute : v >= T ? C.ok : C.bad });
    yy = table(M, yy + 30, fit([{ h: 'TSH', w: 170, align: 'left' }, { h: 'Store capai', w: 70 }, { h: '% capai', w: 56 }, { h: 'Sales', w: 70 }, { h: 'CNP', w: 66 }, { h: 'SOB%', w: 56 }, { h: 'Kurang', w: 66 }, { h: 'SOB bln lalu', w: 66 }, { h: 'd SOB', w: 56 }]),
      tc.map((o) => [{ t: o.tsh, bold: true }, o.ok + '/' + o.n, F.pct0(o.ok / o.n), F.jt(o.sales), F.jt1(o.cnp), sobC(o.sob), { t: F.jt1(o.gap), c: o.gap ? C.bad : C.mute }, F.pct(o.sobl), { t: F.pp(o.sob != null && o.sobl != null ? o.sob - o.sobl : null), c: sg(o.sob - o.sobl) }]).concat([Object.assign([{ t: 'Total' }, K.sob_stores_ok + '/' + K.sob_stores, F.pct0(K.sob_ok_rate), F.jt(K.sales), F.jt1(K.cnp), sobC(K.sob), F.jt1(K.sob_gap_stores), F.pct(K.sob_lm), F.pp(K.sob_chg)], { __tot: 1 })]), { rh: 15 });
    if (gaps.length) {
      sec(M, yy + 22, 'Store belum capai 3% - kekurangan terbesar', 'top 15');
      table(M, yy + 30, fit([{ h: 'Store', w: 220, align: 'left' }, { h: 'TSH', w: 110, align: 'left' }, { h: 'Sales', w: 66 }, { h: 'CNP', w: 60 }, { h: 'SOB%', w: 54 }, { h: 'Target 3%', w: 66 }, { h: 'Kurang', w: 66 }, { h: 'SOB bln lalu', w: 66 }]),
        gaps.map((s) => [s.name, s.tsh, F.jt(s.sales), F.jt1(s.cnp), sobC(s.sob), F.jt1(s.cnp_target), { t: F.jt1(s.cnp_gap), c: C.bad, bold: true }, F.pct(s.sob_lm)]), { rh: 15 });
    }

    /* 6b. Customer bule vs lokal */
    const cs = rows('custsite'), cdy = rows('custday');
    if (cs && cs.length) {
      const sumf = (a, f) => sum(a, (r) => r[f] || 0);
      const aggC = (a) => { const o = { tot: sumf(a, 'tot'), asing: sumf(a, 'asing'), lasing: sumf(a, 'lasing'), ltot: sumf(a, 'ltot'), w1: sumf(a, 'w1_asing'), w2: sumf(a, 'w2_asing'), n: sumf(a, 'n_asing'), lok: sumf(a, 's_lokal'), bule: sumf(a, 's_bule'), pot: sumf(a, 's_potensi'), dt: sumf(a, 'dtot'), da: sumf(a, 'dasing') };
        o.pct = X.div(o.asing, o.tot); o.pct_lm = o.ltot ? X.div(o.lasing, o.ltot) : null; o.chg = o.pct != null && o.pct_lm != null ? o.pct - o.pct_lm : null; o.mom = o.lasing ? o.asing / o.lasing - 1 : null; o.wow = o.w2 ? o.w1 / o.w2 - 1 : null; o.tk = X.div(o.asing, o.n); o.dp = X.div(o.da, o.dt); return o; };
      const CT = aggC(cs);
      const tgc = [...new Set(cs.map((r) => r.tsh))].map((t) => Object.assign(aggC(cs.filter((r) => r.tsh === t)), { tsh: t, ns: cs.filter((r) => r.tsh === t).length, na: cs.filter((r) => r.tsh === t && r.asing > 0).length }));
      const tcs = byDesc(tgc, (o) => o.asing);
      const big = byDesc(cs.filter((r) => r.tot >= 300e6), (r) => r.pct), upS = byDesc(cs.filter((r) => ok(r.asing_mom) && r.lasing >= 50e6), (r) => r.asing_mom);
      const wUp = byDesc(cs.filter((r) => ok(r.asing_wow) && r.w2_asing >= 20e6), (r) => r.asing_wow);
      const uItems = [];
      uItems.push(['Sales customer asing MTD ' + F.rp(CT.asing) + ' = ' + F.pct(CT.pct) + ' dari sales (bulan lalu periode sama ' + F.pct(CT.pct_lm) + ', ' + F.pp(CT.chg) + '). Nilai asing ' + F.spct(CT.mom) + ' vs ' + P.pm_label + '.', sg(CT.mom)]);
      uItems.push([P.w1_lab + ' ' + F.rp(CT.w1) + ' vs ' + P.w2 + ' ' + F.rp(CT.w2) + ' (' + F.spct(CT.wow) + '). ' + F.int(CT.n) + ' nota asing, rata-rata ' + F.rp(CT.tk) + ' per nota.', sg(CT.wow)]);
      if (big.length > 1) uItems.push(['Porsi asing tertinggi (sales >= Rp 300 jt): ' + big.slice(0, 3).map((r) => r.name + ' ' + F.pct(r.pct)).join(', ') + '.', C.navy]);
      if (upS.length > 1) uItems.push(['Nilai asing tumbuh terbesar MoM: ' + upS.slice(0, 2).map((r) => r.name + ' ' + F.spct(r.asing_mom)).join(', ') + '; turun terdalam ' + upS.slice(-2).reverse().map((r) => r.name + ' ' + F.spct(r.asing_mom)).join(', ') + '.', C.navy]);
      if (wUp.length > 1) uItems.push(['Week to week terbaik ' + wUp[0].name + ' ' + F.spct(wUp[0].asing_wow) + '; terlemah ' + wUp[wUp.length - 1].name + ' ' + F.spct(wUp[wUp.length - 1].asing_wow) + '.', C.mute]);
      uItems.push(['Tanggal review: sales asing ' + F.rp(CT.da) + ' (' + F.pct(CT.dp) + ' dari sales hari itu).', C.mute]);
      uItems.push(['Catatan: estimasi. Asing = nama pemegang kartu berkarakter barat + kartu REGULAR OFF US / DEBIT OTHER tanpa nama Indonesia. Walk-in belum bisa dihitung (email customer tidak ada di EXPORT).', C.mute]);
      const cgrp = []; tcs.forEach((t) => { const g = byDesc(cs.filter((r) => r.tsh === t.tsh), (r) => r.asing); cgrp.push({ __sep: 'TSH ' + t.tsh + '  |  asing ' + F.jt(t.asing) + ' jt  |  ' + F.pct(t.pct) + ' dari sales' }); g.forEach((r) => cgrp.push(r)); });
      header('Customer bule vs lokal', Math.max(595, 70 + estH(uItems) + 200 + 40 + (tcs.length + 2) * 15 + 50 + cgrp.length * 12 + 50));
      yy = concl(62, uItems, 'Kesimpulan customer asing (bule) vs lokal - estimasi');
      if (cdy && cdy.length) {
        const y0 = yy + 12, h0 = 180, dd = cdy.filter((r) => r.tot > 0);
        D.rect(M, y0, CW, h0, '#ffffff', C.line, 0.6); D.text(M + 10, y0 + 16, 'Kontribusi asing per hari (% dari sales)', { size: 9, bold: true, color: C.navy });
        D.text(M + 10, y0 + 27, 'oranye tua = bule (nama) | oranye muda = potensi bule (kartu internasional) | garis abu = % asing tanggal sama bulan lalu', { size: 6.8, color: C.mute });
        const bx = M + 30, by = y0 + 36, bw = CW - 44, bh = h0 - 56, sw = bw / Math.max(1, dd.length), mx = Math.max(0.1, ...dd.map((r) => Math.max(r.pct || 0, r.pct_lm || 0))) * 1.2;
        [0, 0.5, 1].forEach((f) => { D.line(bx, by + bh - f * bh, bx + bw, by + bh - f * bh, C.grid, 0.4); D.text(bx - 4, by + bh - f * bh + 3, Math.round(mx * f * 100) + '%', { size: 6.2, color: C.mute, align: 'right' }); });
        dd.forEach((r, i) => { const x = bx + i * sw + sw * 0.15, w = sw * 0.7, hp = (r.tot ? r.s_potensi / r.tot : 0) / mx * bh, hb = (r.tot ? r.s_bule / r.tot : 0) / mx * bh;
          D.rect(x, by + bh - hp, w, hp, '#f6a04d'); D.rect(x, by + bh - hp - hb, w, hb, '#d9480f');
          if (sw > 18) D.text(x + w / 2, by + bh - hp - hb - 3, String(Math.round((r.pct || 0) * 100)), { size: 5.8, color: C.fg, align: 'center' });
          if (i % 2 === 0 || dd.length < 16) D.text(x + w / 2, by + bh + 9, String(+r.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
        D.path(dd.filter((r) => r.pct_lm != null).map((r) => [bx + dd.indexOf(r) * sw + sw / 2, by + bh - r.pct_lm / mx * bh]), '#8a94a6', 0.9);
        yy = y0 + h0;
      }
      sec(M, yy + 22, 'Per TSH', 'juta | asing = bule + potensi bule');
      const ccols = (first, fw) => fit([{ h: first, w: fw, align: 'left' }, { h: 'Sales MTD', w: 56 }, { h: P.month_label, w: 66 }, { h: P.pm_label, w: 66 }, { h: 'MoM %', w: 50 }, { h: '% asing', w: 48 }, { h: '% bln lalu', w: 50 }, { h: 'Delta', w: 46 }, { h: P.w2, w: 48 }, { h: P.w1_lab, w: 54 }, { h: 'WoW %', w: 48 }, { h: 'Nota', w: 38 }, { h: 'Rata2/nota', w: 50 }]);
      const crow = (lab, o, b) => [{ t: lab, bold: b }, F.jt(o.tot), { t: F.jt1(o.asing), bold: true }, F.jt1(o.lasing), { t: F.spct(o.mom), c: sg(o.mom) }, { t: F.pct(o.pct), bold: true }, F.pct(o.pct_lm), { t: F.pp(o.chg), c: sg(o.chg) }, F.jt1(o.w2), F.jt1(o.w1), { t: F.spct(o.wow), c: sg(o.wow) }, F.int(o.n), F.jt1(o.tk)];
      yy = table(M, yy + 30, ccols('TSH', 150), tcs.map((t) => crow(t.tsh + ' (' + t.na + '/' + t.ns + ' store)', t, true)).concat([Object.assign(crow('Total', CT, true), { __tot: 1 })]), { rh: 15 });
      sec(M, yy + 22, 'Per store', 'dikelompokkan per TSH, urut value asing terbesar');
      table(M, yy + 30, ccols('Store', 170), cgrp.map((r) => (r.__sep ? r : crow(r.name, { tot: r.tot, asing: r.asing, lasing: r.lasing, mom: r.asing_mom, pct: r.pct, pct_lm: r.pct_lm, chg: r.pct_chg, w2: r.w2_asing, w1: r.w1_asing, wow: r.asing_wow, n: r.n_asing, tk: r.ticket_asing }, false))), { rh: 12, hh: 16, size: 6.8, hsize: 6.6 });
    }

    /* 7. Per TSH */
    const ts = byDesc(tsh, (r) => r.fin), tsv = tsh.filter((r) => r.sales > 50e6);
    const tItems = [];
    if (ts[0]) tItems.push(['Kontributor financing terbesar TSH ' + ts[0].tsh + ' ' + F.rp(ts[0].fin) + ' (' + F.pct0(ts[0].contr_fin) + ' dari total).', C.navy]);
    if (tsv.length > 1) { const h = byDesc(tsv, (r) => r.fin_pct); tItems.push(['FIN% tertinggi ' + h[0].tsh + ' (' + F.pct(h[0].fin_pct) + '), terendah ' + h[h.length - 1].tsh + ' (' + F.pct(h[h.length - 1].fin_pct) + ').', C.or]); }
    const tg2 = byDesc(tsh.filter((r) => ok(r.mom_fin) && r.fin_lm > 20e6), (r) => r.mom_fin);
    if (tg2.length > 1) tItems.push(['Fin MoM terbaik ' + tg2[0].tsh + ' ' + F.spct(tg2[0].mom_fin) + '; terlemah ' + tg2[tg2.length - 1].tsh + ' ' + F.spct(tg2[tg2.length - 1].mom_fin) + '.', C.ok]);
    const tnf = byDesc(tsh.filter((r) => r.nofin), (r) => r.nofin); if (tnf.length) tItems.push(['Store aktif tanpa financing terbanyak: ' + tnf.slice(0, 3).map((r) => r.tsh + ' (' + r.nofin + ')').join(', ') + '.', C.bad]);
    if (tsh.length === 1) tItems.push(['Laporan difilter ke satu TSH. Pilih "Semua TSH" di dashboard untuk membandingkan antar TSH.', C.mute]);
    header('Scorecard per TSH', Math.max(595, 70 + estH(tItems) + 40 + ts.length * 18 + 50));
    yy = concl(62, tItems);
    sec(M, yy + 22, 'Scorecard per TSH', 'store = aktif / total | tanpa fin = store aktif belum ada financing');
    table(M, yy + 30, fit([{ h: 'TSH', w: 120, align: 'left' }, { h: 'Store', w: 40 }, { h: 'Tnp fin', w: 38 }, fcol('hci', 'HCI', 44), fcol('ind', 'IND', 44), fcol('kdv', 'KDV', 44), fcol('akl', 'AKL', 44), fcol('spl', 'SPL', 44), fcol('fo', 'Lain', 40), { h: 'Total fin', w: 52 }, { h: 'FIN%', w: 40 }, { h: 'Sales', w: 56 }, { h: 'Kontr.', w: 40 }, { h: 'Fin MoM', w: 48 }, { h: 'SOB%', w: 40 }]),
      ts.map((r) => [{ t: r.tsh, bold: true }, F.int(r.active) + '/' + F.int(r.n_sites), { t: F.int(r.nofin), c: r.nofin ? C.bad : C.mute }, F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt(r.sales), F.pct0(r.contr_fin), { t: F.spct(r.mom_fin), c: sg(r.mom_fin) }, sobC(r.sob)]), { rh: 18, size: 8 });

    /* 8. Per BU */
    const bs = byDesc(bu, (r) => r.sales), bp = byDesc(bu.filter((r) => r.sales > 0), (r) => r.fin_pct);
    const bItems = [];
    if (bs[0]) bItems.push(['BU dengan sales terbesar ' + bs[0].bu + ' ' + F.rp(bs[0].sales) + ' (' + F.pct0(bs[0].contr_sales) + ' dari total), FIN% ' + F.pct(bs[0].fin_pct) + '.', C.navy]);
    if (bp.length > 1) bItems.push(['FIN% tertinggi ' + bp[0].bu + ' (' + F.pct(bp[0].fin_pct) + '), terendah ' + bp[bp.length - 1].bu + ' (' + F.pct(bp[bp.length - 1].fin_pct) + ').', C.or]);
    bu.forEach((r) => { const t2 = X.FIN.filter(([k]) => r['f_' + k]).sort((a, b) => r['f_' + b[0]] - r['f_' + a[0]])[0]; bItems.push([r.bu + ': sales ' + F.spct(r.mom_sales) + ' MoM, financing ' + F.spct(r.mom_fin) + ' MoM' + (t2 ? ', financier terbesar ' + t2[1] + ' (' + F.pct0(r['c_' + t2[0]]) + ')' : '') + ', SOB% CNP ' + F.pct(r.sob) + '.', sg(r.mom_fin)]); });
    header('Review per BU');
    yy = concl(62, bItems);
    sec(M, yy + 22, 'Review per BU', 'Erafone gabungan semua format Erafone | iBox + iBox APP | Samsung = Nasa');
    table(M, yy + 30, fit([{ h: 'BU', w: 70, align: 'left' }, { h: 'Store', w: 44 }, fcol('hci', 'HCI'), fcol('ind', 'IND'), fcol('kdv', 'KDV'), fcol('akl', 'AKL'), fcol('spl', 'SPL'), fcol('fo', 'Lain'), { h: 'Financing', w: 56 }, { h: 'FIN%', w: 44 }, { h: 'Sales', w: 60 }, { h: 'Kontr.', w: 42 }, { h: 'Sales MoM', w: 52 }, { h: 'Fin MoM', w: 50 }, { h: 'SOB%', w: 44 }]),
      bs.map((r) => [{ t: r.bu, bold: true }, F.int(r.active) + '/' + F.int(r.n_sites), F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt(r.sales), F.pct0(r.contr_sales), { t: F.spct(r.mom_sales), c: sg(r.mom_sales) }, { t: F.spct(r.mom_fin), c: sg(r.mom_fin) }, sobC(r.sob)]), { rh: 18 });

    /* 9. Per store */
    const grp = []; ts.forEach((t) => { const g = byDesc(site.filter((s) => s.tsh === t.tsh), (s) => s.fin); if (!g.length) return; grp.push({ __sep: 'TSH ' + t.tsh + '  (' + g.length + ' store)  |  financing ' + F.jt(t.fin) + ' jt  |  FIN% ' + F.pct(t.fin_pct) }); g.forEach((s) => grp.push(s)); });
    const act = site.filter((s) => s.sales > 0), topS = byDesc(act, (s) => s.fin)[0], hiS = byDesc(act.filter((s) => s.sales >= 300e6), (s) => s.fin_pct), nof = act.filter((s) => !s.fin).length, dnM = act.filter((s) => ok(s.mom_fin) && s.mom_fin < 0).length;
    const sItems = [];
    if (topS) sItems.push(['Financing store terbesar ' + nm(topS) + ' ' + F.rp(topS.fin) + ' (FIN% ' + F.pct(topS.fin_pct) + ').', C.navy]);
    if (hiS.length > 1) sItems.push(['FIN% tertinggi (sales >= Rp 300 jt): ' + nm(hiS[0]) + ' ' + F.pct(hiS[0].fin_pct) + '; terendah ' + nm(hiS[hiS.length - 1]) + ' ' + F.pct(hiS[hiS.length - 1].fin_pct) + '.', C.or]);
    sItems.push([act.length + ' store ada sales bulan ini; ' + nof + ' belum ada financing dan ' + dnM + ' store financing-nya turun vs bulan lalu.', C.bad]);
    const srh = 12;
    header('Per store - financing', Math.max(595, 70 + estH(sItems) + 40 + grp.length * srh + 50));
    yy = concl(62, sItems);
    sec(M, yy + 22, 'Financing per store MTD', 'dikelompokkan per TSH, urut financing terbesar');
    table(M, yy + 30, fit([{ h: 'Store', w: 180, align: 'left' }, fcol('hci', 'HCI', 40), fcol('ind', 'IND', 40), fcol('kdv', 'KDV', 40), fcol('akl', 'AKL', 40), fcol('spl', 'SPL', 40), fcol('fo', 'Lain', 36), { h: 'Fin', w: 46 }, { h: 'Qty', w: 32 }, { h: 'FIN%', w: 36 }, { h: 'Sales', w: 50 }, { h: 'Bln lalu', w: 46 }, { h: 'MoM', w: 44 }, { h: P.w1_lab, w: 48 }, { h: 'SOB%', w: 38 }]),
      grp.map((s) => (s.__sep ? s : [s.name, F.jt(s.f_hci), F.jt(s.f_ind), F.jt(s.f_kdv), F.jt(s.f_akl), F.jt(s.f_spl), F.jt(s.f_fo), { t: F.jt(s.fin), bold: true }, F.int(s.fin_trx), F.pct0(s.fin_pct), F.jt(s.sales), F.jt(s.fin_lm), { t: F.spct(s.mom_fin), c: sg(s.mom_fin) }, F.jt(s.w1_fin), sobC(s.sob)])), { rh: srh, hh: 16, size: 6.8, hsize: 6.8 });

    header('Per store - payment method', Math.max(595, 100 + grp.length * srh + 40));
    sec(M, 72, 'Kontribusi payment method per store', '% dari sales MTD');
    table(M, 80, fit([{ h: 'Store', w: 200, align: 'left' }, { h: 'Sales', w: 56 }, { h: 'Tunai', w: 44 }, { h: 'Debit', w: 44 }, { h: 'QRIS', w: 44 }, { h: 'Cicilan 0%', w: 50 }, { h: 'KK reg', w: 44 }, { h: 'Financing', w: 50 }, { h: 'Trf/VA', w: 44 }, { h: 'Voucher', w: 44 }, { h: 'Trade-in (qty)', w: 50 }, { h: 'CNP', w: 44 }, { h: 'Nota', w: 40 }]),
      grp.map((s) => (s.__sep ? s : [s.name, F.jt(s.sales), F.pct0(s.s_cash), F.pct0(s.s_debit), F.pct0(s.s_qris), F.pct0(s.s_cc0), F.pct0(s.s_ccr), { t: F.pct0(s.s_fin), bold: true, c: C.or }, F.pct0(s.s_va), F.pct0(s.s_vch), F.int(s.nq_ti), sobC(s.s_onl), F.int(s.nota)])), { rh: srh, hh: 16, size: 6.8, hsize: 6.8 });

    /* 10. Sorotan */
    const L = {
      top: byDesc(act.filter((r) => r.fin > 0), (r) => r.fin).slice(0, 10).map((r) => [r.name, F.jt(r.fin) + ' jt | ' + F.pct0(r.fin_pct), C.fg]),
      growth: byDesc(act.filter((r) => ok(r.mom_fin) && r.fin_lm >= 20e6), (r) => r.mom_fin).slice(0, 10).map((r) => [r.name, F.spct(r.mom_fin), sg(r.mom_fin)]),
      drop: byDesc(act.filter((r) => ok(r.mom_fin) && r.fin_lm >= 20e6), (r) => -r.mom_fin).slice(0, 10).map((r) => [r.name, F.spct(r.mom_fin), sg(r.mom_fin)]),
      nofin: byDesc(act.filter((r) => !r.fin), (r) => r.sales).slice(0, 10).map((r) => [r.name, 'sales ' + F.jt(r.sales) + ' jt', C.bad]),
      low: byDesc(act.filter((r) => r.sales >= 300e6), (r) => -(r.fin_pct || 0)).slice(0, 10).map((r) => [r.name, F.pct(r.fin_pct) + ' dr ' + F.jt(r.sales) + ' jt', C.bad]),
      dd: byDesc(act.filter((r) => r.lw_sales >= 10e6 && ok(r.day_vs_lw)), (r) => -r.day_vs_lw).slice(0, 10).map((r) => [r.name, F.spct(r.day_vs_lw), sg(r.day_vs_lw)])
    };
    const grN = act.filter((r) => ok(r.mom_fin) && r.fin_lm >= 20e6), grUp = grN.filter((r) => r.mom_fin > 0).length;
    const oItems = [];
    if (L.top[0]) oItems.push(['10 store financing terbesar menyumbang ' + F.pct0(X.div(sum(byDesc(act, (r) => r.fin).slice(0, 10), (r) => r.fin), K.fin)) + ' dari total financing MTD.', C.navy]);
    oItems.push(['Dari ' + grN.length + ' store dengan financing bulan lalu >= Rp 20 jt, ' + grUp + ' tumbuh dan ' + (grN.length - grUp) + ' turun.', grUp >= grN.length / 2 ? C.ok : C.bad]);
    oItems.push([act.filter((r) => !r.fin).length + ' store ada sales tapi belum ada financing; ' + act.filter((r) => r.sales >= 300e6 && (r.fin_pct || 0) < K.fin_pct).length + ' store besar (sales >= Rp 300 jt) FIN%-nya di bawah rata-rata ' + F.pct(K.fin_pct) + '.', C.bad]);
    oItems.push([act.filter((r) => r.lw_sales >= 10e6 && ok(r.day_vs_lw) && r.day_vs_lw < 0).length + ' store sales tanggal review lebih rendah dari ' + P.lw_label + '.', C.mute]);
    header('Sorotan', 595 + 60);
    yy = concl(62, oItems);
    const gw = (CW - 2 * 12) / 3, lists = [['Top 10 financing MTD', L.top], ['Financing tumbuh tertinggi (MoM)', L.growth], ['Financing turun terdalam (MoM)', L.drop], ['Ada sales, belum ada financing', L.nofin], ['FIN% terendah (sales >= 300 jt)', L.low], ['Sales tgl review turun vs mgg lalu', L.dd]];
    lists.forEach(([tl, ls], i) => {
      const x = M + (i % 3) * (gw + 12), y = yy + 14 + Math.floor(i / 3) * 196;
      D.rect(x, y, gw, 186, '#ffffff', C.line, 0.6); D.text(x + 10, y + 16, tl, { size: 8.6, bold: true, color: C.navy, max: gw - 20 });
      if (!ls.length) D.text(x + 10, y + 34, 'Tidak ada store di kategori ini.', { size: 7.6, color: C.mute });
      ls.forEach(([n, v, c], j) => { const ly = y + 34 + j * 15; D.text(x + 10, ly, String(j + 1), { size: 7, color: C.mute }); const vw = D.width(v, 7.4, true); D.text(x + gw - 10, ly, v, { size: 7.4, bold: true, color: c, align: 'right' }); D.text(x + 24, ly, n, { size: 7.4, max: gw - 44 - vw }); if (j < ls.length - 1) D.line(x + 10, ly + 5, x + gw - 10, ly + 5, C.grid, 0.4); });
    });

    /* Trade-in */
    const tiA = rows('tiach'), tiS = rows('tisite'), tiD = rows('tiday'), tiSer = rows('tiseries');
    if (tiS && tiS.length) {
      const sf = (a, f) => sum(a, (r) => r[f] || 0);
      const aggT = (a) => { const o = { q: sf(a, 'ti_q'), lmq: sf(a, 'lm_q'), dev: sf(a, 'dev_q'), lmdev: sf(a, 'lm_dev'), v: sf(a, 'ti_v'), w1: sf(a, 'w1_q'), w2: sf(a, 'w2_q'), nota: sf(a, 'ti_nota'), sales: sf(a, 'ti_sales') };
        o.ar = X.div(o.q, o.dev); o.ar_lm = o.lmdev ? X.div(o.lmq, o.lmdev) : null; o.chg = o.ar != null && o.ar_lm != null ? o.ar - o.ar_lm : null; o.mom = o.lmq ? o.q / o.lmq - 1 : null; o.wow = o.w2 ? o.w1 / o.w2 - 1 : null; o.avg = X.div(o.v, o.q); o.basket = X.div(o.sales, o.nota); return o; };
      const TT = aggT(tiS);
      const achF = (tiA || []).filter((r) => r.inf), achAll = tiA || [];
      const aggA = (a) => { const o = { target: sf(a, 'target'), act: sf(a, 'act'), est: sf(a, 'est'), lm: sf(a, 'lm'), n_site: sf(a, 'n_site'), n_off: sf(a, 'n_off'), dev: sf(a, 'dev') }; o.ar = X.div(o.act, o.dev); o.ach = X.div(o.act, o.target); o.est_ach = X.div(o.est, o.target); o.vs_lm = o.lm ? o.est / o.lm - 1 : null; o.gap = Math.max(0, o.target - o.act); return o; };
      const AF = aggA(achF), AR = aggA(achAll);
      const never = tiS.filter((r) => !r.ti_all && r.dev_all > 0), notm = tiS.filter((r) => r.ti_all > 0 && !r.ti_q && r.dev_q > 0);
      const tItems = [];
      if (achF.length) tItems.push(['Achievement target trade-in ' + F.pct(AF.ach) + ' (' + F.int(AF.act) + ' dari target ' + F.int(AF.target) + ' unit), estimasi akhir bulan ' + F.pct(AF.est_ach) + ' dengan time gone ' + F.pct(P.day / P.dim) + '. Total Region 4: ' + F.pct(AR.ach) + ', estimasi ' + F.pct(AR.est_ach) + '.', AF.est_ach >= 0.9 ? C.ok : C.bad]);
      if (achF.length && AF.gap) tItems.push(['Kurang ' + F.int(AF.gap) + ' unit ke 100%' + (P.dim > P.day ? ', perlu sekitar ' + F.int(Math.ceil(AF.gap / (P.dim - P.day))) + ' unit per hari di sisa ' + (P.dim - P.day) + ' hari.' : '.'), C.bad]);
      tItems.push(['Unit trade-in MTD ' + F.int(TT.q) + ' (' + F.spct(TT.mom) + ' vs bulan lalu periode sama). AR% trade-in ' + F.pct(TT.ar) + ' dari ' + F.int(TT.dev) + ' device terjual (bulan lalu ' + F.pct(TT.ar_lm) + ', ' + F.pp(TT.chg) + ').', sg(TT.mom)]);
      tItems.push([P.w1_lab + ' ' + F.int(TT.w1) + ' unit vs ' + P.w2 + ' ' + F.int(TT.w2) + ' unit (' + F.spct(TT.wow) + '). Nilai trade-in ' + F.rp(TT.v) + ', rata-rata ' + F.rp(TT.avg) + ' per unit; belanja rata-rata nota trade-in ' + F.rp(TT.basket) + '.', sg(TT.wow)]);
      if (tiSer && tiSer.length) tItems.push(['HP baru terbanyak dibeli dengan trade-in: ' + tiSer.slice(0, 4).map((r) => r.series + ' (' + F.int(r.q) + ')').join(', ') + '.', C.navy]);
      tItems.push([never.length + ' store belum pernah trade-in sejak 1 Okt dan ' + notm.length + ' store belum closing trade-in bulan ini' + '.', never.length || notm.length ? C.bad : C.ok]);
      tItems.push(['Catatan: seri HP lama yang ditukar tidak tercatat di EXPORT; yang ditampilkan adalah seri HP baru di nota trade-in dan rentang nilai trade-in.', C.mute]);
      const achRows = []; const G2 = new Map(); achF.forEach((r) => { const k = r.grp + ' (' + r.am + ')'; if (!G2.has(k)) G2.set(k, []); G2.get(k).push(r); });
      const achC = (v) => ({ t: F.pct(v), bold: true, c: v == null ? C.mute : v >= 0.9 ? C.ok : C.bad });
      const arow = (lab, o, b) => [{ t: lab, bold: b }, F.int(o.target), { t: F.int(o.act), bold: true }, F.pct(o.ar), achC(o.ach), achC(o.est_ach), F.int(o.est), { t: o.gap ? F.int(o.gap) : 'OK', c: o.gap ? C.bad : C.ok }, { t: F.int(o.n_off) + ' / ' + F.int(o.n_site), c: o.n_off ? C.bad : C.mute }];
      for (const [k, rs] of G2) { achRows.push({ __sep: k }); rs.forEach((r) => achRows.push(arow(r.label, r, false))); achRows.push(Object.assign(arow('Total ' + rs[0].grp, aggA(rs), true), { __tot: 1 })); }
      if (achAll.length) achRows.push(Object.assign(arow('Total Region 4', AR, true), { __tot: 1 }));
      header('Trade-in', Math.max(595, 70 + estH(tItems) + 40 + (achRows.length + 1) * 15 + 30 + 200 + 40 + 12 * 14 + 50));
      yy = concl(62, tItems, 'Kesimpulan trade-in');
      if (achRows.length) {
        sec(M, yy + 22, 'Achievement target trade-in ' + P.month_label, 'hijau >= 90% | estimasi = MTD / hari berjalan x jumlah hari');
        yy = table(M, yy + 30, fit([{ h: 'TSH', w: 170, align: 'left' }, { h: 'Target', w: 50 }, { h: 'MTD', w: 50 }, { h: 'AR% TI', w: 50 }, { h: 'Achievement', w: 66 }, { h: 'Est. achievement', w: 76 }, { h: 'Est. unit', w: 54 }, { h: 'Kurang ke 100%', w: 70 }, { h: 'Store blm TI', w: 70 }]), achRows, { rh: 15 });
      }
      if (tiD && tiD.length) {
        const y0 = yy + 14, h0 = 190, dd = tiD; const hasL = dd.some((r) => r.q_lm != null);
        D.rect(M, y0, CW, h0, '#ffffff', C.line, 0.6); D.text(M + 10, y0 + 16, 'Unit trade-in per hari vs tanggal sama bulan lalu', { size: 9, bold: true, color: C.navy });
        D.text(M + 10, y0 + 27, 'hijau = unit bulan ini | abu = unit bulan lalu | garis hitam = AR% bulan ini | garis abu = AR% bulan lalu', { size: 6.8, color: C.mute });
        const bx = M + 26, by = y0 + 36, bw = CW - 40, bh = h0 - 56, sw = bw / dd.length, mx = Math.max(1, ...dd.map((r) => Math.max(r.q, r.q_lm || 0))) * 1.15, amx = Math.max(0.05, ...dd.map((r) => Math.max(r.ar || 0, r.ar_lm || 0))) * 1.2, bwid = sw * (hasL ? 0.4 : 0.7);
        D.line(bx, by + bh, bx + bw, by + bh, C.line, 0.5);
        dd.forEach((r, i) => { const x = bx + i * sw + sw * 0.1; if (hasL) { const hl = (r.q_lm || 0) / mx * bh; D.rect(x, by + bh - hl, bwid, hl, '#d5dbe8'); }
          const h1 = r.q / mx * bh, xc = hasL ? x + bwid + sw * 0.02 : x; D.rect(xc, by + bh - h1, bwid, h1, r.is_cut ? '#f08c2e' : '#0f9d8a');
          if (r.q && sw > 16) D.text(xc + bwid / 2, by + bh - h1 - 3, String(r.q), { size: 5.6, color: C.fg, align: 'center' });
          if (i % 2 === 0 || dd.length < 16) D.text(bx + i * sw + sw / 2, by + bh + 9, String(+r.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
        if (hasL) D.path(dd.filter((r) => r.ar_lm != null).map((r) => [bx + dd.indexOf(r) * sw + sw / 2, by + bh - r.ar_lm / amx * bh]), '#8a94a6', 0.9);
        D.path(dd.filter((r) => r.ar != null).map((r) => [bx + dd.indexOf(r) * sw + sw / 2, by + bh - r.ar / amx * bh]), C.navy, 1.3);
        yy = y0 + h0;
      }
      const half2 = (CW - 16) / 2;
      sec(M, yy + 22, 'HP baru dibeli dengan trade-in', 'top 12 seri, unit MTD'); sec(M + half2 + 16, yy + 22, 'Nilai HP lama yang ditukar', 'jumlah nota per rentang');
      table(M, yy + 30, fit([{ h: 'Seri', w: 170, align: 'left' }, { h: 'Brand', w: 70, align: 'left' }, { h: 'Unit', w: 44 }, { h: '% unit', w: 44 }], half2), (tiSer || []).slice(0, 12).map((r) => [{ t: r.series, bold: true }, r.brand, F.int(r.q), F.pct0(r.share)]), { rh: 14, size: 7.4 });
      const bandsL = [['b1', '< 1 jt'], ['b2', '1 - 3 jt'], ['b3', '3 - 6 jt'], ['b4', '6 - 10 jt'], ['b5', '>= 10 jt']], bt = sum(bandsL, ([k]) => sf(tiS, k)) || 1;
      table(M + half2 + 16, yy + 30, fit([{ h: 'Nilai trade-in', w: 150, align: 'left' }, { h: 'Nota', w: 60 }, { h: '% nota', w: 60 }], half2), bandsL.map(([k, l]) => [l, F.int(sf(tiS, k)), F.pct0(sf(tiS, k) / bt)]), { rh: 14, size: 7.4 });

      /* Trade-in per TSH & store */
      const tgT = [...new Set(tiS.map((r) => r.tsh))].map((t) => Object.assign(aggT(tiS.filter((r) => r.tsh === t)), { tsh: t, ns: tiS.filter((r) => r.tsh === t).length, nt: tiS.filter((r) => r.tsh === t && r.ti_q > 0).length }));
      const tT = byDesc(tgT, (o) => o.q);
      const sg2 = []; tT.forEach((t) => { sg2.push({ __sep: 'TSH ' + t.tsh + '  |  ' + F.int(t.q) + ' unit  |  AR% ' + F.pct(t.ar) }); byDesc(tiS.filter((r) => r.tsh === t.tsh), (r) => r.ti_q).forEach((r) => sg2.push(r)); });
      const nc = []; const G3 = new Map(); never.concat(notm).forEach((r) => { if (!G3.has(r.tsh)) G3.set(r.tsh, []); G3.get(r.tsh).push(r); });
      for (const [t, rs] of [...G3].sort((a, b) => a[0].localeCompare(b[0]))) { nc.push({ __sep: 'TSH ' + t }); rs.sort((a, b) => (!!a.ti_all - !!b.ti_all) || (b.dev_all - a.dev_all)).forEach((r) => nc.push([r.name, { t: r.ti_all ? 'Belum closing bulan ini' : 'Belum pernah sejak 1 Okt', c: r.ti_all ? '#a06a00' : C.bad, bold: true }, r.last_ti ? X.dlabel(r.last_ti) : '-', r.idle_days != null ? F.int(r.idle_days) + ' hari' : '-', F.int(r.dev_all), F.int(r.dev_q)])); }
      header('Trade-in - per TSH & store', Math.max(595, 100 + (tT.length + 2) * 15 + 60 + sg2.length * 12 + 60 + Math.max(1, nc.length) * 13 + 60));
      const tcols = (first, fw) => fit([{ h: first, w: fw, align: 'left' }, { h: P.month_label, w: 64 }, { h: P.pm_label, w: 64 }, { h: 'MoM %', w: 48 }, { h: 'Device', w: 46 }, { h: 'AR%', w: 44 }, { h: 'AR% bln lalu', w: 56 }, { h: 'Delta', w: 46 }, { h: P.w2, w: 44 }, { h: P.w1_lab, w: 52 }, { h: 'WoW %', w: 48 }, { h: 'Nilai (jt)', w: 52 }, { h: 'Rata2/unit', w: 52 }]);
      const trow = (lab, o, b) => [{ t: lab, bold: b }, { t: F.int(o.q), bold: true }, F.int(o.lmq), { t: F.spct(o.mom), c: sg(o.mom) }, F.int(o.dev), { t: F.pct(o.ar), bold: true }, F.pct(o.ar_lm), { t: F.pp(o.chg), c: sg(o.chg) }, F.int(o.w2), F.int(o.w1), { t: F.spct(o.wow), c: sg(o.wow) }, F.jt1(o.v), F.jt1(o.avg)];
      sec(M, 72, 'Trade-in per TSH', 'unit | AR% = unit trade-in / unit device terjual');
      yy = table(M, 80, tcols('TSH', 150), tT.map((t) => trow(t.tsh + ' (' + t.nt + '/' + t.ns + ')', t, true)).concat([Object.assign(trow('Total', TT, true), { __tot: 1 })]), { rh: 15 });
      sec(M, yy + 22, 'Trade-in per store', 'dikelompokkan per TSH');
      yy = table(M, yy + 30, tcols('Store', 170), sg2.map((r) => (r.__sep ? r : trow(r.name, { q: r.ti_q, lmq: r.lm_q, mom: r.mom_q, dev: r.dev_q, ar: r.ar, ar_lm: r.ar_lm, chg: r.ar_chg, w2: r.w2_q, w1: r.w1_q, wow: r.wow_q, v: r.ti_v, avg: r.avg }, false))), { rh: 12, hh: 16, size: 6.8, hsize: 6.6 });
      sec(M, yy + 22, 'Store belum closing trade-in', 'belum pernah = nol trade-in sejak 1 Oktober');
      table(M, yy + 30, fit([{ h: 'Store', w: 230, align: 'left' }, { h: 'Status', w: 130, align: 'left' }, { h: 'Trade-in terakhir', w: 90 }, { h: 'Sejak terakhir', w: 80 }, { h: 'Device sejak 1 Okt', w: 90 }, { h: 'Device MTD', w: 70 }]), nc.length ? nc : [[{ t: 'Semua store sudah ada trade-in bulan ini.', c: C.ok }, '', '', '', '', '']], { rh: 13, size: 7.2 });
    }

    /* Financing per TSH & store - mingguan */
    if (site && site.length) {
      const fk2 = X.FINK;
      const sumK = ['w1_fin', 'w2_fin', 'w1_q', 'w2_q'].concat(fk2.map((k) => 'w1_' + k), fk2.map((k) => 'w2_' + k));
      const ag = (a) => { const o = {}; sumK.forEach((k) => { o[k] = sum(a, (r) => r[k]); }); return o; };
      const pcx = (a, b) => (b ? a / b - 1 : null);
      const rowW = (lab, o, bold) => { const r = [{ t: lab, bold }]; fk2.forEach((k) => { const c = pcx(o['w1_' + k], o['w2_' + k]); r.push(F.jt(o['w1_' + k])); r.push({ t: F.pct0(c), c: sg(c) }); }); const cf = pcx(o.w1_fin, o.w2_fin), cq = pcx(o.w1_q, o.w2_q); r.push(F.jt(o.w2_fin), { t: F.jt(o.w1_fin), bold: true }, { t: F.pct0(cf), c: sg(cf), bold: true }, F.int(o.w2_q), F.int(o.w1_q), { t: F.pct0(cq), c: sg(cq) }); return r; };
      const TG2 = new Map(); site.forEach((r) => { if (!TG2.has(r.tsh)) TG2.set(r.tsh, []); TG2.get(r.tsh).push(r); });
      const tList = byDesc([...TG2].map(([t, a]) => Object.assign(ag(a), { tsh: t, n: a.length })), (o) => o.w1_fin);
      const tRows = tList.map((o) => rowW('TSH ' + o.tsh + ' (' + o.n + ' store)', o, true)); const ALL = ag(site);
      tRows.push(Object.assign(rowW('Total', ALL, true), { __tot: 1 }));
      const sRows = []; tList.forEach((o) => { sRows.push({ __sep: 'TSH ' + o.tsh }); byDesc(TG2.get(o.tsh), (r) => r.w1_fin).forEach((r) => sRows.push(rowW(r.name, r, false))); sRows.push(Object.assign(rowW('Subtotal ' + o.tsh, o, true), { __tot: 1 })); });
      const colsW = () => { const c = [{ h: 'TSH / store', w: 150, align: 'left' }]; X.FIN.forEach(([k, l]) => { c.push({ h: l.slice(0, 10), w: 44 }); c.push({ h: '%', w: 30 }); }); c.push({ h: 'Fin ' + P.w2, w: 44 }, { h: 'Fin ' + P.w1_lab, w: 48 }, { h: 'WoW', w: 34 }, { h: 'Qty ' + P.w2, w: 38 }, { h: 'Qty ' + P.w1_lab.replace(' est.', 'e'), w: 40 }, { h: 'WoW', w: 34 }); return fit(c); };
      const sw2 = byDesc(tList.filter((o) => o.w2_fin > 0), (o) => pcx(o.w1_fin, o.w2_fin));
      const swItems = [['Financing ' + P.w1_lab + ' ' + F.jt(ALL.w1_fin) + ' jt vs ' + P.w2 + ' ' + F.jt(ALL.w2_fin) + ' jt (' + F.spct(pcx(ALL.w1_fin, ALL.w2_fin)) + '). ' + P.w1_note + '.', sg(pcx(ALL.w1_fin, ALL.w2_fin))]];
      if (sw2.length > 1) swItems.push(['TSH naik terbesar: ' + sw2.slice(0, 3).map((o) => o.tsh + ' ' + F.spct(pcx(o.w1_fin, o.w2_fin))).join(', ') + '. Turun terbesar: ' + sw2.slice(-3).reverse().map((o) => o.tsh + ' ' + F.spct(pcx(o.w1_fin, o.w2_fin))).join(', ') + '.', C.navy]);
      swItems.push(['Kolom financier = nilai ' + P.w1_lab + ' (juta) dan % perubahan vs ' + P.w2 + '. Tabel store dikelompokkan per TSH, sama seperti dropdown di dashboard.', C.mute]);
      header('Financing per TSH & store - mingguan', Math.max(595, 70 + estH(swItems) + 40 + (tRows.length + 1) * 14 + 50 + (sRows.length + 1) * 11.5 + 50));
      yy = concl(62, swItems, 'Financing per TSH & store - ' + P.w2 + ' vs ' + P.w1_lab);
      sec(M, yy + 22, 'Per TSH', 'juta | urut dari financing ' + P.w1_lab + ' terbesar');
      yy = table(M, yy + 30, colsW(), tRows, { rh: 14, size: 6.8, hsize: 6 });
      sec(M, yy + 22, 'Per store (dikelompokkan per TSH)', 'juta');
      table(M, yy + 30, colsW(), sRows, { rh: 11.5, size: 6.2, hsize: 6 });
    }

    /* Komparasi 2 TSH */
    const cm = rows('cmp'), cmd = rows('cmpday');
    if (cm && cm.length && cm[0].A && cm[0].B && X.cmpScore && X.cmpTop) {
      const r0 = cm[0], sc = X.cmpScore(cm), fv = (r, v) => (F[r.fmt] || F.int)(v);
      const { up, dn } = X.cmpTop(cm, 4);
      const SECS = ['Ringkasan', 'Review harian', 'Financing', 'Mingguan', 'Payment method', 'Bule vs lokal', 'CNP · SOB%', 'Trade-in'];
      const cItems = [];
      cItems.push([sc.A === sc.B ? 'Imbang: ' + r0.A + ' dan ' + r0.B + ' sama-sama unggul di ' + sc.A + ' metrik.' : (sc.A > sc.B ? r0.A : r0.B) + ' unggul di ' + Math.max(sc.A, sc.B) + ' dari ' + (sc.A + sc.B + sc.seri) + ' metrik yang punya arah baik/buruk (' + r0.A + ' ' + sc.A + ' : ' + sc.B + ' ' + r0.B + ', seri ' + sc.seri + ').', C.navy]);
      SECS.forEach((s) => { const o = sc.sec[s]; if (!o) return; cItems.push([s + ': ' + (o.A > o.B ? r0.A + ' unggul' : o.B > o.A ? r0.B + ' unggul' : 'imbang') + ' (' + o.A + ' : ' + o.B + (o.seri ? ', seri ' + o.seri : '') + ').', o.A > o.B ? C.ok : o.B > o.A ? C.bad : C.mute]); });
      if (up.length) cItems.push([r0.A + ' lebih baik di: ' + up.map((r) => r.label + ' (' + fv(r, r.a) + ' vs ' + fv(r, r.b) + ')').join('; ') + '.', C.ok]);
      if (dn.length) cItems.push([r0.A + ' tertinggal di: ' + dn.map((r) => r.label + ' (' + fv(r, r.a) + ' vs ' + fv(r, r.b) + ')').join('; ') + '.', C.bad]);
      cItems.push(['Ikut tanggal review dan filter Territory / LOB / BU. Rank = posisi di antara ' + (r0.n_tsh || '') + ' TSH; Rata2 = rata-rata semua TSH.', C.mute]);
      const mRows = []; let lastS = '';
      cm.forEach((r) => {
        if (r.sec !== lastS) { lastS = r.sec; mRows.push({ __sep: r.sec }); }
        const wc = r.win === 'A' ? C.navy : r.win === 'B' ? '#0f9d8a' : C.mute;
        const dc = r.better && ok(r.diff) && Math.abs(r.diff) > 1e-9 ? ((r.better > 0 ? r.diff > 0 : r.diff < 0) ? C.ok : C.bad) : C.mute;
        const rk = (v) => (v ? '#' + v + ' / ' + r.n_tsh : '-');
        mRows.push([r.label, { t: fv(r, r.a), bold: r.win === 'A', c: r.win === 'A' ? C.ok : C.fg }, { t: fv(r, r.b), bold: r.win === 'B', c: r.win === 'B' ? C.ok : C.fg }, { t: X.cmpDiffTxt(r), c: dc }, { t: r.win === 'A' ? r0.A : r.win === 'B' ? r0.B : r.win === 'seri' ? 'Seri' : '-', c: wc, bold: !!r.win && r.win !== 'seri' }, rk(r.rank_a), rk(r.rank_b), fv(r, r.avg)]);
      });
      header('Komparasi 2 TSH', Math.max(595, 70 + estH(cItems) + 40 + 210 + 40 + (mRows.length + 1) * 13 + 50));
      yy = concl(62, cItems, 'Komparasi ' + r0.A + ' vs ' + r0.B);
      if (cmd && cmd.length) {
        const y0 = yy + 14, h0 = 200, dd = cmd, CA = C.navy, CB = '#0f9d8a';
        D.rect(M, y0, CW, h0, '#ffffff', C.line, 0.6); D.text(M + 10, y0 + 16, 'Sales & FIN% per hari - ' + r0.A + ' vs ' + r0.B, { size: 9, bold: true, color: C.navy });
        D.text(M + 10, y0 + 27, 'navy = ' + r0.A + ' | hijau toska = ' + r0.B + ' | bar = sales', { size: 6.8, color: C.mute });
        const bx = M + 26, by = y0 + 36, bw = CW - 40, bh = h0 - 56, sw = bw / dd.length;
        const mx = Math.max(1, ...dd.map((r) => Math.max(r.sa, r.sb))) * 1.1, amx = Math.max(0.05, ...dd.map((r) => Math.max(r.ara || 0, r.arb || 0))) * 1.15, bwd = sw * 0.38;
        D.line(bx, by + bh, bx + bw, by + bh, C.line, 0.5);
        dd.forEach((r, i) => { const x = bx + i * sw + sw * 0.1; const ha = r.sa / mx * bh, hb = r.sb / mx * bh;
          D.rect(x, by + bh - ha, bwd, ha, CA); D.rect(x + bwd + 0.6, by + bh - hb, bwd, hb, CB);
          if (i % 2 === 0 || dd.length < 16) D.text(bx + i * sw + sw / 2, by + bh + 9, String(+r.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
        D.path(dd.filter((r) => r.ara != null).map((r) => [bx + dd.indexOf(r) * sw + sw / 2, by + bh - r.ara / amx * bh]), '#f08c2e', 1.3);
        dd.filter((r) => r.arb != null).forEach((r, k, arr) => { if (!k) return; const pr = arr[k - 1]; D.line(bx + dd.indexOf(pr) * sw + sw / 2, by + bh - pr.arb / amx * bh, bx + dd.indexOf(r) * sw + sw / 2, by + bh - r.arb / amx * bh, '#7c4ddb', 1.2, '3 2'); });
        D.text(M + CW - 10, y0 + 16, 'garis oranye = FIN% ' + r0.A + ' | ungu putus = FIN% ' + r0.B, { size: 6.8, color: C.mute, align: 'right' });
        yy = y0 + h0;
      }
      sec(M, yy + 22, 'Semua metrik dashboard', 'hijau = lebih baik | selisih = ' + r0.A + ' - ' + r0.B);
      table(M, yy + 30, fit([{ h: 'Metrik', w: 210, align: 'left' }, { h: r0.A, w: 92 }, { h: r0.B, w: 92 }, { h: 'Selisih (A - B)', w: 110 }, { h: 'Unggul', w: 90 }, { h: 'Rank A', w: 54 }, { h: 'Rank B', w: 54 }, { h: 'Rata2 TSH', w: 80 }]), mRows, { rh: 13, size: 7.2 });
    }

    D.reorder(['Ringkasan', 'Review harian', 'Financing per financier', 'Tren mingguan', 'Komparasi financing per minggu', 'Financing per TSH & store - mingguan', 'Scorecard per TSH', 'Review per BU', 'Per store - financing', 'Per store - payment method', 'Sorotan', 'Payment method', 'Customer bule vs lokal', 'CNP (click & pickup) - SOB%', 'Trade-in', 'Trade-in - per TSH & store', 'Komparasi 2 TSH']);
    return D.bytes();
  }

  function buildOld() {
    const P0 = rows('period'), K0 = rows('kpi'), fin = rows('byfin'), pm = rows('bypm'), day = rows('byday'), wk = rows('byweek'), site = rows('bysite'), tsh = rows('bytsh'), bu = rows('bybu');
    if (!P0 || !P0[0] || !K0 || !K0[0] || !fin || !pm || !day || !wk || !site || !tsh || !bu) return null;
    const P = P0[0], K = K0[0], p = X.P();
    const scope = [p.terr, p.lob && 'LOB ' + p.lob, p.tsh && 'TSH ' + p.tsh, p.bu].filter(Boolean).join(' | ') || 'Semua territory';
    const D = Doc(), W = D.W, M = 28, CW = W - 2 * M; let pg = 0;
    function header(title, h) {
      D.page(h, title); pg++; const H = D.H; D.rect(0, 0, W, 50, C.navy);
      D.text(M, 24, 'Sales & Financing Daily Review', { size: 16, bold: true, color: '#ffffff' });
      D.text(M, 40, scope + ' | Review ' + P.cut_label + ' | MTD ' + P.month_label + ' | Data s/d ' + X.dlabel(P.max), { size: 8.5, color: '#cfd6e8' });
      D.text(W - M, 30, '##. ' + title, { size: 13, bold: true, color: '#ffffff', align: 'right' });
      D.line(M, H - 23, W - M, H - 23, C.line, 0.5);
      D.text(M, H - 11, 'Angka tabel dalam juta rupiah. Sales tanpa return/replacement. FIN% = financing / sales. MoM = MTD vs tanggal yang sama bulan lalu. Minggu = Senin-Minggu.', { size: 6.8, color: C.mute, max: CW - 60 });
      D.text(W - M, H - 11, 'Halaman ##', { size: 7, color: C.mute, align: 'right' });
    }
    const sec = (x, y, s, sub) => { D.text(x, y, s, { size: 10.5, bold: true, color: C.navy }); if (sub) D.text(x + D.width(s, 10.5, true) + 8, y, sub, { size: 7.3, color: C.mute }); };
    function table(x, y, cols, rs, o) {
      o = o || {}; const rh = o.rh || 16, hh = o.hh || 19, ws = sum(cols, (c) => c.w), fs = o.size || 7.8;
      D.rect(x, y, ws, hh, '#e8ecf5'); let cx = x;
      cols.forEach((c) => { if (c.bg) D.rect(cx, y, c.w, hh, c.bg); D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, y + hh / 2 + 3, c.h, { size: o.hsize || 7.2, bold: true, color: c.hc || C.mute, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
      let yy = y + hh;
      rs.forEach((r, ri) => {
        if (r.__sep) { D.rect(x, yy, ws, rh, '#dfe5f2'); D.text(x + 5, yy + rh / 2 + 3, r.__sep, { size: fs, bold: true, color: C.navy, max: ws - 10 }); yy += rh; return; }
        const tot = r.__tot; if (tot) D.rect(x, yy, ws, rh, '#eef1f7'); else if (ri % 2) D.rect(x, yy, ws, rh, '#fafbfd');
        cx = x; cols.forEach((c, ci) => { let v = r[ci]; if (v == null) v = '-'; const cell = typeof v === 'object' ? v : { t: v };
          D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, yy + rh / 2 + 3, cell.t, { size: fs, bold: tot || cell.bold, color: cell.c || c.tc || C.fg, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
        D.line(x, yy + rh, x + ws, yy + rh, C.line, 0.4); yy += rh;
      });
      return yy;
    }
    const fit = (cols) => { cols[0].w += CW - sum(cols, (c) => c.w); return cols; };
    const fcol = (k, h, w) => ({ h, w: w || 46, tc: FC[k], hc: FC[k] });

    /* 1. Ringkasan */
    header('Ringkasan');
    const kp = [
      ['SALES MTD', F.rp(K.sales), 'vs bln lalu ' + F.spct(K.mom_sales), sg(K.mom_sales), '#3b6fe0'],
      ['FINANCING MTD', F.rp(K.fin), 'vs bln lalu ' + F.spct(K.mom_fin) + ' | ' + F.int(K.fin_trx) + ' trx', sg(K.mom_fin), C.or],
      ['FIN% MTD', F.pct(K.fin_pct), 'bln lalu ' + F.pct(K.fin_pct_lm) + ' (' + F.pp(K.fin_pct_chg) + ')', sg(K.fin_pct_chg), '#7c4ddb'],
      ['STORE AKTIF', F.int(K.stores_active) + ' / ' + F.int(K.stores), F.int(K.stores_nofin) + ' store belum ada financing', C.bad, '#e0457b'],
      ['SALES ' + P.cut_label.toUpperCase(), F.rp(K.day_sales), 'vs ' + P.lw_label + ' ' + F.spct(K.day_vs_lw), sg(K.day_vs_lw), C.navy],
      ['FINANCING ' + P.cut_label.toUpperCase(), F.rp(K.day_fin), 'FIN% ' + F.pct(K.day_pct) + ' | vs mgg lalu ' + F.spct(K.day_fin_vs_lw), sg(K.day_fin_vs_lw), '#d7263d'],
      ['SALES ' + P.wk + ' (WTD)', F.rp(K.sales_wtd), 'vs ' + P.pwk + ' hari sama ' + F.spct(K.wow_sales), sg(K.wow_sales), C.ok],
      ['FINANCING ' + P.wk + ' (WTD)', F.rp(K.fin_wtd), 'vs mgg lalu ' + F.spct(K.wow_fin), sg(K.wow_fin), '#c98a00']];
    const kw = (CW - 3 * 10) / 4;
    kp.forEach((k, i) => { const x = M + (i % 4) * (kw + 10), y = 62 + Math.floor(i / 4) * 62; D.rect(x, y, kw, 54, '#ffffff', C.line, 0.6); D.rect(x, y, kw, 4, k[4]);
      D.text(x + 10, y + 18, k[0], { size: 6.8, bold: true, color: C.mute, max: kw - 20 }); D.text(x + 10, y + 36, k[1], { size: 15, bold: true, max: kw - 20 }); D.text(x + 10, y + 48, k[2], { size: 7, color: k[3], max: kw - 20 }); });
    const cy = 200, chH = 170, chW = CW * 0.62;
    D.rect(M, cy, chW, chH + 46, '#ffffff', C.line, 0.6); D.text(M + 10, cy + 16, 'Sales & financing per hari (juta)', { size: 9, bold: true, color: C.navy }); D.text(M + 10, cy + 27, 'abu = sales | oranye = financing | garis = FIN%', { size: 6.8, color: C.mute });
    const bx = M + 14, by = cy + 36, bw = chW - 28, bh = chH - 10, mx = Math.max(1, ...day.map((d) => d.sales)) * 1.1, pmx = Math.max(0.05, ...day.map((d) => d.fin_pct || 0)) * 1.25, sw = bw / day.length;
    D.line(bx, by + bh, bx + bw, by + bh, C.line, 0.5);
    day.forEach((d, i) => { const h1 = d.sales / mx * bh, h2 = d.fin / mx * bh, x = bx + i * sw + sw * 0.15; D.rect(x, by + bh - h1, sw * 0.7, h1, d.is_cut ? '#f7c89a' : '#d5dbe8'); D.rect(x, by + bh - h2, sw * 0.7, h2, C.or);
      if (i % 2 === 0 || day.length < 16) D.text(bx + i * sw + sw / 2, by + bh + 9, String(+d.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
    D.path(day.filter((d) => d.fin_pct != null).map((d) => [bx + day.indexOf(d) * sw + sw / 2, by + bh - d.fin_pct / pmx * bh]), C.navy, 1.1);
    const ix = M + chW + 14, iw = CW - chW - 14; D.rect(ix, cy, iw, chH + 46, '#ffffff', C.line, 0.6); D.text(ix + 10, cy + 16, 'Key insights', { size: 9, bold: true, color: C.navy });
    const fins = fin.filter((r) => r.key !== 'total' && r.mtd > 0), big = fins.slice().sort((a, b) => b.mtd - a.mtd)[0], gr = fins.filter((r) => r.mom != null).sort((a, b) => b.mom - a.mom);
    const ins = [];
    if (big) ins.push([big.label + ' penyumbang financing terbesar: ' + F.rp(big.mtd) + ' (' + F.pct0(big.share) + ').', FC[big.key]]);
    if (gr.length) ins.push(['Tumbuh terbaik vs ' + P.pm_label + ': ' + gr[0].label + ' ' + F.spct(gr[0].mom) + '; terlemah ' + gr[gr.length - 1].label + ' ' + F.spct(gr[gr.length - 1].mom) + '.', C.ok]);
    ins.push(['FIN% MTD ' + F.pct(K.fin_pct) + ' vs ' + F.pct(K.fin_pct_lm) + ' bulan lalu. Proyeksi sales akhir bulan ' + F.rp(K.proj_sales) + ', financing ' + F.rp(K.proj_fin) + '.', '#3b6fe0']);
    const tt = tsh.filter((r) => r.sales > 50e6); if (tt.length > 1) { const hi = tt.slice().sort((a, b) => b.fin_pct - a.fin_pct)[0], lo = tt.slice().sort((a, b) => a.fin_pct - b.fin_pct)[0]; ins.push(['FIN% tertinggi TSH ' + hi.tsh + ' (' + F.pct(hi.fin_pct) + '), terendah ' + lo.tsh + ' (' + F.pct(lo.fin_pct) + ').', C.or]); }
    const tp = pm.filter((r) => r.key !== 'ret').sort((a, b) => b.mtd - a.mtd)[0]; if (tp) ins.push(['Payment method terbesar: ' + tp.label + ' (' + F.pct0(tp.share) + ' dari sales).', '#14b8a6']);
    if (K.stores_nofin) ins.push([K.stores_nofin + ' store aktif belum ada financing bulan ini.', C.bad]);
    let iy = cy + 36; ins.forEach((x) => { D.rect(ix + 10, iy - 6, 6, 6, x[1]); const ls = D.wrap(x[0], iw - 34, 8); ls.forEach((ln, li) => D.text(ix + 22, iy + li * 10.5, ln, { size: 8 })); iy += ls.length * 10.5 + 7; });

    /* 2. Financing */
    header('Financing per financier & mingguan');
    sec(M, 72, 'Financing per financier', 'MTD, bulan lalu periode sama, ' + P.w2 + ' penuh vs ' + P.w1_lab);
    let y = table(M, 80, fit([{ h: 'Financier', w: 110, align: 'left' }, { h: 'MTD', w: 60 }, { h: 'Qty', w: 44 }, { h: '% fin', w: 46 }, { h: '% sales', w: 46 }, { h: 'Rata2/trx', w: 52 }, { h: 'Bln lalu', w: 60 }, { h: 'MoM', w: 50 }, { h: P.w2, w: 56 }, { h: P.w1_lab, w: 56 }, { h: 'WoW', w: 50 }, { h: 'Hari review', w: 60 }, { h: 'Qty hari', w: 46 }]),
      fin.map((r) => { const a = [{ t: r.label, c: FC[r.key], bold: true }, F.jt(r.mtd), F.int(r.trx), F.pct(r.share), F.pct(r.pct_sales), F.jt1(r.ticket), F.jt(r.lm), { t: F.spct(r.mom), c: sg(r.mom) }, F.jt(r.w2), F.jt(r.w1), { t: F.spct(r.wow), c: sg(r.wow) }, F.jt(r.day), F.int(r.day_trx)]; if (r.key === 'total') a.__tot = 1; return a; }), { rh: 18 });
    sec(M, y + 26, 'Tren mingguan (Senin-Minggu)', '* = minggu belum penuh');
    table(M, y + 34, fit([{ h: 'Minggu', w: 50, align: 'left' }, { h: 'Periode', w: 120, align: 'left' }, { h: 'Hari', w: 32 }, { h: 'Sales', w: 60 }, fcol('hci', 'HCI'), fcol('ind', 'IND'), fcol('kdv', 'KDV'), fcol('akl', 'AKL'), fcol('spl', 'SPL'), fcol('fo', 'Lain'), { h: 'Total fin', w: 56 }, { h: 'FIN%', w: 44 }, { h: 'Fin/hari', w: 52 }]),
      wk.slice().reverse().map((r) => [r.week + (r.partial ? ' *' : ''), X.dlabel(r.start) + ' - ' + X.dlabel(r.end), F.int(r.days), F.jt(r.sales), F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt1(r.fin_day)]), { rh: 15 });

    /* 3. Payment method & BU */
    header('Payment method & per BU');
    sec(M, 72, 'Payment method', 'porsi = nilai / sales');
    y = table(M, 80, fit([{ h: 'Payment method', w: 160, align: 'left' }, { h: 'MTD', w: 64 }, { h: 'Nota', w: 50 }, { h: 'Porsi', w: 50 }, { h: 'Porsi bln lalu', w: 66 }, { h: 'd porsi', w: 54 }, { h: 'MoM', w: 54 }, { h: 'WoW (WTD)', w: 60 }, { h: 'Hari review', w: 60 }, { h: 'Porsi hari', w: 56 }]),
      pm.map((r) => [r.label, F.jt(r.mtd), F.int(r.trx), F.pct(r.share), F.pct(r.share_lm), { t: F.pp(r.share_chg), c: sg(r.share_chg) }, { t: F.spct(r.mom), c: sg(r.mom) }, { t: F.spct(r.wow), c: sg(r.wow) }, F.jt(r.day), F.pct(r.day_share)]), { rh: 15 });
    sec(M, y + 24, 'Review per BU', 'Erafone gabungan semua format Erafone | iBox + iBox APP | Samsung = Nasa');
    const buRows = bu.slice().sort((a, b) => b.sales - a.sales).map((r) => [{ t: r.bu, bold: true }, F.int(r.active) + '/' + F.int(r.n_sites), F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt(r.sales), F.pct0(r.contr_sales), { t: F.spct(r.mom_sales), c: sg(r.mom_sales) }, { t: F.spct(r.mom_fin), c: sg(r.mom_fin) }, { t: F.spct(r.wow_fin), c: sg(r.wow_fin) }]);
    table(M, y + 32, fit([{ h: 'BU', w: 70, align: 'left' }, { h: 'Store', w: 44 }, fcol('hci', 'HCI'), fcol('ind', 'IND'), fcol('kdv', 'KDV'), fcol('akl', 'AKL'), fcol('spl', 'SPL'), fcol('fo', 'Lain'), { h: 'Financing', w: 56 }, { h: 'FIN%', w: 44 }, { h: 'Sales', w: 60 }, { h: 'Kontr.', w: 42 }, { h: 'Sales MoM', w: 52 }, { h: 'Fin MoM', w: 50 }, { h: 'Fin WoW', w: 50 }]), buRows, { rh: 16 });

    /* 4. TSH */
    const ts = tsh.slice().sort((a, b) => b.fin - a.fin);
    header('Scorecard per TSH', Math.max(595, 130 + ts.length * 20 + 40));
    sec(M, 72, 'Scorecard per TSH', 'store = aktif / total | tanpa fin = store aktif belum ada financing');
    table(M, 80, fit([{ h: 'TSH', w: 120, align: 'left' }, { h: 'Store', w: 40 }, { h: 'Tnp fin', w: 38 }, fcol('hci', 'HCI', 44), fcol('ind', 'IND', 44), fcol('kdv', 'KDV', 44), fcol('akl', 'AKL', 44), fcol('spl', 'SPL', 44), fcol('fo', 'Lain', 40), { h: 'Total fin', w: 52 }, { h: 'FIN%', w: 40 }, { h: 'Sales', w: 56 }, { h: 'Kontr.', w: 40 }, { h: 'Fin MoM', w: 48 }, { h: 'Fin WoW', w: 48 }]),
      ts.map((r) => [{ t: r.tsh, bold: true }, F.int(r.active) + '/' + F.int(r.n_sites), { t: F.int(r.nofin), c: r.nofin ? C.bad : C.mute }, F.jt(r.f_hci), F.jt(r.f_ind), F.jt(r.f_kdv), F.jt(r.f_akl), F.jt(r.f_spl), F.jt(r.f_fo), { t: F.jt(r.fin), bold: true }, F.pct(r.fin_pct), F.jt(r.sales), F.pct0(r.contr_fin), { t: F.spct(r.mom_fin), c: sg(r.mom_fin) }, { t: F.spct(r.wow_fin), c: sg(r.wow_fin) }]), { rh: 20, size: 8 });

    /* 5. Per store (dikelompokkan per TSH) */
    const grp = []; ts.forEach((t) => { const g = site.filter((s) => s.tsh === t.tsh).sort((a, b) => b.fin - a.fin); if (!g.length) return; grp.push({ __sep: 'TSH ' + t.tsh + '  (' + g.length + ' store)  |  financing ' + F.jt(t.fin) + ' jt  |  FIN% ' + F.pct(t.fin_pct) }); g.forEach((s) => grp.push(s)); });
    const srh = 12;
    header('Per store - financing', Math.max(595, 120 + grp.length * srh + 40));
    sec(M, 72, 'Financing per store MTD', 'dikelompokkan per TSH, urut financing terbesar');
    table(M, 80, fit([{ h: 'Store', w: 190, align: 'left' }, fcol('hci', 'HCI', 42), fcol('ind', 'IND', 42), fcol('kdv', 'KDV', 42), fcol('akl', 'AKL', 42), fcol('spl', 'SPL', 42), fcol('fo', 'Lain', 38), { h: 'Fin', w: 46 }, { h: 'Qty', w: 32 }, { h: 'FIN%', w: 38 }, { h: 'Sales', w: 52 }, { h: 'Bln lalu', w: 48 }, { h: 'MoM', w: 46 }, { h: P.w1_lab, w: 42 }, { h: 'WoW', w: 44 }]),
      grp.map((s) => (s.__sep ? s : [s.name, F.jt(s.f_hci), F.jt(s.f_ind), F.jt(s.f_kdv), F.jt(s.f_akl), F.jt(s.f_spl), F.jt(s.f_fo), { t: F.jt(s.fin), bold: true }, F.int(s.fin_trx), F.pct0(s.fin_pct), F.jt(s.sales), F.jt(s.fin_lm), { t: F.spct(s.mom_fin), c: sg(s.mom_fin) }, F.jt(s.w1_fin), { t: F.spct(s.wow_fin), c: sg(s.wow_fin) }])), { rh: srh, hh: 16, size: 6.8, hsize: 6.8 });

    /* 6. Payment method per store */
    header('Per store - payment method', Math.max(595, 120 + grp.length * srh + 40));
    sec(M, 72, 'Kontribusi payment method per store', '% dari sales MTD');
    table(M, 80, fit([{ h: 'Store', w: 200, align: 'left' }, { h: 'Sales', w: 56 }, { h: 'Tunai', w: 44 }, { h: 'Debit', w: 44 }, { h: 'QRIS', w: 44 }, { h: 'Cicilan 0%', w: 50 }, { h: 'KK reg', w: 44 }, { h: 'Financing', w: 50 }, { h: 'Trf/VA', w: 44 }, { h: 'Voucher', w: 44 }, { h: 'Trade-in', w: 44 }, { h: 'Click&pick', w: 50 }, { h: 'Nota', w: 40 }]),
      grp.map((s) => (s.__sep ? s : [s.name, F.jt(s.sales), F.pct0(s.s_cash), F.pct0(s.s_debit), F.pct0(s.s_qris), F.pct0(s.s_cc0), F.pct0(s.s_ccr), { t: F.pct0(s.s_fin), bold: true, c: C.or }, F.pct0(s.s_va), F.pct0(s.s_vch), F.pct0(s.s_ti), F.pct0(s.s_onl), F.int(s.nota)])), { rh: srh, hh: 16, size: 6.8, hsize: 6.8 });

    return D.bytes();
  }

  function buildFin(fk) {
    const P0 = rows('period'), K0 = rows('kpi'), fin = rows('byfin'), day = rows('byday'), site = rows('bysite'), wc = rows('wkcmp') || [];
    if (!P0 || !P0[0] || !K0 || !K0[0] || !fin || !day || !site) return null;
    const P = P0[0], K = K0[0], p = X.P();
    const FL = (X.FIN.find((f) => f[0] === fk) || [fk, fk])[1], FCOLR = FC[fk] || C.navy;
    const R = fin.find((r) => r.key === fk) || {};
    const scope = [p.terr, p.lob && 'LOB ' + p.lob, p.tsh && 'TSH ' + p.tsh, p.bu].filter(Boolean).join(' | ') || 'Semua territory';
    const D = Doc(), W = D.W, M = 28, CW = W - 2 * M; let pg = 0;
    function header(title, h) {
      D.page(h, title); pg++; const H = D.H; D.rect(0, 0, W, 50, C.navy); D.rect(0, 50, W, 4, FCOLR);
      D.text(M, 24, 'Review Financing ' + FL, { size: 16, bold: true, color: '#ffffff' });
      D.text(M, 40, scope + ' | Review ' + P.cut_label + ' | MTD ' + P.month_label + ' | Data s/d ' + X.dlabel(P.max), { size: 8.5, color: '#cfd6e8' });
      D.text(W - M, 30, '##. ' + title, { size: 13, bold: true, color: '#ffffff', align: 'right' });
      D.line(M, H - 23, W - M, H - 23, C.line, 0.5);
      D.text(M, H - 11, 'Laporan khusus ' + FL + ': hanya menampilkan angka ' + FL + '. Angka dalam juta rupiah. Penetrasi = ' + FL + ' / sales store. ' + P.w1_lab + ' = estimasi 7 hari dari run-rate.', { size: 6.8, color: C.mute, max: CW - 60 });
      D.text(W - M, H - 11, 'Halaman ##', { size: 7, color: C.mute, align: 'right' });
    }
    const sec = (x, y, s, sub) => { D.text(x, y, s, { size: 10.5, bold: true, color: C.navy }); if (sub) D.text(x + D.width(s, 10.5, true) + 8, y, sub, { size: 7.3, color: C.mute, max: CW - D.width(s, 10.5, true) - 10 }); };
    function table(x, y, cols, rs, o) {
      o = o || {}; const rh = o.rh || 16, hh = o.hh || 19, ws = sum(cols, (c) => c.w), fs = o.size || 7.8;
      D.rect(x, y, ws, hh, '#e8ecf5'); let cx = x;
      cols.forEach((c) => { D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, y + hh / 2 + 3, c.h, { size: o.hsize || 7.2, bold: true, color: c.hc || C.mute, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
      let yy = y + hh;
      rs.forEach((r, ri) => {
        if (r.__sep) { D.rect(x, yy, ws, rh, '#dfe5f2'); D.text(x + 5, yy + rh / 2 + 3, r.__sep, { size: fs, bold: true, color: C.navy, max: ws - 10 }); yy += rh; return; }
        const tot = r.__tot; if (tot) D.rect(x, yy, ws, rh, '#eef1f7'); else if (ri % 2) D.rect(x, yy, ws, rh, '#fafbfd');
        cx = x; cols.forEach((c, ci) => { let v = r[ci]; if (v == null) v = '-'; const cell = typeof v === 'object' ? v : { t: v };
          D.text(c.align === 'left' ? cx + 5 : cx + c.w - 5, yy + rh / 2 + 3, cell.t, { size: fs, bold: tot || cell.bold, color: cell.c || C.fg, align: c.align === 'left' ? null : 'right', max: c.w - 6 }); cx += c.w; });
        D.line(x, yy + rh, x + ws, yy + rh, C.line, 0.4); yy += rh;
      });
      return yy;
    }
    const fit = (cols, width) => { cols[0].w += (width || CW) - sum(cols, (c) => c.w); return cols; };
    function concl(y, items, title) {
      const lines = items.map(([t, c]) => [D.wrap(t, CW - 40, 8.4), c]);
      const h = 26 + sum(lines, (l) => l[0].length * 11 + 4) + 4;
      D.rect(M, y, CW, h, '#f6f8fc', C.line, 0.6); D.rect(M, y, 4, h, FCOLR);
      D.text(M + 14, y + 16, title || 'Kesimpulan', { size: 9.5, bold: true, color: C.navy });
      let yy = y + 31;
      lines.forEach(([ls, c]) => { D.rect(M + 14, yy - 6, 5, 5, c || C.navy); ls.forEach((ln, i) => D.text(M + 26, yy + i * 11, ln, { size: 8.4 })); yy += ls.length * 11 + 4; });
      return y + h;
    }
    const estH = (items) => 30 + sum(items, ([t]) => D.wrap(t, CW - 40, 8.4).length * 11 + 4);
    const pen = (v, s) => (s ? v / s : null);
    const chg = (a, b) => (b ? a / b - 1 : null);

    const st = site.filter((s) => s.sales > 0).map((s) => ({
      name: s.name, site: s.site, tsh: s.tsh, sales: s.sales, v: s['f_' + fk] || 0, q: s['q_' + fk] || 0, lm: s['lm_' + fk], sales_lm: s.sales_lm,
      w2: s['w2_' + fk] || 0, w1: s['w1_' + fk] || 0, day: s['day_' + fk] || 0, day_sales: s.day_sales
    })).map((o) => Object.assign(o, { pen: pen(o.v, o.sales), pen_lm: o.lm != null ? pen(o.lm, o.sales_lm) : null, mom: o.lm != null ? chg(o.v, o.lm) : null, wow: chg(o.w1, o.w2) }));
    const withF = st.filter((o) => o.v > 0), noF = st.filter((o) => !o.v);
    const totSales = sum(st, (o) => o.sales), totLmSales = sum(st, (o) => o.sales_lm || 0);
    const penM = pen(R.mtd, totSales), penL = R.lm != null ? pen(R.lm, totLmSales) : null;
    const T = new Map(); st.forEach((o) => { const t = T.get(o.tsh) || { tsh: o.tsh, n: 0, nf: 0, sales: 0, v: 0, q: 0, lm: 0, sl: 0, w1: 0, w2: 0, day: 0 }; t.n++; if (o.v) t.nf++; t.sales += o.sales; t.v += o.v; t.q += o.q; t.lm += o.lm || 0; t.sl += o.sales_lm || 0; t.w1 += o.w1; t.w2 += o.w2; t.day += o.day; T.set(o.tsh, t); });
    const tl = byDesc([...T.values()].map((t) => Object.assign(t, { pen: pen(t.v, t.sales), mom: P.lmOk ? chg(t.v, t.lm) : null, wow: chg(t.w1, t.w2), penl: P.lmOk ? pen(t.lm, t.sl) : null })), (t) => t.v);

    /* 1. Ringkasan */
    header('Ringkasan ' + FL);
    const kp = [
      [FL + ' MTD', F.rp(R.mtd), 'vs bln lalu ' + F.spct(R.mom) + ' (' + F.rp(R.lm) + ')', sg(R.mom)],
      ['QTY MTD', F.int(R.trx) + ' trx', 'rata-rata ' + F.rp(R.ticket) + ' / trx', C.mute],
      ['PENETRASI (% SALES)', F.pct(penM), 'bln lalu ' + F.pct(penL) + ' (' + F.pp(penM != null && penL != null ? penM - penL : null) + ')', sg(penM - penL)],
      ['STORE ADA ' + FL.toUpperCase(), withF.length + ' / ' + st.length, noF.length + ' store ada sales belum ada ' + FL, noF.length ? C.bad : C.ok],
      [P.cut_label.toUpperCase(), F.rp(R.day), F.int(R.day_trx) + ' trx | vs ' + P.lw_label + ' ' + F.spct(chg(R.day, R.day_lw)), sg(chg(R.day, R.day_lw))],
      [P.w2 + ' (PENUH)', F.rp(R.w2), F.int(R.q_w2) + ' trx', C.mute],
      [P.w1_lab.toUpperCase(), F.rp(R.w1), 'vs ' + P.w2 + ' ' + F.spct(R.wow), sg(R.wow)],
      ['PROYEKSI AKHIR BULAN', F.rp(R.mtd / P.day * P.dim), 'run-rate ' + P.day + ' hari', C.mute]];
    const kw = (CW - 3 * 10) / 4;
    kp.forEach((k, i) => { const x = M + (i % 4) * (kw + 10), y = 66 + Math.floor(i / 4) * 62; D.rect(x, y, kw, 54, '#ffffff', C.line, 0.6); D.rect(x, y, kw, 4, FCOLR);
      D.text(x + 10, y + 18, k[0], { size: 6.8, bold: true, color: C.mute, max: kw - 20 }); D.text(x + 10, y + 36, k[1], { size: 15, bold: true, max: kw - 20 }); D.text(x + 10, y + 48, k[2], { size: 7, color: k[3], max: kw - 20 }); });
    const dAct = day.filter((d) => d.sales > 0), hiD = byDesc(dAct, (d) => d['f_' + fk])[0], zeroDays = dAct.filter((d) => !d['f_' + fk]);
    const ins = [];
    ins.push([FL + ' MTD ' + F.rp(R.mtd) + ' dari ' + F.int(R.trx) + ' transaksi (' + F.spct(R.mom) + ' vs ' + P.pm_label + ' periode sama).', sg(R.mom)]);
    ins.push(['Penetrasi ' + FL + ' ' + F.pct(penM) + ' dari sales store (bulan lalu ' + F.pct(penL) + ').', sg(penM - penL)]);
    ins.push([P.w1_lab + ' ' + F.rp(R.w1) + ' vs ' + P.w2 + ' ' + F.rp(R.w2) + ' (' + F.spct(R.wow) + ').', sg(R.wow)]);
    if (hiD) ins.push(['Hari terbaik bulan ini ' + hiD.label + ' ' + F.rp(hiD['f_' + fk]) + '.' + (zeroDays.length ? ' Hari tanpa transaksi ' + FL + ': ' + zeroDays.map((d) => +d.date.slice(8)).join(', ') + '.' : ''), zeroDays.length ? C.bad : C.navy]);
    if (tl.length > 1) ins.push(['TSH ' + FL + ' terbesar ' + tl[0].tsh + ' ' + F.rp(tl[0].v) + '; penetrasi tertinggi ' + byDesc(tl, (t) => t.pen)[0].tsh + ' (' + F.pct(byDesc(tl, (t) => t.pen)[0].pen) + ').', C.navy]);
    if (noF.length) ins.push([noF.length + ' store ada sales tapi belum ada transaksi ' + FL + ', terbesar: ' + byDesc(noF, (o) => o.sales).slice(0, 3).map((o) => o.name + ' (sales ' + F.jt(o.sales) + ' jt)').join(', ') + '.', C.bad]);
    let yy = concl(196, ins, 'Kesimpulan ' + FL);
    if (yy + 170 < D.H - 30) {
      const y0 = yy + 12, h0 = Math.min(220, D.H - 40 - y0);
      D.rect(M, y0, CW, h0, '#ffffff', C.line, 0.6); D.text(M + 10, y0 + 16, FL + ' per hari (juta)', { size: 9, bold: true, color: C.navy }); D.text(M + 10, y0 + 27, 'bar = value ' + FL + ' | garis = penetrasi % sales', { size: 6.8, color: C.mute });
      const bx = M + 14, by = y0 + 36, bw = CW - 28, bh = h0 - 56, mx = Math.max(1, ...day.map((d) => d['f_' + fk] || 0)) * 1.15, pmx = Math.max(0.02, ...day.map((d) => pen(d['f_' + fk] || 0, d.sales) || 0)) * 1.25, sw = bw / day.length;
      D.line(bx, by + bh, bx + bw, by + bh, C.line, 0.5);
      day.forEach((d, i) => { const v = d['f_' + fk] || 0, h1 = v / mx * bh, x = bx + i * sw + sw * 0.15; D.rect(x, by + bh - h1, sw * 0.7, h1, FCOLR);
        if (v && sw > 18) D.text(x + sw * 0.35, by + bh - h1 - 3, F.jt(v), { size: 5.8, color: C.mute, align: 'center' });
        if (i % 2 === 0 || day.length < 16) D.text(bx + i * sw + sw / 2, by + bh + 9, String(+d.date.slice(8)), { size: 6.2, color: C.mute, align: 'center' }); });
      D.path(day.filter((d) => d.sales > 0).map((d) => [bx + day.indexOf(d) * sw + sw / 2, by + bh - (pen(d['f_' + fk] || 0, d.sales) || 0) / pmx * bh]), C.navy, 1.1);
    }

    /* 2. Harian & mingguan */
    const wk = wc.filter((r) => r.dim === 'fin' && r.key === fk).sort((a, b) => (a.mon < b.mon ? -1 : 1));
    const wItems = [];
    if (wk.length > 1) { const a = wk[wk.length - 1], b = wk[wk.length - 2]; wItems.push(['Per minggu: ' + wk.map((w) => w.week + (w.current ? ' est.' : '') + ' ' + F.jt(w.est) + ' jt').join(', ') + '. ' + a.week + (a.current ? ' est.' : '') + ' vs ' + b.week + ' ' + F.spct(chg(a.est, b.est)) + '.', sg(chg(a.est, b.est))]); }
    const upT = byDesc(tl.filter((t) => ok(t.wow)), (t) => t.wow);
    if (upT.length > 1) wItems.push(['TSH ' + P.w1_lab + ' vs ' + P.w2 + ': naik terbesar ' + upT[0].tsh + ' ' + F.spct(upT[0].wow) + ', turun terbesar ' + upT[upT.length - 1].tsh + ' ' + F.spct(upT[upT.length - 1].wow) + '.', C.navy]);
    const sUp = byDesc(st.filter((o) => o.w1 || o.w2), (o) => o.w1 - o.w2);
    if (sUp.length) wItems.push(['Store naik terbesar: ' + (sUp.slice(0, 3).filter((o) => o.w1 > o.w2).map((o) => o.name + ' +' + F.jt(o.w1 - o.w2)).join(', ') || '-') + '; turun terbesar: ' + (sUp.slice(-3).reverse().filter((o) => o.w1 < o.w2).map((o) => o.name + ' ' + F.jt(o.w1 - o.w2)).join(', ') || '-') + ' (juta).', C.mute]);
    header('Harian & mingguan', Math.max(595, 70 + estH(wItems) + 40 + (wk.length + 1) * 15 + 50 + (day.length + 2) * 13 + 40));
    yy = concl(66, wItems, 'Kesimpulan mingguan ' + FL);
    if (wk.length) {
      sec(M, yy + 22, FL + ' per minggu', 'minggu berjalan diestimasi 7 hari');
      let prev = null;
      yy = table(M, yy + 30, fit([{ h: 'Minggu', w: 160, align: 'left' }, { h: 'Aktual', w: 90 }, { h: 'Value (est.)', w: 100 }, { h: 'Qty (est.)', w: 90 }, { h: 'vs mg lalu', w: 90 }, { h: 'Penetrasi', w: 90 }]),
        wk.map((w) => { const c = prev != null ? chg(w.est, prev) : null; prev = w.est; return [{ t: w.week + (w.current ? ' (berjalan, ' + w.days + ' hari)' : '') + '  ' + X.dlabel(w.start) + ' - ' + X.dlabel(w.end), bold: true }, F.jt(w.fin), { t: F.jt(w.est), bold: true }, F.int(w.est_trx), { t: F.spct(c), c: sg(c) }, F.pct(pen(w.fin, w.sales))]; }), { rh: 15 });
    }
    sec(M, yy + 22, FL + ' per hari', 'bulan review');
    table(M, yy + 30, fit([{ h: 'Tanggal', w: 160, align: 'left' }, { h: 'Value', w: 100 }, { h: 'Qty', w: 90 }, { h: 'Penetrasi', w: 100 }, { h: 'Sales store', w: 110 }]),
      day.slice().reverse().map((d) => [{ t: d.label, bold: d.is_cut }, { t: F.jt(d['f_' + fk]), bold: true }, F.int(d['q_' + fk]), F.pct(pen(d['f_' + fk] || 0, d.sales)), F.jt(d.sales)]).concat([Object.assign([{ t: 'Total MTD' }, F.jt(R.mtd), F.int(R.trx), F.pct(penM), F.jt(totSales)], { __tot: 1 })]), { rh: 13, size: 7.4 });

    /* 3. Per TSH */
    const tItems = [];
    if (tl.length) tItems.push(['TSH dengan ' + FL + ' terbesar: ' + tl.slice(0, 3).map((t) => t.tsh + ' ' + F.jt(t.v) + ' jt').join(', ') + '.', C.navy]);
    const tm = byDesc(tl.filter((t) => ok(t.mom) && t.lm > 0), (t) => t.mom); if (tm.length > 1) tItems.push(['MoM terbaik ' + tm[0].tsh + ' ' + F.spct(tm[0].mom) + '; terlemah ' + tm[tm.length - 1].tsh + ' ' + F.spct(tm[tm.length - 1].mom) + '.', C.navy]);
    const tg = byDesc(tl, (t) => t.n - t.nf); if (tg.length && tg[0].n - tg[0].nf > 0) tItems.push(['Store belum ada ' + FL + ' terbanyak: ' + tg.slice(0, 3).filter((t) => t.n - t.nf > 0).map((t) => t.tsh + ' (' + (t.n - t.nf) + ' store)').join(', ') + '.', C.bad]);
    if (tl.length === 1) tItems.push(['Laporan difilter ke satu TSH. Pilih "Semua TSH" di dashboard untuk membandingkan antar TSH.', C.mute]);
    header('Per TSH', Math.max(595, 70 + estH(tItems) + 40 + (tl.length + 2) * 17 + 40));
    yy = concl(66, tItems, 'Kesimpulan per TSH');
    sec(M, yy + 22, FL + ' per TSH', 'store = store ada ' + FL + ' / store ada sales');
    table(M, yy + 30, fit([{ h: 'TSH', w: 150, align: 'left' }, { h: 'Store', w: 50 }, { h: 'Value', w: 60 }, { h: 'Qty', w: 44 }, { h: 'Penetrasi', w: 54 }, { h: 'Pen. bln lalu', w: 60 }, { h: 'Bln lalu', w: 56 }, { h: 'MoM', w: 52 }, { h: P.w2, w: 52 }, { h: P.w1_lab, w: 58 }, { h: 'WoW', w: 50 }, { h: 'Hari review', w: 56 }]),
      tl.map((t) => [{ t: t.tsh, bold: true }, t.nf + '/' + t.n, { t: F.jt(t.v), bold: true }, F.int(t.q), F.pct(t.pen), F.pct(t.penl), F.jt(t.lm), { t: F.spct(t.mom), c: sg(t.mom) }, F.jt(t.w2), F.jt(t.w1), { t: F.spct(t.wow), c: sg(t.wow) }, F.jt(t.day)])
        .concat([Object.assign([{ t: 'Total' }, withF.length + '/' + st.length, F.jt(R.mtd), F.int(R.trx), F.pct(penM), F.pct(penL), F.jt(R.lm), { t: F.spct(R.mom), c: sg(R.mom) }, F.jt(R.w2), F.jt(R.w1), { t: F.spct(R.wow), c: sg(R.wow) }, F.jt(R.day)], { __tot: 1 })]), { rh: 17 });

    /* 4. Per store */
    const grp = []; tl.forEach((t) => { const g = byDesc(st.filter((o) => o.tsh === t.tsh), (o) => o.v); grp.push({ __sep: 'TSH ' + t.tsh + '  |  ' + t.nf + '/' + t.n + ' store ada ' + FL + '  |  ' + F.jt(t.v) + ' jt  |  penetrasi ' + F.pct(t.pen) }); g.forEach((o) => grp.push(o)); });
    const sItems = [];
    if (withF.length) { const b = byDesc(withF, (o) => o.v)[0]; sItems.push(['Store ' + FL + ' terbesar ' + b.name + ' (' + b.tsh + ') ' + F.rp(b.v) + ', ' + F.int(b.q) + ' trx.', C.navy]); }
    const mo = byDesc(st.filter((o) => ok(o.mom) && o.lm >= 10e6), (o) => o.mom); if (mo.length > 1) sItems.push(['MoM terbaik ' + mo[0].name + ' ' + F.spct(mo[0].mom) + '; terlemah ' + mo[mo.length - 1].name + ' ' + F.spct(mo[mo.length - 1].mom) + '.', C.navy]);
    sItems.push([withF.length + ' dari ' + st.length + ' store ada transaksi ' + FL + '; ' + st.filter((o) => ok(o.mom) && o.mom < 0).length + ' store turun vs bulan lalu.', C.mute]);
    const srh = 12;
    header('Per store', Math.max(595, 70 + estH(sItems) + 40 + grp.length * srh + 50));
    yy = concl(66, sItems, 'Kesimpulan per store');
    sec(M, yy + 22, FL + ' per store MTD', 'dikelompokkan per TSH, urut value terbesar | "-" = belum ada transaksi');
    table(M, yy + 30, fit([{ h: 'Store', w: 200, align: 'left' }, { h: 'Value', w: 54 }, { h: 'Qty', w: 38 }, { h: 'Penetrasi', w: 50 }, { h: 'Sales', w: 56 }, { h: 'Bln lalu', w: 52 }, { h: 'MoM', w: 48 }, { h: P.w2, w: 48 }, { h: P.w1_lab, w: 54 }, { h: 'WoW', w: 46 }, { h: 'Hari review', w: 52 }]),
      grp.map((o) => (o.__sep ? o : [o.name, { t: F.jt(o.v), bold: true, c: o.v ? C.fg : C.bad }, F.int(o.q), F.pct(o.pen), F.jt(o.sales), F.jt(o.lm), { t: F.spct(o.mom), c: sg(o.mom) }, F.jt(o.w2), F.jt(o.w1), { t: F.spct(o.wow), c: sg(o.wow) }, F.jt(o.day)])), { rh: srh, hh: 16, size: 6.8, hsize: 6.8 });

    /* 5. Sorotan */
    const L = [
      ['Top 10 ' + FL + ' MTD', byDesc(withF, (o) => o.v).slice(0, 10).map((o) => [o.name, F.jt(o.v) + ' jt | ' + F.int(o.q) + ' trx', C.fg])],
      ['Tumbuh tertinggi (MoM)', byDesc(st.filter((o) => ok(o.mom) && o.lm >= 10e6), (o) => o.mom).slice(0, 10).map((o) => [o.name, F.spct(o.mom), sg(o.mom)])],
      ['Turun terdalam (MoM)', byDesc(st.filter((o) => ok(o.mom) && o.lm >= 10e6), (o) => -o.mom).slice(0, 10).map((o) => [o.name, F.spct(o.mom), sg(o.mom)])],
      ['Ada sales, belum ada ' + FL, byDesc(noF, (o) => o.sales).slice(0, 10).map((o) => [o.name, 'sales ' + F.jt(o.sales) + ' jt', C.fg])],
      ['Penetrasi terendah (sales >= 300 jt)', byDesc(st.filter((o) => o.sales >= 300e6), (o) => -(o.pen || 0)).slice(0, 10).map((o) => [o.name, F.pct(o.pen), C.fg])],
      ['Naik terbesar ' + P.w1_lab + ' vs ' + P.w2, byDesc(st.filter((o) => o.w1 > o.w2), (o) => o.w1 - o.w2).slice(0, 10).map((o) => [o.name, '+' + F.jt(o.w1 - o.w2) + ' jt', C.ok])]];
    const oItems = [];
    oItems.push(['Peluang terbesar: ' + noF.length + ' store ada sales tapi belum ada ' + FL + ', dan ' + st.filter((o) => o.sales >= 300e6 && (o.pen || 0) < (penM || 0)).length + ' store besar dengan penetrasi di bawah rata-rata ' + F.pct(penM) + '.', C.navy]);
    if (withF.length) oItems.push(['10 store teratas menyumbang ' + F.pct0(pen(sum(byDesc(withF, (o) => o.v).slice(0, 10), (o) => o.v), R.mtd)) + ' dari total ' + FL + ' MTD.', C.navy]);
    header('Sorotan ' + FL, 655);
    yy = concl(66, oItems, 'Kesimpulan sorotan');
    const gw = (CW - 2 * 12) / 3;
    L.forEach(([tl2, ls], i) => {
      const x = M + (i % 3) * (gw + 12), y = yy + 14 + Math.floor(i / 3) * 196;
      D.rect(x, y, gw, 186, '#ffffff', C.line, 0.6); D.rect(x, y, gw, 3, FCOLR); D.text(x + 10, y + 17, tl2, { size: 8.6, bold: true, color: C.navy, max: gw - 20 });
      if (!ls.length) D.text(x + 10, y + 34, 'Tidak ada store di kategori ini.', { size: 7.6, color: C.mute });
      ls.forEach(([n, v, c], j) => { const ly = y + 34 + j * 15; D.text(x + 10, ly, String(j + 1), { size: 7, color: C.mute }); const vw = D.width(v, 7.4, true); D.text(x + gw - 10, ly, v, { size: 7.4, bold: true, color: c, align: 'right' }); D.text(x + 24, ly, n, { size: 7.4, max: gw - 44 - vw }); if (j < ls.length - 1) D.line(x + 10, ly + 5, x + gw - 10, ly + 5, C.grid, 0.4); });
    });
    return D.bytes();
  }

  const b = document.getElementById('fx-pdf');
  if (!b) return;
  const msg = (k) => document.querySelectorAll('[data-pdfmsg]').forEach((m) => { m.hidden = m.getAttribute('data-pdfmsg') !== k; });
  let dl = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then((x) => { dl = x; }).catch(() => {}); } catch (e) {}
  b.addEventListener('click', async () => {
    if (b.classList.contains('busy')) return; msg('');
    let bytes = null;
    const fsel = document.getElementById('fx-pdffin'); const fk = fsel ? fsel.value : '';
    try { bytes = fk ? buildFin(fk) : build(); } catch (e) { console.error(e); msg('err'); return; }
    if (!bytes) { msg('wait'); return; }
    const p = X.P(), P = dash.data('period').data[0];
    const fname = (fk ? 'Review_' + ((X.FIN.find((f) => f[0] === fk) || [fk, fk])[1]).replace(/\s+/g, '_') + '_' : 'Sales_Financing_') + ([p.terr, p.tsh, p.bu].filter(Boolean).join('_') || 'Semua').replace(/\s+/g, '_') + '_' + (P ? P.cut : 'report') + '.pdf';
    if (!dl) { let opened = null; try { const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); opened = window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000); } catch (e) {} if (!opened) msg('fb'); return; }
    b.classList.add('busy');
    try { await dl.save({ filename: fname, data: bytes }); }
    catch (e) { const c = e && e.code; if (c !== 'declined' && c !== 'rate_limited') msg(c === 'unavailable' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed' ? 'fb' : 'err'); }
    finally { b.classList.remove('busy'); }
  });
})();
