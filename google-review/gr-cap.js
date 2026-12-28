(() => {
  // Capture HD: gambar PNG tajam dari seluruh tabel (semua baris & kolom, bukan hanya area yang terlihat), dengan judul, filter aktif dan tanggal data, untuk dibagikan ke WhatsApp.
  // Tabel sangat panjang dipecah jadi beberapa gambar (judul + header kolom diulang) supaya tetap tajam dan bisa dibuka di HP.
  const box = () => document.getElementById('gx-cap');
  const cap = { parts: [], files: [], name: '' };
  let dl = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then((x) => { dl = x; }).catch(() => {}); } catch (e) { /* tanpa downloads */ }
  const BUDGET = 16e6, MAXD = 16000, MINS = 2, MAXS = 3, WRAP = 380, BARW = 90;

  // ---------- warna: ubah hasil getComputedStyle (rgb/rgba/color(srgb ...)) jadi rgba() yang pasti dibaca canvas
  const rgba = (c) => {
    if (!c) return null; let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); const a = p.length > 3 ? p[3] : 1; return a <= 0 ? null : 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
    m = c.match(/^color\(srgb\s+([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); const a = p.length > 3 ? p[3] : 1; return a <= 0 ? null : 'rgba(' + Math.round(p[0] * 255) + ',' + Math.round(p[1] * 255) + ',' + Math.round(p[2] * 255) + ',' + a + ')'; }
    return c === 'transparent' ? null : c;
  };
  const fontOf = (cs) => (cs.fontStyle === 'italic' ? 'italic ' : '') + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const solidBg = (el) => { for (let p = el; p; p = p.parentElement) { const b = rgba(getComputedStyle(p).backgroundColor); if (b && !/,\s*0?\.\d+\)$/.test(b)) return b; } return '#161a24'; };
  const mctx = document.createElement('canvas').getContext('2d');
  const measure = (font, s) => { mctx.font = font; return mctx.measureText(s).width; };
  const isBlock = (cs) => /^(block|flex|grid|list-item|table)$/.test(cs.display);

  // ---------- baca tabel dari halaman: tiap sel jadi baris-baris teks (run) dengan warna/tebal masing-masing
  function readTable(t) {
    const rows = [];
    Array.from(t.rows).forEach((tr) => {
      const cells = [];
      Array.from(tr.cells).forEach((td) => {
        const cs = getComputedStyle(td); const lines = [[]];
        const run = (el, text) => { const s = getComputedStyle(el); const op = parseFloat(s.opacity); return { t: text, font: fontOf(s), color: rgba(s.color) || '#fff', alpha: isNaN(op) ? 1 : op, size: parseFloat(s.fontSize) }; };
        const walk = (node) => node.childNodes.forEach((n) => {
          if (n.nodeType === 3) { if (n.textContent) lines[lines.length - 1].push(run(n.parentElement || td, n.textContent)); return; }
          if (n.nodeType !== 1) return; const s = getComputedStyle(n); if (s.display === 'none') return;
          if (n.classList.contains('tuBar')) { const pct = parseFloat(n.style.width) || 0; lines[lines.length - 1].push({ bar: true, t: '', w: Math.max(3, BARW * pct / 100), h: n.offsetHeight || 8, color: rgba(getComputedStyle(document.querySelector('.gx') || td).getPropertyValue('--b1').trim()) || '#3b6cf6', size: 8 }); return; }
          const blk = isBlock(s); if (blk && lines[lines.length - 1].length) lines.push([]);
          const pb = rgba(s.backgroundColor);
          if (pb && n.children.length === 0) { const r = run(n, n.textContent); r.bg = pb; r.px = parseFloat(s.paddingLeft) || 0; lines[lines.length - 1].push(r); }
          else walk(n);
          if (blk) lines.push([]);
        });
        walk(td);
        let ls = lines.filter((ln) => ln.length || lines.length === 1);
        ls.forEach((ln) => { if (!ln.length) return; ln[0].t = ln[0].t.replace(/^\s+/, ''); ln[ln.length - 1].t = ln[ln.length - 1].t.replace(/\s+$/, ''); });
        if (td.tagName === 'TH' && td.dataset.s && ls[0]) ls[ls.length - 1].push(run(td, td.dataset.s === 'asc' ? ' ▲' : ' ▼'));
        ls.forEach((ln) => ln.forEach((r) => { if (!r.bar) r.w = measure(r.font, r.t) + (r.bg ? 2 * r.px : 0); }));
        // bungkus teks panjang (mis. isi ulasan) supaya gambar tidak melebar
        if (cs.whiteSpace !== 'nowrap' && cs.whiteSpace !== 'pre') {
          const out = []; ls.forEach((ln) => { const wsum = ln.reduce((a, r) => a + r.w, 0); if (wsum <= WRAP || ln.some((r) => r.bar || r.bg)) { out.push(ln); return; }
            let cur = [], cw = 0; ln.forEach((r) => r.t.split(/(\s+)/).forEach((tok) => { if (!tok) return; const w = measure(r.font, tok);
              if (cw + w > WRAP && cw > 0 && /\S/.test(tok)) { out.push(cur); cur = []; cw = 0; }
              if (!cur.length && !/\S/.test(tok)) return; cur.push(Object.assign({}, r, { t: tok, w })); cw += w; }));
            if (cur.length) out.push(cur); }); ls = out;
        }
        if (!ls.length) ls = [[]];
        const bd = (side) => { const w = parseFloat(cs['border' + side + 'Width']); const c = rgba(cs['border' + side + 'Color']); return w > 0 && c && cs['border' + side + 'Style'] !== 'none' ? { w, c } : null; };
        cells.push({ lines: ls, span: td.colSpan || 1, align: cs.textAlign === 'center' ? 'center' : (cs.textAlign === 'left' || cs.textAlign === 'start') ? 'left' : 'right',
          bg: rgba(cs.backgroundColor), pl: parseFloat(cs.paddingLeft) || 0, pr: parseFloat(cs.paddingRight) || 0, pt: Math.max(4, parseFloat(cs.paddingTop) || 0), pb: Math.max(4, parseFloat(cs.paddingBottom) || 0),
          lh: Math.max(...ls.map((ln) => Math.max(11, ...ln.map((r) => r.size))), 11) * 1.32,
          minw: parseFloat(cs.minWidth) || 0,
          bt: bd('Top'), bb: bd('Bottom'), bl: bd('Left'), br: bd('Right') });
      });
      rows.push({ cells, bg: rgba(getComputedStyle(tr).backgroundColor), head: tr.parentElement && tr.parentElement.tagName === 'THEAD' });
    });
    return rows;
  }

  function layout(rows) {
    const n = Math.max(1, ...rows.map((r) => r.cells.reduce((a, c) => a + c.span, 0)));
    const cw = new Array(n).fill(0);
    const need = (c) => Math.ceil(Math.max(c.minw && c.lines.every((ln) => !ln.length || ln.some((r) => r.bar)) ? c.minw : 0, c.pl + c.pr + Math.max(0, ...c.lines.map((ln) => ln.reduce((a, r) => a + r.w, 0))))) + 2;
    rows.forEach((r) => { let k = 0; r.cells.forEach((c) => { c.col = k; if (c.span === 1) cw[k] = Math.max(cw[k], need(c)); k += c.span; }); });
    rows.forEach((r) => r.cells.forEach((c) => { if (c.span > 1) { const have = cw.slice(c.col, c.col + c.span).reduce((a, b) => a + b, 0); const ex = need(c) - have; if (ex > 0) for (let j = 0; j < c.span; j++) cw[c.col + j] += Math.ceil(ex / c.span); } }));
    rows.forEach((r) => { r.h = Math.ceil(Math.max(...r.cells.map((c) => c.pt + c.pb + Math.max(1, c.lines.length) * c.lh))); });
    return cw;
  }

  const headText = (h) => { if (!h) return ''; const c = h.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const selText = (id) => { const s = document.getElementById(id); return s && s.selectedOptions && s.selectedOptions[0] ? s.selectedOptions[0].text : ''; };
  const drawText = (k) => { const e = document.querySelector('.gx [data-draw="' + k + '"]'); const s = e ? e.textContent.trim() : ''; return s && s !== '—' ? s : ''; };
  const clean = (x) => String(x || '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

  async function render(btn) {
    const host = document.getElementById(btn.getAttribute('data-cap') || ''); const t = host && (host.tagName === 'TABLE' ? host : host.querySelector('table'));
    if (!t || !t.rows.length) return null;
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* font default */ }
    const rows = readTable(t); const cw = layout(rows); const tw = cw.reduce((a, b) => a + b, 0);
    const head = rows.filter((r) => r.head), body = rows.filter((r) => !r.head); const hh = head.reduce((a, r) => a + r.h, 0);
    const root = t.closest('.gx') || document.body; const rcs = getComputedStyle(root);
    const bg = solidBg(t.parentElement || t); const fg = rgba(rcs.color) || '#f4f0ee';
    const noteEl = root.querySelector('.note'); const muted = (noteEl && rgba(getComputedStyle(noteEl).color)) || fg;
    const line = rgba(getComputedStyle(t.rows[0].cells[0] || t).borderBottomColor) || 'rgba(128,128,128,.3)';
    const h2 = root.querySelector('h2'); const hfont = h2 ? getComputedStyle(h2).fontFamily : rcs.fontFamily; const bfont = rcs.fontFamily;
    const accent = rgba(rcs.getPropertyValue('--o1').trim()) || '#ff8c42';
    // judul, filter & tanggal data
    const title = btn.getAttribute('data-captitle') || headText(btn.closest('h2,h3')) || 'Tabel';
    const sec = btn.closest('section'); const secTitle = sec && btn.closest('h3') ? headText(sec.querySelector('h2')) : '';
    const fl = btn.getAttribute('data-capf') || ''; const store = selText('f-store') || 'Semua store'; const per = selText('f-per');
    const filt = [secTitle, fl.includes('s') ? 'Store: ' + store : '', fl.includes('p') && per ? 'Periode: ' + per : '', !fl ? 'Semua 11 store (tidak ikut filter store/periode)' : ''].filter(Boolean).join('  ·  ');
    const rng = drawText('range'), upto = drawText('detTo');
    const now = new Date(); const made = 'dibuat ' + now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const stamp = ['Google Review Analysis · iBox Bali', rng ? rng.replace(/^data/, 'Transaksi') : '', upto ? 'ulasan s/d ' + upto : '', made].filter(Boolean).join('  ·  ');
    const PAD = 24, HH = 82, FOOT = 40;
    mctx.font = '700 20px ' + hfont; const tW = mctx.measureText(title).width + 14; mctx.font = '600 13px ' + bfont; const fW = mctx.measureText(filt).width; mctx.font = '400 11px ' + bfont; const sW = mctx.measureText(stamp).width;
    const W = Math.max(tw, tW, fW, sW, 320) + PAD * 2;
    // pecah baris jika terlalu tinggi untuk satu gambar tajam
    const fixedH = HH + hh + FOOT + PAD; const maxBody = Math.max(body.length ? Math.max(...body.map((r) => r.h)) : 0, Math.min(MAXD / MINS, BUDGET / (MINS * MINS) / W) - fixedH);
    const chunks = []; let cur = [], ch = 0;
    body.forEach((r) => { if (cur.length && (ch + r.h > maxBody || cur.length >= 25)) { chunks.push(cur); cur = []; ch = 0; } cur.push(r); ch += r.h; });
    if (cur.length || !chunks.length) chunks.push(cur);
    const N = chunks.length; const base = [clean(title), fl.includes('s') ? clean(store) : '', fl.includes('p') ? clean(per) : '', /\d{1,2} [A-Za-z]{3} \d{4}/.test(title) ? '' : clean(upto)].filter(Boolean).join('_');  // judul yang sudah memuat tanggal tidak ditambah tanggal lagi
    const ln = (g, b, x1, y1, x2, y2) => { if (!b) return; g.strokeStyle = b.c; g.lineWidth = b.w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const parts = [];
    for (let k = 0; k < N; k++) {
      const part = head.concat(chunks[k]); const th = part.reduce((a, r) => a + r.h, 0);
      const H = HH + th + FOOT + PAD - 8;
      const S = Math.max(0.5, Math.min(MAXS, Math.sqrt(BUDGET / (W * H)), MAXD / W, MAXD / H));
      const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
      const g = cv.getContext('2d'); g.scale(S, S); g.textBaseline = 'middle';
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = accent; g.fillRect(PAD, 20, 4, 28);
      g.fillStyle = fg; g.font = '700 20px ' + hfont; g.fillText(title + (N > 1 ? '  (' + (k + 1) + '/' + N + ')' : ''), PAD + 14, 34);
      g.fillStyle = fg; g.font = '600 13px ' + bfont; g.fillText(filt, PAD, 64);
      let y = HH; const x0 = PAD, top = y;
      g.save(); g.beginPath(); g.rect(x0, top, tw, th); g.clip();
      part.forEach((r) => {
        if (r.bg) { g.fillStyle = r.bg; g.fillRect(x0, y, tw, r.h); }
        r.cells.forEach((c) => {
          const cx = x0 + cw.slice(0, c.col).reduce((a, b) => a + b, 0), w2 = cw.slice(c.col, c.col + c.span).reduce((a, b) => a + b, 0);
          if (c.bg) { g.fillStyle = c.bg; g.fillRect(cx, y, w2, r.h); }
          ln(g, c.bt, cx, y + c.bt?.w / 2, cx + w2, y + c.bt?.w / 2);
          ln(g, c.bb, cx, y + r.h - (c.bb ? c.bb.w : 0) / 2, cx + w2, y + r.h - (c.bb ? c.bb.w : 0) / 2);
          ln(g, c.bl, cx + (c.bl ? c.bl.w : 0) / 2, y, cx + (c.bl ? c.bl.w : 0) / 2, y + r.h);
          ln(g, c.br, cx + w2 - (c.br ? c.br.w : 0) / 2, y, cx + w2 - (c.br ? c.br.w : 0) / 2, y + r.h);
          const tot = c.lines.length * c.lh; let ly = y + (r.h - tot) / 2 + c.lh / 2;
          c.lines.forEach((l) => { const lw = l.reduce((a, q) => a + q.w, 0);
            let lx = c.align === 'left' ? cx + c.pl : c.align === 'center' ? cx + (w2 - lw) / 2 : cx + w2 - c.pr - lw;
            l.forEach((q) => {
              if (q.bar) { g.fillStyle = q.color; g.beginPath(); g.roundRect ? g.roundRect(lx, ly - q.h / 2, q.w, q.h, q.h / 2) : g.rect(lx, ly - q.h / 2, q.w, q.h); g.fill(); lx += q.w; return; }
              if (q.bg) { g.fillStyle = q.bg; const bh = q.size * 1.6; g.beginPath(); g.roundRect ? g.roundRect(lx, ly - bh / 2, q.w, bh, bh / 2) : g.rect(lx, ly - bh / 2, q.w, bh); g.fill(); }
              g.globalAlpha = q.alpha; g.fillStyle = q.color; g.font = q.font; g.fillText(q.t, lx + (q.bg ? q.px : 0), ly); lx += q.w; });
            g.globalAlpha = 1; ly += c.lh; });
        });
        y += r.h;
      });
      g.restore();
      g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.roundRect ? g.roundRect(x0 + .5, top + .5, tw - 1, th - 1, 10) : g.rect(x0 + .5, top + .5, tw - 1, th - 1); g.stroke();
      g.fillStyle = muted; g.font = '400 11px ' + bfont; g.fillText(stamp + (N > 1 ? '  ·  bagian ' + (k + 1) + ' dari ' + N : ''), PAD, top + th + 22);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
      if (!blob) throw new Error('kanvas terlalu besar');
      parts.push({ blob, url: cv.toDataURL('image/png'), name: base + (N > 1 ? '_' + (k + 1) + 'dari' + N : '') + '.png', rows: chunks[k].length });
    }
    return { parts, name: base, total: body.length };
  }

  // gabung beberapa gambar jadi satu PNG tinggi (untuk Simpan); diperkecil bila melewati batas kanvas HP
  async function stack(parts) {
    const ims = await Promise.all(parts.map((p) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = p.url; })));
    const W = Math.max(...ims.map((im) => im.naturalWidth)), H = ims.reduce((t, im) => t + im.naturalHeight, 0);
    const k = Math.min(1, 16000 / H, Math.sqrt(16e6 / (W * H)));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); const g = cv.getContext('2d');
    g.drawImage(ims[0], 0, 0, 1, 1, 0, 0, cv.width, cv.height); // latar = warna pojok gambar 1, untuk gambar yang lebih sempit
    let y = 0; ims.forEach((im) => { const h = Math.round(im.naturalHeight * k); g.drawImage(im, 0, y, Math.round(im.naturalWidth * k), h); y += h; });
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    return blob ? { blob, name: parts[0].name.replace(/_1dari\d+\.png$/, '_semua.png') } : null;
  }

  // ---------- jendela hasil
  const msg = (k) => { const b = box(); if (!b) return; b.querySelectorAll('[data-capmsg]').forEach((m) => { m.hidden = m.getAttribute('data-capmsg') !== k; }); };
  const acts = (on) => { const b = box(); if (!b) return {}; const f = cap.files;
    const can = { share: !!(on && f.length && navigator.canShare && (() => { try { return navigator.canShare({ files: f }); } catch (e) { return false; } })()),
      copy: !!(on && cap.parts.length === 1 && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write), save: !!(on && (dl || !(window.claude && window.claude.use))) };
    b.querySelectorAll('[data-capact]').forEach((x) => { const a = x.getAttribute('data-capact'); if (a in can) x.hidden = !can[a]; });
    return can; };
  const open = () => { const b = box(); if (!b) return; b.hidden = false; if (typeof b.showPopover === 'function' && b.hasAttribute('popover')) { try { if (!b.matches(':popover-open')) b.showPopover(); } catch (e) { /* tampil biasa */ } } };
  const close = () => { const b = box(); if (!b) return; try { if (b.matches(':popover-open')) b.hidePopover(); } catch (e) { /* sudah tertutup */ } b.hidden = true; };
  const release = () => { cap.parts = []; cap.files = []; cap.whole = null; };

  dash.draw('gxcapview', (el) => {
    el.replaceChildren(); if (!cap.parts.length) { el.textContent = '—'; return; }
    cap.parts.forEach((p, i) => { const img = document.createElement('img'); img.src = p.url; img.alt = 'Pratinjau ' + p.name; el.append(img);
      if (cap.parts.length > 1) { const c = document.createElement('div'); c.className = 'gx-capn'; c.textContent = 'Bagian ' + (i + 1) + ' dari ' + cap.parts.length + ' · ' + p.rows + ' baris'; el.append(c); } });
  });
  dash.draw('gxcapinfo', (el) => { el.textContent = cap.parts.length > 1 ? 'Tabel panjang (' + cap.total + ' baris) dipecah jadi ' + cap.parts.length + ' gambar supaya tetap tajam; judul dan header kolom ada di tiap gambar. Bagikan mengirim ' + cap.parts.length + ' gambar, Simpan PNG jadi 1 gambar gabungan.' : 'Semua baris dan kolom ada dalam satu gambar.'; });

  let busy = false;
  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest && ev.target.closest('.gx .gcb'); if (!btn || busy) return;
    ev.preventDefault(); ev.stopPropagation();
    busy = true; btn.setAttribute('aria-busy', 'true'); release(); open(); acts(false); msg('busy'); dash.draw('gxcapview'); dash.draw('gxcapinfo');
    try { const r = await render(btn); if (!r || !r.parts.length) throw new Error('kosong');
      cap.parts = r.parts; cap.total = r.total; cap.name = r.name;
      try { cap.files = r.parts.map((p) => new File([p.blob], p.name, { type: 'image/png' })); } catch (e) { cap.files = []; }
      if (r.parts.length > 1) { try { cap.whole = await stack(r.parts); } catch (e) { cap.whole = null; } }
      dash.draw('gxcapview'); const can = acts(true); msg(can.share || can.copy || can.save ? 'ready' : 'hold'); dash.draw('gxcapinfo'); }
    catch (e) { console.error(e); msg('err'); }
    finally { busy = false; btn.removeAttribute('aria-busy'); }
  }, true);
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest && ev.target.closest('#gx-cap [data-capact]'); if (!a) return; const k = a.getAttribute('data-capact');
    if (k === 'close') { close(); return; }
    if (!cap.parts.length) return;
    if (k === 'share') { try { await navigator.share({ files: cap.files, title: cap.name }); msg('shared'); }
      catch (e) { if (e && e.name === 'AbortError') return; msg('noshare'); a.hidden = true; } return; }
    if (k === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': cap.parts[0].blob })]); msg('copied'); }
      catch (e) { msg('nocopy'); a.hidden = true; } return; }
    if (k === 'save') { // beberapa gambar disimpan sebagai 1 PNG gabungan: Chrome Android membuang unduhan beruntun
      if (cap.parts.length > 1 && !cap.whole) { msg('nosave'); return; }
      const w = cap.whole || cap.parts[0];
      if (!dl) { try { const u = URL.createObjectURL(w.blob); const x = document.createElement('a'); x.href = u; x.rel = 'noopener'; x.download = w.name; x.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); msg('saved'); } catch (e) { msg('nosave'); a.hidden = true; } return; }
      try { const r = await dl.save({ filename: w.name, data: w.blob }); if (r === true || (r && r.status === 'saved')) msg('saved'); }
      catch (e) { const c = e && e.code; if (c === 'declined') return; if (c === 'rate_limited') { msg('wait'); return; } msg('nosave'); a.hidden = true; } }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') close(); });
  document.addEventListener('click', (ev) => { const b = box(); if (b && !b.hidden && ev.target === b) close(); });
})();
