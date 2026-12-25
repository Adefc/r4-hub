(() => {
  'use strict';
  const ADE = 'Ade Fajri', AREAS = ['BALI', 'NTB', 'NTT'];
  const SN = { P: 'Lulus', N: 'Tidak lulus', O: 'Progress', S: 'Belum mulai', X: 'Belum akses' };
  const S = { tsh: 'ALL', bu: 'ALL', detBu: null, q: '' };
  let D = null;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = (p) => p.st || 'X';
  const avgOf = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const f1 = (v) => (v == null ? '–' : v.toFixed(1).replace('.', ','));
  const pc = (a, b) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '–');
  const pcCls = (a, b) => (!b ? 'mut' : a / b >= 0.9 ? 'ok' : a / b >= 0.75 ? 'warn' : 'bad');
  const scCls = (v) => (v == null ? 'mut' : v < D.pass ? 'bad' : v >= 95 ? 'ok' : '');
  const BUN = { IBOX: 'iBox', MULTIBRAND: 'Multibrand', 'XIAOMI STORE': 'Xiaomi', 'SAMSUNG BY ERAFONE': 'SBE', 'HUAWEI STORE': 'Huawei' };

  function stats(list) {
    const o = { n: list.length, P: 0, N: 0, O: 0, S: 0, X: 0, sum: 0, cnt: 0 };
    list.forEach((p) => { o[st(p)]++; const a = avgOf(p.sc); if (a != null) { o.sum += a; o.cnt++; } });
    o.avg = o.cnt ? o.sum / o.cnt : null; o.todo = o.n - o.P; return o;
  }
  const filt = () => D.people.filter((p) => (S.tsh === 'ALL' || p.tsh === S.tsh) && (S.bu === 'ALL' || p.bu === S.bu));
  const byArea = (list) => AREAS.map((a) => [a, list.filter((p) => p.area === a)]).filter((x) => x[1].length);

  function chips(el, items, cur, on) {
    el.innerHTML = items.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { on(b.dataset.v); render(); } };
  }
  const table = (head, body) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody></table>`;
  const statCells = (s) => `<td>${s.n}</td><td class="ok">${s.P}</td><td class="${pcCls(s.P, s.n)}">${pc(s.P, s.n)}</td><td class="${s.N ? 'bad' : 'mut'}">${s.N}</td><td class="${s.O ? 'warn' : 'mut'}">${s.O}</td><td class="mut">${s.S}</td><td class="mut">${s.X}</td><td>${f1(s.avg)}</td>`;
  const STH = ['ERO', 'Lulus', '% Lulus', 'Tidak lulus', 'Progress', 'Belum mulai', 'Belum akses', 'Rata² nilai'];

  function kpis(list) {
    const s = stats(list), a = stats(D.people.filter((p) => p.tsh === ADE && (S.bu === 'ALL' || p.bu === S.bu)));
    const k = (lab, val, sub, cls) => `<div class="lb-k ${cls || ''}"><span>${lab}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    $('kpis').innerHTML = k('ERO terdaftar', s.n, 'di Monthly Quiz') + k('Lulus', s.P, pc(s.P, s.n) + ' dari ERO') + k('Tidak lulus', s.N, 'ada modul &lt; ' + D.pass)
      + k('Progress', s.O, 'belum semua modul') + k('Belum mulai / akses', s.S + s.X, s.S + ' belum mulai · ' + s.X + ' tanpa akses') + k('Rata² nilai', f1(s.avg), 'rata-rata per ERO')
      + (S.tsh === ADE ? '' : k('Coverage Ade (11 store)', `${a.P}/${a.n}`, `${pc(a.P, a.n)} lulus · rata² ${f1(a.avg)}`, 'ade'));
  }

  // satu tabel: baris area (total area) > baris TSH > store milik TSH itu, total Bali Nusra di bawah
  function perTsh(list) {
    const hc = (L) => [...new Set(L.map((p) => p.store_db))].reduce((t, k) => t + ((D.stores[k] || {}).hc_db || 0), 0);
    const cells = (L, plain) => { const h = statCells(stats(L)); return `<td>${hc(L)}</td>` + (plain ? h.replace(/ class="[^"]*"/g, '') : h); };
    const rows = [];
    byArea(list).forEach(([ar, L]) => {
      rows.push(`<tr class="ter"><td>${ar}</td><td></td>${cells(L, 1)}</tr>`);
      [...new Set(L.map((p) => p.tsh))].sort((x, y) => (x === ADE ? -1 : y === ADE ? 1 : x.localeCompare(y))).forEach((t) => {
        const T = L.filter((p) => p.tsh === t), ade = t === ADE ? ' ade' : '';
        rows.push(`<tr class="tshr${ade}"><td>${esc(t)}</td><td></td>${cells(T)}</tr>`);
        const g = new Map(); T.forEach((p) => { const a = g.get(p.store) || []; a.push(p); g.set(p.store, a); });
        [...g.entries()].map(([k, P]) => [k, P, stats(P)]).sort((x, y) => x[2].P / x[2].n - y[2].P / y[2].n || x[0].localeCompare(y[0])).forEach(([k, P]) => {
          rows.push(`<tr class="str${ade}"><td class="t">${esc(k)}</td><td class="t">${esc((D.stores[P[0].store_db] || {}).sl || '–')}</td>${cells(P)}</tr>`);
        });
      });
    });
    rows.push(`<tr class="tot"><td>Total Bali Nusra</td><td></td>${cells(list)}</tr>`);
    $('tPerTsh').innerHTML = table(['TSH / Store', 'SL', 'HC DB', ...STH], rows);
  }

  // WFL (Weekly For Leader): area > TSH (nilai TSH sendiri) > store leader-nya. Nilai 0 = belum ada nilai, tidak masuk rata².
  function wflT() {
    const L = (D.wfl || []).filter((w) => S.tsh === 'ALL' || w.tsh === S.tsh);
    const sv = (v) => `<td class="${v === 0 ? 'bad' : scCls(v)}">${v}</td>`;
    const avg = (A) => [0, 1, 2].map((i) => `<td>${f1(avgOf(A.map((w) => w.v[i] || null)))}</td>`).join('');
    const nol = (A) => A.reduce((t, w) => t + w.v.filter((x) => x === 0).length, 0);
    const rows = [];
    AREAS.forEach((ar) => {
      const A = L.filter((w) => w.area === ar); if (!A.length) return;
      rows.push(`<tr class="ter"><td>${ar}</td><td>${A.length} leader</td>${avg(A)}<td>${nol(A)}</td></tr>`);
      [...new Set(A.map((w) => w.tsh))].sort((x, y) => (x === ADE ? -1 : y === ADE ? 1 : x.localeCompare(y))).forEach((t) => {
        const ade = t === ADE ? ' ade' : '', me = A.find((w) => w.tsh === t && w.job === 'TSH'), sl = A.filter((w) => w.tsh === t && w.job !== 'TSH');
        rows.push(`<tr class="tshr${ade}"><td>${esc(t)}</td><td class="t">TSH</td>${me ? me.v.map(sv).join('') : '<td class="mut">–</td>'.repeat(3)}<td>${me ? nol([me]) : ''}</td></tr>`);
        sl.sort((x, y) => Math.min(...x.v) - Math.min(...y.v) || x.name.localeCompare(y.name)).forEach((w) => {
          rows.push(`<tr class="str${ade}"><td class="t">${esc(w.name)}</td><td class="t">${esc(w.store || '–')}</td>${w.v.map(sv).join('')}<td class="${nol([w]) ? 'bad' : 'mut'}">${nol([w])}</td></tr>`);
        });
      });
    });
    rows.push(`<tr class="tot"><td>Total Bali Nusra</td><td>${L.length} leader</td>${avg(L)}<td>${nol(L)}</td></tr>`);
    $('tWfl').innerHTML = table(['TSH / Leader', 'Store', 'WFL', 'REACT (SL)', 'REACT (IC)', 'Nilai 0'], rows);
  }

  function perMod(list) {
    const m = new Map();
    list.forEach((p) => { const b = D.bus.find((x) => x.bu === p.bu); if (!p.st || p.st === 'S') return;
      b.mods.forEach((name, i) => { const o = m.get(name) || { bus: new Set(), v: [], miss: 0 }; o.bus.add(BUN[p.bu]); const v = p.sc[i]; if (v == null) o.miss++; else o.v.push(v); m.set(name, o); }); });
    const rows = [...m.entries()].sort((a, b) => b[1].bus.size - a[1].bus.size || a[0].localeCompare(b[0])).map(([n, o]) => {
      const av = avgOf(o.v), lo = o.v.filter((x) => x < D.pass).length;
      return `<tr><td class="t">${esc(n)}</td><td class="t mut">${[...o.bus].join(', ')}</td><td>${o.v.length}</td><td class="${scCls(av)}">${f1(av)}</td><td>${o.v.length ? Math.min(...o.v) : '–'}</td><td class="${lo ? 'bad' : 'mut'}">${lo}</td><td class="${o.miss ? 'warn' : 'mut'}">${o.miss}</td></tr>`;
    });
    $('tPerMod').innerHTML = table(['Modul', 'Bisnis unit', 'Sudah isi', 'Rata²', 'Terendah', '&lt; ' + D.pass, 'Belum isi'], rows);
  }

  function note(p) {
    const b = D.bus.find((x) => x.bu === p.bu);
    if (!p.st) return 'Belum ada Unique ID / akses modul';
    if (p.st === 'S') return 'Belum mulai satu modul pun';
    const lo = b.mods.filter((_, i) => p.sc[i] != null && p.sc[i] < D.pass).map((n, j) => n);
    const miss = b.mods.filter((_, i) => p.sc[i] == null);
    return [lo.length ? 'Di bawah ' + D.pass + ': ' + lo.map((n) => n + ' (' + p.sc[b.mods.indexOf(n)] + ')').join(', ') : '', miss.length ? 'Belum isi: ' + miss.join(', ') : ''].filter(Boolean).join(' · ');
  }
  function follow(list) {
    const rows = [], L0 = list.filter((p) => p.st !== 'P'), ord = { N: 0, O: 1, S: 2, X: 3 };
    byArea(L0).forEach(([ar, L]) => {
      rows.push(`<tr class="ter"><td>${ar}</td><td colspan="5">${L.length} ERO</td></tr>`);
      L.sort((a, b) => a.tsh.localeCompare(b.tsh) || ord[st(a)] - ord[st(b)] || a.store.localeCompare(b.store)).forEach((p) => {
        const b = D.bus.find((x) => x.bu === p.bu);
        rows.push(`<tr class="${p.tsh === ADE ? 'ade' : ''}"><td class="t">${esc(p.name)}</td><td class="t">${esc(p.store)}</td><td class="t">${esc(p.tsh)}</td><td><span class="pill p-${st(p)}">${SN[st(p)]}</span></td><td>${p.ak}/${b.tot}</td><td class="t">${esc(note(p))}</td></tr>`);
      });
    });
    rows.push(`<tr class="tot"><td>Total Bali Nusra</td><td colspan="5">${L0.length} ERO perlu tindak lanjut</td></tr>`);
    $('tFollow').innerHTML = L0.length ? table(['Nama', 'Store', 'TSH', 'Status', 'Akses', 'Catatan'], rows) : '<p class="lb-note">Semua ERO di filter ini sudah lulus.</p>';
  }

  function detail(list) {
    const present = D.bus.filter((b) => list.some((p) => p.bu === b.bu));
    if (!present.length) { $('fDetBu').innerHTML = ''; $('tDetail').innerHTML = ''; return; }
    if (!present.some((b) => b.bu === S.detBu)) S.detBu = (present.find((b) => b.bu === (S.tsh === ADE || S.tsh === 'ALL' ? 'IBOX' : '')) || present[0]).bu;
    chips($('fDetBu'), present.map((b) => [b.bu, BUN[b.bu]]), S.detBu, (v) => { S.detBu = v; });
    const b = D.bus.find((x) => x.bu === S.detBu), q = S.q.toLowerCase();
    const L0 = list.filter((p) => p.bu === b.bu && (!q || (p.name + ' ' + p.store).toLowerCase().includes(q)));
    const rows = [], modAvg = (L) => b.mods.map((_, i) => avgOf(L.map((p) => p.sc[i])));
    byArea(L0).forEach(([ar, L]) => {
      rows.push(`<tr class="ter"><td>${ar}</td><td></td><td>${L.length} ERO</td><td></td>${modAvg(L).map((v) => `<td>${f1(v)}</td>`).join('')}<td>${f1(stats(L).avg)}</td></tr>`);
      L.sort((a, c) => a.tsh.localeCompare(c.tsh) || a.store.localeCompare(c.store) || (avgOf(c.sc) || 0) - (avgOf(a.sc) || 0)).forEach((p) => {
        const a = avgOf(p.sc);
        rows.push(`<tr class="${p.tsh === ADE ? 'ade' : ''}"><td class="t">${esc(p.name)}</td><td class="t">${esc(p.store)}</td><td><span class="pill p-${st(p)}">${SN[st(p)]}</span></td><td>${p.ak}/${b.tot}</td>${p.sc.map((v) => `<td class="${scCls(v)}">${v == null ? '–' : v}</td>`).join('')}<td class="${scCls(a)}">${f1(a)}</td></tr>`);
      });
    });
    rows.push(`<tr class="tot"><td>Total Bali Nusra</td><td></td><td>${L0.length} ERO</td><td></td>${modAvg(L0).map((v) => `<td>${f1(v)}</td>`).join('')}<td>${f1(stats(L0).avg)}</td></tr>`);
    $('tDetail').innerHTML = table(['Nama', 'Store', 'Status', 'Akses', ...b.mods.map(esc), 'Rata²'], rows);
  }

  function render() {
    const tshs = [...new Set(D.people.map((p) => p.tsh))].sort((a, b) => (a === ADE ? -1 : b === ADE ? 1 : a.localeCompare(b)));
    chips($('fTsh'), [['ALL', 'Semua TSH'], ...tshs.map((t) => [t, t])], S.tsh, (v) => { S.tsh = v; });
    chips($('fBu'), [['ALL', 'Semua'], ...D.bus.map((b) => [b.bu, BUN[b.bu] || b.bu])], S.bu, (v) => { S.bu = v; });
    const L = filt(); kpis(L); perTsh(L); wflT(); perMod(L); follow(L); detail(L);
  }

  // ---------- Capture HD: tabel utuh (semua baris & kolom) jadi PNG tajam untuk WhatsApp.
  // Canvas di HP Android gagal diam-diam di atas ±16 jt piksel, jadi tabel panjang dipecah jadi beberapa gambar (header diulang).
  const cap = { blobs: [], names: [], urls: [], busy: false };
  const toBlob = (cv) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('gambar terlalu besar untuk HP ini'))), 'image/png'));
  async function capture(id) {
    const wrap = $(id), t = wrap.querySelector('table'); if (!t) throw new Error('tabel kosong');
    const title = wrap.closest('.lb-card').querySelector('h2').firstChild.textContent.trim();
    const sub = 'Learning Balnus · ' + (S.tsh === 'ALL' ? 'Semua TSH' : 'TSH ' + S.tsh) + (id === 'tWfl' ? '' : ' · ' + (S.bu === 'ALL' ? 'Semua bisnis unit' : BUN[S.bu])) + (id === 'tDetail' ? ' · Modul ' + BUN[S.detBu] : '');
    const upd = $('lbAsof').textContent;  // baris update sheet ikut di tiap gambar
    const F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif', PAD = 8, LH = 22, TOP = 90;
    const c0 = document.createElement('canvas').getContext('2d');
    const rows = Array.from(t.rows).map((tr) => ({ cls: tr.className, head: tr.parentElement.tagName === 'THEAD', cells: Array.from(tr.cells).map((td) => ({ t: td.textContent.trim(), span: td.colSpan || 1, left: td.cellIndex === 0 || td.classList.contains('t') || td.colSpan > 1, color: getComputedStyle(td).color, bold: +getComputedStyle(td).fontWeight >= 700 })) }));
    const nc = Math.max(...rows.map((r) => r.cells.reduce((s, c) => s + c.span, 0))), W = Array(nc).fill(40);
    rows.forEach((r) => { let i = 0; r.cells.forEach((c) => { if (c.span === 1) { c0.font = (c.bold || r.head ? '700 ' : '400 ') + '13px ' + F; W[i] = Math.max(W[i], Math.min(c0.measureText(c.t).width + PAD * 2, i === 0 ? 300 : 420)); } i += c.span; }); });
    const tw = W.reduce((s, x) => s + x, 0);
    c0.font = '400 12px ' + F; const sw = c0.measureText(sub).width; c0.font = '700 12.5px ' + F;
    const w = Math.max(tw, 560, sw + 16, c0.measureText(upd).width + 16) + 32;
    const hAll = TOP + rows.length * LH + 24;  // satu gambar selama masih bisa ≥ 2x, kalau tidak dipecah
    const sc = Math.max(1.5, Math.min(3, 5000 / w, Math.max(2, Math.sqrt(11e6 / (w * hAll))))), maxH = Math.min(11e6 / (w * sc * sc), 11000 / sc);
    const head = rows.filter((r) => r.head), body = rows.filter((r) => !r.head);
    const per = Math.max(10, Math.floor((maxH - TOP - 24) / LH) - head.length), parts = [];
    const even = Math.ceil(body.length / Math.ceil(body.length / per));  // bagi rata, supaya gambar terakhir tidak cuma 1-2 baris
    for (let i = 0; i < body.length; i += even) parts.push(body.slice(i, i + even));
    if (!parts.length) parts.push([]);
    const out = [];
    for (let k = 0; k < parts.length; k++) {
      const rs = head.concat(parts[k]), h = TOP + rs.length * LH + 24, cv = document.createElement('canvas');
      cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext('2d'); g.scale(sc, sc);
      g.fillStyle = '#0f131c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff8c42'; g.fillRect(16, 16, 4, 58);
      g.fillStyle = '#f4f0ee'; g.font = '800 18px ' + F; g.fillText(title + (parts.length > 1 ? ` (${k + 1}/${parts.length})` : ''), 28, 33);
      g.fillStyle = '#9aa3b2'; g.font = '400 12px ' + F; g.fillText(sub, 28, 52);
      g.fillStyle = '#ffb27a'; g.font = '700 12.5px ' + F; g.fillText(upd, 28, 70);
      let y = TOP;
      rs.forEach((r) => {
        const bg = r.head ? '#1b2130' : /ter/.test(r.cls) ? '#4a3220' : /tshr/.test(r.cls) ? (/ade/.test(r.cls) ? '#3a2a1c' : '#202838') : /tot/.test(r.cls) ? '#1b2130' : /ade/.test(r.cls) ? '#231d18' : '#141925';
        g.fillStyle = bg; g.fillRect(16, y, tw, LH);
        if (/ade/.test(r.cls)) { g.fillStyle = '#ff8c42'; g.fillRect(16, y, 3, LH); }
        g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(16, y + LH - 1, tw, 1);
        let x = 16, i = 0;
        r.cells.forEach((c) => {
          const cw = W.slice(i, i + c.span).reduce((s, v) => s + v, 0);
          g.font = (c.bold || r.head ? '700 ' : '400 ') + (r.head ? '11.5px ' : '13px ') + F; g.fillStyle = /ter/.test(r.cls) ? '#ffd2b0' : c.color;
          let s = c.t; const mx = cw - PAD * 2; while (s.length > 1 && g.measureText(s).width > mx) s = s.slice(0, -2) + '…';
          g.textAlign = c.left ? 'left' : 'right'; g.fillText(s, c.left ? x + PAD : x + cw - PAD, y + 15); x += cw; i += c.span;
        });
        g.textAlign = 'left'; y += LH;
      });
      out.push(await toBlob(cv));
    }
    const base = ('learning-balnus-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return { blobs: out, names: out.map((_, k) => base + (out.length > 1 ? '-' + (k + 1) : '') + '.png') };
  }
  const popMsg = (t) => { $('capMsg').textContent = t; };
  const popBtns = (on) => $('capPop').querySelectorAll('.lb-popbt button').forEach((b) => { b.disabled = !on; });
  document.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-cap]');
    if (c) {
      if (cap.busy) return;
      cap.busy = true; c.disabled = true; c.setAttribute('aria-busy', 'true'); c.textContent = 'Memproses…';
      cap.urls.forEach((u) => URL.revokeObjectURL(u)); cap.urls = [];
      $('capImgs').innerHTML = '<div class="lb-spin" aria-hidden="true"></div>'; popBtns(false); popMsg('Membuat gambar tabel…'); $('capPop').hidden = false;
      await new Promise((r) => setTimeout(r, 60));  // beri waktu layar menampilkan status sebelum menggambar
      try {
        const r = await capture(c.dataset.cap); Object.assign(cap, r);
        cap.urls = r.blobs.map((b) => URL.createObjectURL(b));
        $('capImgs').innerHTML = cap.urls.map((u, k) => `<img src="${u}" alt="Gambar tabel ${k + 1}">`).join('');
        popBtns(true); popMsg(r.blobs.length > 1 ? `Selesai, tabel panjang jadi ${r.blobs.length} gambar.` : 'Selesai, gambar siap dibagikan.');
        c.textContent = '✓ Selesai';
      } catch (err) {
        $('capImgs').innerHTML = ''; popMsg('Gagal membuat gambar: ' + (err.message || err) + '. Coba lagi.'); c.textContent = '⚠ Gagal';
      } finally {
        cap.busy = false; c.disabled = false; c.removeAttribute('aria-busy');
        setTimeout(() => { c.textContent = 'Capture HD'; }, 2500);
      }
      return;
    }
    const a = e.target.closest('[data-capact]'); if (!a) return;
    const act = a.dataset.capact;
    if (act === 'close') { $('capPop').hidden = true; return; }
    if (!cap.blobs.length) return;
    const files = cap.blobs.map((b, k) => new File([b], cap.names[k], { type: 'image/png' }));
    try {
      if (act === 'share') { if (navigator.canShare && navigator.canShare({ files })) await navigator.share({ files }); else popMsg('Browser ini belum bisa membagikan gambar, pakai Simpan PNG.'); }
      if (act === 'save') { cap.blobs.forEach((b, k) => { const l = document.createElement('a'); l.href = cap.urls[k]; l.download = cap.names[k]; document.body.appendChild(l); l.click(); l.remove(); }); popMsg(files.length > 1 ? files.length + ' gambar disimpan.' : 'Gambar disimpan.'); }
      if (act === 'copy') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': cap.blobs[0] })]); popMsg(files.length > 1 ? 'Gambar 1 disalin. Untuk semua gambar, pakai Bagikan atau Simpan PNG.' : 'Gambar disalin, tinggal tempel di WhatsApp.'); }
    } catch (err) { if (err && err.name !== 'AbortError') popMsg('Tidak bisa: ' + (err.message || err)); }
  });
  $('capPop').addEventListener('click', (e) => { if (e.target.id === 'capPop') $('capPop').hidden = true; });
  $('fSearch').addEventListener('input', (e) => { S.q = e.target.value; detail(filt()); });

  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  fetch('data/learning.json?v=' + Date.now(), { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
    D = j;
    // semua jam ditampilkan dalam WITA (UTC+8)
    const wita = (iso) => { const d = new Date(Date.parse(iso) + 8 * 36e5); return isNaN(d) ? '' : `${d.getUTCDate()} ${BLN[d.getUTCMonth()]} ${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, '0')}.${String(d.getUTCMinutes()).padStart(2, '0')} WITA`; };
    const sh = j.sheets || [];
    const when = (x) => (x.date_only ? wita(x.written + 'T00:00:00+08:00').replace(/ \d\d\.\d\d WITA$/, '') : wita(x.written));
    $('lbAsof').textContent = 'Update di sheet: ' + (sh.length ? sh.map((x) => (/Quiz/.test(x.name) ? 'Quiz ' : 'Database Ayu ') + when(x)).join(' · ') : wita(j.updated));
    render(); $('dash-loading').classList.add('is-done');
  }).catch((e) => { $('dash-loading').querySelector('.dl-st').textContent = 'Gagal memuat data (' + e.message + '). Coba buka lagi.'; });
})();
