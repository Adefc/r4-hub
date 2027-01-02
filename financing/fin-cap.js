(() => {
  // Capture HD: gambar PNG tajam (3x) dari seluruh tabel (semua baris & kolom), dengan judul + filter, untuk dibagikan ke WhatsApp
  // Diadaptasi dari dashboard Operator (op-cap.js) untuk dashboard Financing: tombol .fx-cbtn di setiap .fx-fbar, tabel = tabel di .fx-scroll sesudahnya.
  const box = () => document.getElementById('fx-cap');
  const cap = { blob: null, url: '', name: '', file: null };
  let dl = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then((x) => { dl = x; }).catch(() => {}); } catch (e) { /* tanpa downloads */ }

  const rgba = (c) => {
    if (!c) return null; let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); const a = p.length > 3 ? p[3] : 1; return a <= 0 ? null : 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
    m = c.match(/^color\(srgb\s+([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); const a = p.length > 3 ? p[3] : 1; return a <= 0 ? null : 'rgba(' + Math.round(p[0] * 255) + ',' + Math.round(p[1] * 255) + ',' + Math.round(p[2] * 255) + ',' + a + ')'; }
    return c === 'transparent' ? null : c;
  };
  const fontOf = (cs, px) => (cs.fontStyle === 'italic' ? 'italic ' : '') + cs.fontWeight + ' ' + (px || cs.fontSize) + ' ' + cs.fontFamily;
  const solidBg = (el) => { for (let p = el; p; p = p.parentElement) { const b = rgba(getComputedStyle(p).backgroundColor); if (b && !/,\s*0?\.\d+\)$/.test(b)) return b; } return '#161a24'; };

  const HINT = /\s*(?:·\s*)?\(?klik[^·)]*\)?/gi;
  function readTable(t) {
    const rows = []; const ctx = document.createElement('canvas').getContext('2d');
    const measure = (font, s) => { ctx.font = font; return ctx.measureText(s).width; };
    Array.from(t.rows).forEach((tr) => {
      if (tr.hidden || getComputedStyle(tr).display === 'none') return;
      const cells = [];
      Array.from(tr.cells).forEach((td) => {
        const cs = getComputedStyle(td); if (cs.display === 'none') return;
        const run = (el, text) => { const s = getComputedStyle(el); const op = parseFloat(s.opacity); return { t: text, font: fontOf(s), color: rgba(s.color) || '#fff', alpha: isNaN(op) ? 1 : op, size: parseFloat(s.fontSize) }; };
        // satu baris per blok; antar elemen inline diberi spasi; teks petunjuk "klik untuk ..." dibuang
        const lines = []; let line = [];
        const push = (r) => { r.t = r.t.replace(HINT, '').replace(/\s*·\s*$/, ''); if (!r.t.trim()) return;
          const prev = line[line.length - 1]; if (prev && !/\s$/.test(prev.t) && !/^\s/.test(r.t)) r.t = ' ' + r.t; line.push(r); };
        const brk = () => { if (line.length) { line[0].t = line[0].t.replace(/^\s+/, ''); line[line.length - 1].t = line[line.length - 1].t.replace(/\s+$/, ''); lines.push(line); } line = []; };
        td.childNodes.forEach((n) => {
          if (n.nodeType === 3) { const x = n.textContent.replace(/\s+/g, ' '); if (x.trim()) push(run(td, x)); return; }
          if (n.nodeType !== 1) return; const ns = getComputedStyle(n); if (ns.display === 'none' || n.hidden) return;
          const x = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (!x) return;
          const block = /^(block|flex|grid|list-item|table)$/.test(ns.display) || n.tagName === 'BR';
          if (block) brk(); push(run(n, x)); if (block) brk();
        });
        brk();
        lines.forEach((ln) => ln.forEach((r) => { r.w = measure(r.font, r.t); }));
        const bd = (side) => { const w = parseFloat(cs['border' + side + 'Width']); const c = rgba(cs['border' + side + 'Color']); return w > 0 && c && cs['border' + side + 'Style'] !== 'none' ? { w, c } : null; };
        cells.push({ lines, span: td.colSpan || 1, rspan: Math.max(1, td.rowSpan || 1), align: cs.textAlign === 'center' ? 'center' : (cs.textAlign === 'left' || cs.textAlign === 'start') ? 'left' : 'right',
          bg: rgba(cs.backgroundColor), pl: parseFloat(cs.paddingLeft) || 8, pr: parseFloat(cs.paddingRight) || 8, pt: parseFloat(cs.paddingTop) || 8, pb: parseFloat(cs.paddingBottom) || 8,
          lh: Math.max(...lines.map((ln) => Math.max(12, ...ln.map((r) => r.size))), 12) * 1.32,
          bt: bd('Top'), bb: bd('Bottom'), bl: bd('Left'), br: bd('Right') });
      });
      rows.push({ cells, bg: rgba(getComputedStyle(tr).backgroundColor) });
    });
    return rows;
  }

  function layout(rows) {
    // posisi kolom dengan memperhitungkan rowspan & colspan (sel dari baris atas yang menjorok ke bawah)
    const occ = rows.map(() => []);
    rows.forEach((r, i) => { let k = 0; r.cells.forEach((c) => {
      while (occ[i][k]) k++; c.col = k; c.row = i; c.rspan = Math.min(c.rspan, rows.length - i);
      for (let a = 0; a < c.rspan; a++) for (let b = 0; b < c.span; b++) occ[i + a][k + b] = true;
      k += c.span; }); });
    const n = Math.max(1, ...occ.map((o) => o.length));
    const cw = new Array(n).fill(0);
    const need = (c) => Math.ceil(c.pl + c.pr + Math.max(0, ...c.lines.map((ln) => ln.reduce((a, r) => a + r.w, 0)))) + 2;
    const hNeed = (c) => Math.ceil(c.pt + c.pb + Math.max(1, c.lines.length) * c.lh);
    rows.forEach((r) => r.cells.forEach((c) => { if (c.span === 1) cw[c.col] = Math.max(cw[c.col], need(c)); }));
    rows.forEach((r) => r.cells.forEach((c) => { if (c.span > 1) { const have = cw.slice(c.col, c.col + c.span).reduce((a, b) => a + b, 0); const ex = need(c) - have; if (ex > 0) for (let j = 0; j < c.span; j++) cw[c.col + j] += Math.ceil(ex / c.span); } }));
    rows.forEach((r) => { const one = r.cells.filter((c) => c.rspan === 1); r.h = one.length ? Math.max(...one.map(hNeed)) : 0; });
    rows.forEach((r, i) => r.cells.forEach((c) => { if (c.rspan > 1) { const have = rows.slice(i, i + c.rspan).reduce((a, x) => a + x.h, 0); const ex = hNeed(c) - have; if (ex > 0) rows[i + c.rspan - 1].h += ex; } }));
    rows.forEach((r) => { if (!r.h) r.h = 20; });
    return cw;
  }

  // bungkus teks ke lebar maksimum (untuk judul / filter di atas tabel)
  const wrap = (g, font, text, maxW) => { g.font = font; const out = []; let cur = '';
    String(text || '').split(/(\s+·\s+|\s+)/).forEach((tok) => { const tryS = cur + tok; if (cur && g.measureText(tryS.trimEnd()).width > maxW && tok.trim()) { out.push(cur.trim()); cur = tok.replace(/^\s*·\s*/, '').trimStart(); } else cur = tryS; });
    if (cur.trim()) out.push(cur.trim()); return out; };

  const txt = (el) => (el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const selTxt = (s) => (s && s.selectedOptions && s.selectedOptions[0] ? txt(s.selectedOptions[0]).replace(HINT, '').trim() : '');
  const labTxt = (s) => { const lab = s.closest('label'); if (!lab) return ''; let x = ''; lab.childNodes.forEach((n) => { if (n.nodeType === 3) x += n.textContent; else if (n.nodeType === 1 && n.tagName !== 'SELECT' && !n.contains(s)) x += n.textContent; }); return x.replace(/\s+/g, ' ').trim(); };
  const tableOf = (btn) => { const bar = btn.closest('.fx-fbar'); let n = bar && bar.nextElementSibling;
    while (n && !n.querySelector('table') && !n.matches('.fx-fbar')) n = n.nextElementSibling;
    return { bar, wrap: n, t: n && n.querySelector('table') }; };
  const toolOf = (bar) => { const p = bar && bar.previousElementSibling; if (p && p.classList.contains('fx-toolbar')) return p;
    const c = bar && bar.closest('.fx-card'); return c ? c.querySelector('.fx-toolbar') : null; };
  const cutLabel = () => txt(document.querySelector('[data-draw="kv"][data-source="period"][data-field="cut_label"]'));

    // tabel panjang dipecah per 25 baris jadi beberapa gambar, supaya tetap terbaca di WhatsApp
  const CAP_ROWS = 25;
  const capTables = (btn) => { const t = tableOf(btn).t; return t ? [t] : []; };
  async function render(btn) {
    const tabs = capTables(btn), body = [];
    tabs.forEach((t) => Array.from(t.tBodies).forEach((tb) => Array.from(tb.rows).forEach((tr) => { if (!tr.hidden && getComputedStyle(tr).display !== 'none') body.push(tr); })));
    if (body.length <= CAP_ROWS + 5) { const r = await render1(btn); if (r) r.parts = [r]; return r; }
    // potong per territory: satu territory (diakhiri baris total territory tr.terrtot) tidak dipecah kalau muat di satu gambar
    const segs = [[]]; body.forEach((tr) => { segs[segs.length - 1].push(tr); if (tr.classList.contains('terrtot')) segs.push([]); }); if (!segs[segs.length - 1].length) segs.pop();
    const chunks = []; let cur = [];
    for (const sg of segs) {
      if (cur.length && cur.length + sg.length <= CAP_ROWS + 5) { cur.push(...sg); continue; }
      if (cur.length) chunks.push(cur);
      cur = [];
      sg.forEach((tr, i) => { if (cur.length >= CAP_ROWS && sg.length - i > 5) { chunks.push(cur); cur = []; } cur.push(tr); });
    }
    if (cur.length) chunks.push(cur);
    const N = chunks.length, ttl = btn.getAttribute('data-captitle'), keepR = body.map((tr) => tr.style.display), keepT = tabs.map((t) => t.style.display), parts = [];
    try {
      for (let k = 0; k < N; k++) {
        const on = new Set(chunks[k]);
        body.forEach((tr, i) => { tr.style.display = on.has(tr) ? keepR[i] : 'none'; });
        tabs.forEach((t, i) => { const any = Array.from(t.tBodies).some((tb) => Array.from(tb.rows).some((tr) => on.has(tr))); t.style.display = any ? keepT[i] : 'none'; });
        if (ttl) btn.setAttribute('data-captitle', ttl + ' (' + (k + 1) + '/' + N + ')');
        const r = await render1(btn); if (!r) continue;
        r.name = r.name.replace(/\.png$/, '_' + (k + 1) + 'dari' + N + '.png'); r.rows = on.size; parts.push(r);
      }
    } finally {
      body.forEach((tr, i) => { tr.style.display = keepR[i]; }); tabs.forEach((t, i) => { t.style.display = keepT[i]; });
      if (ttl) btn.setAttribute('data-captitle', ttl);
    }
    if (!parts.length) return null;
    return Object.assign({}, parts[0], { parts });
  }

  async function render1(btn) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* font default */ }
    const { bar, t } = tableOf(btn); if (!t) return null;
    const rows = readTable(t); if (!rows.length) return null; const cw = layout(rows);
    const tb = toolOf(bar); const parts = [];
    if (tb) { tb.querySelectorAll('select').forEach((s) => { const v = selTxt(s); const l = labTxt(s);
        if (v && !/^Semua/i.test(v)) parts.push((l ? l + ' ' : '') + v); });
      tb.querySelectorAll('input[type="search"]').forEach((i) => { if (i.value.trim()) parts.push('Cari "' + i.value.trim() + '"'); }); }
    const card = bar.closest('.fx-card'); const small = card ? txt(card.querySelector('h3.t small')).replace(HINT, '').replace(/\s*·\s*$/, '') : '';
    const secs = [{ t, rows, cw, tw: cw.reduce((a, b) => a + b, 0), th: rows.reduce((a, r) => a + r.h, 0), title: '', sub: [parts.join('  ·  '), small].filter(Boolean).join('  ·  ') }];
    const root = t.closest('.fx') || document.body; const rcs = getComputedStyle(root);
    const bg = solidBg(t.parentElement || t); const fg = rgba(rcs.getPropertyValue('--color-fg').trim()) || rgba(getComputedStyle(t).color) || '#f4f0ee';
    const muted = rgba(rcs.getPropertyValue('--color-fg-muted').trim()) || fg; const line = rgba(rcs.getPropertyValue('--color-border-line').trim()) || 'rgba(128,128,128,.3)';
    const head = rcs.getPropertyValue('--h').trim() || rcs.fontFamily; const body = rcs.getPropertyValue('--s').trim() || rcs.fontFamily;
    const gf = []; document.querySelectorAll('select[data-draw="filter"][data-param]').forEach((s) => { const v = selTxt(s); const l = labTxt(s) || s.getAttribute('data-param');
      if (v && !/^Semua/i.test(v)) gf.push(l + ' ' + v); });
    const cut = cutLabel();
    const title = btn.getAttribute('data-captitle') || 'Tabel';
    const filt = [cut ? 'Review ' + cut : '', gf.length ? gf.join('  ·  ') : 'Semua Region 4'].filter(Boolean).join('  ·  ');
    const now = new Date(); const stamp = 'Sales & Financing Daily Review  ·  dibuat ' + now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const PAD = 24, GAP = 26; const s0 = secs[0];
    // lebar gambar = lebar tabel (min 420); judul, filter dan keterangan dibungkus ke lebar itu
    const W = Math.max(s0.tw, 420) + PAD * 2, TW = W - PAD * 2;
    const mz = document.createElement('canvas').getContext('2d');
    const tl = wrap(mz, '700 20px ' + head, title, TW - 14), fl = wrap(mz, '600 13px ' + body, filt, TW), sl = wrap(mz, '400 12px ' + body, s0.sub, TW), stl = wrap(mz, '400 11px ' + body, stamp, TW);
    const HH = 14 + tl.length * 26 + 6 + fl.length * 18 + (sl.length ? 4 + sl.length * 16 : 0) + 10;
    const H = HH + s0.th + 14 + stl.length * 15 + PAD;
    const S = Math.max(1, Math.min(3, Math.sqrt(30e6 / (W * H)), 16000 / W, 16000 / H));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    const g = cv.getContext('2d'); g.scale(S, S); g.textBaseline = 'middle';
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    let y = 14;
    g.fillStyle = '#ff8c42'; g.fillRect(PAD, y + 1, 4, tl.length * 26 - 2);
    g.fillStyle = fg; g.font = '700 20px ' + head; tl.forEach((x) => { g.fillText(x, PAD + 14, y + 13); y += 26; });
    y += 6; g.fillStyle = fg; g.font = '600 13px ' + body; fl.forEach((x) => { g.fillText(x, PAD, y + 9); y += 18; });
    if (sl.length) { y += 4; g.fillStyle = muted; g.font = '400 12px ' + body; sl.forEach((x) => { g.fillText(x, PAD, y + 8); y += 16; }); }
    y = HH;
    const ln = (b, x1, y1, x2, y2) => { if (!b) return; g.strokeStyle = b.c; g.lineWidth = b.w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    secs.forEach((s) => {
      const x0 = PAD, top = y; const ys = []; let yy = top; s.rows.forEach((r) => { ys.push(yy); yy += r.h; });
      const cx = (c) => x0 + s.cw.slice(0, c.col).reduce((a, b) => a + b, 0), cwid = (c) => s.cw.slice(c.col, c.col + c.span).reduce((a, b) => a + b, 0);
      const chh = (c) => s.rows.slice(c.row, c.row + c.rspan).reduce((a, r) => a + r.h, 0);
      g.save(); g.beginPath(); g.rect(x0, top, s.tw, s.th); g.clip();
      s.rows.forEach((r, i) => { if (r.bg) { g.fillStyle = r.bg; g.fillRect(x0, ys[i], s.tw, r.h); } });
      s.rows.forEach((r, i) => r.cells.forEach((c) => { const X = cx(c), w2 = cwid(c), Y = ys[i], h2 = chh(c);
        if (c.bg) { g.fillStyle = c.bg; g.fillRect(X, Y, w2, h2); }
        if (c.bt) ln(c.bt, X, Y + c.bt.w / 2, X + w2, Y + c.bt.w / 2);
        if (c.bb) ln(c.bb, X, Y + h2 - c.bb.w / 2, X + w2, Y + h2 - c.bb.w / 2);
        if (c.bl) ln(c.bl, X + c.bl.w / 2, Y, X + c.bl.w / 2, Y + h2);
        if (c.br) ln(c.br, X + w2 - c.br.w / 2, Y, X + w2 - c.br.w / 2, Y + h2);
        const tot = c.lines.length * c.lh; let ly = Y + (h2 - tot) / 2 + c.lh / 2;
        c.lines.forEach((l) => { const lw = l.reduce((a, q) => a + q.w, 0);
          let lx = c.align === 'left' ? X + c.pl : c.align === 'center' ? X + (w2 - lw) / 2 : X + w2 - c.pr - lw;
          l.forEach((q) => { g.globalAlpha = q.alpha; g.fillStyle = q.color; g.font = q.font; g.fillText(q.t, lx, ly); lx += q.w; }); g.globalAlpha = 1; ly += c.lh; });
      }));
      g.restore();
      g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.roundRect ? g.roundRect(x0 + .5, top + .5, s.tw - 1, s.th - 1, 10) : g.rect(x0 + .5, top + .5, s.tw - 1, s.th - 1); g.stroke();
      y += s.th;
    });
    y += 14; g.fillStyle = muted; g.font = '400 11px ' + body; stl.forEach((x) => { g.fillText(x, PAD, y + 7); y += 15; });
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    const url = cv.toDataURL('image/png');
    const clean = (x) => String(x || '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const tshSel = document.querySelector('select[data-draw="filter"][data-param="tsh"]'); const tshv = selTxt(tshSel);
    const name = ['Financing', clean(title), tshv && !/^Semua/i.test(tshv) ? 'TSH_' + clean(tshv) : '', clean(cut)].filter(Boolean).join('_') + '.png';
    return { blob, url, name, w: cv.width, h: cv.height };
  }

  const msg = (k) => { const b = box(); if (!b) return; b.querySelectorAll('[data-capmsg]').forEach((m) => { m.hidden = m.getAttribute('data-capmsg') !== k; }); };
  const acts = (on) => { const b = box(); if (!b) return; const f = cap.file;
    const can = { share: !!(on && f && navigator.canShare && (() => { try { return navigator.canShare({ files: cap.files && cap.files.length ? cap.files : [f] }); } catch (e) { return false; } })()),
      copy: !!(on && !(cap.parts && cap.parts.length > 1) && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write), save: !!(on && (dl || !(window.claude && window.claude.use))) };
    b.querySelectorAll('[data-capact]').forEach((x) => { const a = x.getAttribute('data-capact'); if (a in can) x.hidden = !can[a]; });
    return can; };
  const open = () => { const b = box(); if (!b) return; b.hidden = false; if (typeof b.showPopover === 'function' && b.hasAttribute('popover')) { try { if (!b.matches(':popover-open')) b.showPopover(); } catch (e) { /* tampil biasa */ } } };
  const close = () => { const b = box(); if (!b) return; try { if (b.matches(':popover-open')) b.hidePopover(); } catch (e) { /* sudah tertutup */ } b.hidden = true; };

  dash.draw('capview', (el) => {
    el.replaceChildren(); if (!cap.url) { el.textContent = '—'; return; }
    (cap.parts || [cap]).forEach((p, i, all) => { const img = document.createElement('img'); img.src = p.url; img.alt = 'Pratinjau ' + p.name; el.append(img); if (all.length > 1) { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:8px;margin:4px 0 10px'; const c = document.createElement('span'); c.style.cssText = 'flex:1;font-size:12px;opacity:.75'; c.textContent = 'Gambar ' + (i + 1) + ' dari ' + all.length + (p.rows ? ' · ' + p.rows + ' baris' : '') + (i === 0 ? ' · Bagikan mengirim semua gambar, Simpan PNG satu gambar per ketukan' : '');
      // tombol per gambar: satu ketukan = satu file, karena Chrome Android bisa membuang unduhan kedua dst. yang tidak lahir dari ketukan
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-capb'; b.style.cssText = 'flex:0 0 auto;padding:6px 12px;font-size:13px'; b.setAttribute('data-capact', 'save1'); b.setAttribute('data-i', i); b.textContent = 'Simpan gambar ' + (i + 1); row.append(c, b); el.append(row); } });
  });

  let busy = false;
  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest && ev.target.closest('.fx-cbtn'); if (!btn || busy) return;
    busy = true; btn.setAttribute('aria-busy', 'true'); cap.url = ''; cap.file = null; cap.parts = null; cap.files = []; cap.next = 0; { const sv = box() && box().querySelector('[data-capact="save"]'); if (sv) sv.textContent = 'Simpan PNG'; } open(); acts(false); msg('busy'); dash.draw('capview');
    try { const r = await render(btn); if (!r || !r.blob) throw new Error('kosong');
      Object.assign(cap, r); cap.files = (r.parts || [r]).map((p) => { try { return new File([p.blob], p.name, { type: 'image/png' }); } catch (e) { return null; } }).filter(Boolean); try { cap.file = new File([r.blob], r.name, { type: 'image/png' }); } catch (e) { cap.file = null; }
      dash.draw('capview'); const can = acts(true); msg(can.share || can.copy || can.save ? 'ready' : 'hold'); }
    catch (e) { console.error(e); msg('err'); }
    finally { busy = false; btn.removeAttribute('aria-busy'); }
  });
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest && ev.target.closest('[data-capact]'); if (!a) return; const k = a.getAttribute('data-capact');
    if (k === 'close') { close(); return; }
    if (!cap.blob) return;
    if (k === 'share') { try { await navigator.share({ files: cap.files && cap.files.length ? cap.files : [cap.file], title: cap.name.replace(/\.png$/, '') }); msg('shared'); }
      catch (e) { if (e && e.name === 'AbortError') return; msg('noshare'); a.hidden = true; } return; }
    if (k === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': cap.blob })]); msg('copied'); }
      catch (e) { msg('nocopy'); a.hidden = true; } return; }
    if ((k === 'save' || k === 'save1') && !dl) { // browser biasa: satu ketukan = satu file, Chrome Android membuang unduhan kedua dst. yang tidak lahir dari ketukan
      const all = cap.parts && cap.parts.length > 1 ? cap.parts : [cap];
      try { const one = k === 'save1' ? all[+a.getAttribute('data-i')] : all[cap.next || 0]; if (!one) return; const u = URL.createObjectURL(one.blob); const x = document.createElement('a'); x.href = u; x.download = one.name; document.body.append(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
        if (k === 'save' && all.length > 1) { cap.next = (cap.next || 0) + 1; if (cap.next < all.length) { a.textContent = 'Simpan gambar ' + (cap.next + 1) + ' dari ' + all.length; return; } cap.next = 0; a.textContent = 'Simpan PNG'; }
        msg('saved'); } catch (e) { msg('nosave'); a.hidden = true; } return; }
    if ((k === 'save' || k === 'save1') && dl && cap.parts && cap.parts.length > 1) { const all = k === 'save1' ? [cap.parts[+a.getAttribute('data-i')]].filter(Boolean) : cap.parts;
      try { let ok = 0; for (const p of all) { const r = await dl.save({ filename: p.name, data: p.blob }); if (r === true || (r && r.status === 'saved')) ok++; } if (ok) msg('saved'); }
      catch (e) { const c = e && e.code; if (c === 'declined') return; if (c === 'rate_limited') { msg('wait'); return; } msg('nosave'); a.hidden = true; } return; }
    if (k === 'save' && dl) { try { const r = await dl.save({ filename: cap.name, data: cap.blob }); if (r && r.status === 'saved') msg('saved'); }
      catch (e) { const c = e && e.code; if (c === 'declined') return; if (c === 'rate_limited') { msg('wait'); return; } msg('nosave'); a.hidden = true; } }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') close(); });
  document.addEventListener('click', (ev) => { const b = box(); if (b && !b.hidden && ev.target === b) close(); });
})();
