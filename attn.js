// "Toko yang butuh perhatian": 11 store Ade, tiap instrumen satu kolom, sel merah = tertinggal.
// Aturan merah (tanpa target resmi = di bawah rata-rata MTD Ade, sama dengan warna kartu harian):
//   AR Acc, SOB% Acc, AR Operator, AR Bolttech: nilai hari data terakhir < rata-rata MTD Ade
//   Trade-in: 0 unit di hari data terakhir · CNP SOB: MTD < 3% (target dashboard Financing)
//   Financing: MTD % < rata-rata MTD Ade · Google review: ada ulasan bintang 1–3 di tanggal ulasan terakhir
(function () {
  const box = document.getElementById('attnCard');
  if (!box) return;
  const TSH = 'Ade';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const lab = (k) => (k ? `${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}` : '–');
  const get = (u, csv) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? (csv ? r.text() : r.json()) : null)).catch(() => null);
  const rows = (j) => (Array.isArray(j) ? j : j && j.rows) || [];
  const pc = (v) => (v == null || !isFinite(v) ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
  const div = (a, b) => (b ? a / b : null);
  function parseCSV(t) {  // RFC 4180: kutip ganda, koma & baris baru di dalam kutip
    if (!t) return [];
    const out = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); out.push(row); }
    const h = out.shift() || [];
    return out.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
  }
  const words = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !['IBOX', 'BALI', 'MALL', 'STORE'].includes(w));

  Promise.all([
    get('operator/data/stores.json'), get('operator/data/storedaily.json'), get('acc/data/acc.json'),
    get('bolttech/data/stores.json'), get('bolttech/data/info.json'),
    get('financing/data/sites.csv', 1), get('financing/data/trx.csv', 1), get('financing/data/ti.csv', 1),
    get('google-review/data/newreviews.csv', 1),
  ]).then(([os, od, ac, bs, bi, fsites, ftrx, fti, gnew]) => {
    const mine = rows(os).filter((s) => s.tsh === TSH && (!s.operator || s.operator === 'SEMUA'));
    if (!mine.length) { box.hidden = true; return; }
    // shortcut: nama pendek 11 store Ade ditulis tetap; store baru tampil dengan nama panjangnya
    const SHORT = { X008: 'Lippo Kuta', X009: 'Teuku Umar', X061: 'TSM', X103: 'Gatsu', X109: 'Living World', X113: 'Kuta Square',
      X130: 'Seminyak Village', X136: 'Dewata Udayana', X140: 'Discovery', X162: 'Gianyar', X181: 'Imam Bonjol' };
    const st = mine.map((s) => ({ code: s.code, full: s.store || s.code, n: SHORT[s.code] || (s.store || s.code).replace(/^IBOX\s+/i, '') })).sort((a, b) => a.n.localeCompare(b.n));
    const codes = new Set(st.map((s) => s.code));
    const C = {};  // kolom: {k: tanggal, v: {code: [nilai teks, merah?]}}
    const lastOf = (list) => list.reduce((m, x) => (x > m ? x : m), '');

    // AR & SOB% Acc
    const acc = rows(ac).filter((r) => codes.has(r.code));
    const ka = lastOf(acc.map((r) => r.date));
    const accM = acc.filter((r) => r.date.slice(0, 7) === ka.slice(0, 7) && r.date <= ka).reduce((t, r) => { ['acc_q', 'dev', 'acc_v', 'omset'].forEach((k) => { t[k] += r[k]; }); return t; }, { acc_q: 0, dev: 0, acc_v: 0, omset: 0 });
    C.ar = { h: 'AR Acc', k: ka, v: {} }; C.sob = { h: 'SOB% Acc', k: ka, v: {} };
    acc.filter((r) => r.date === ka).forEach((r) => {
      const a = div(r.acc_q, r.dev), s = div(r.acc_v, r.omset);
      C.ar.v[r.code] = [pc(a), a != null && a < div(accM.acc_q, accM.dev)];
      C.sob.v[r.code] = [pc(s), s != null && s < div(accM.acc_v, accM.omset)];
    });

    // AR Operator (paket / device hari data terakhir)
    const opd = rows(od).filter((r) => codes.has(r.code));
    const ko = lastOf(opd.map((r) => r.date));
    const opM = opd.filter((r) => r.date.slice(0, 7) === ko.slice(0, 7) && r.date <= ko).reduce((t, r) => { t.q += r.qty_all || 0; t.d += r.dev || 0; return t; }, { q: 0, d: 0 });
    C.op = { h: 'AR Operator', k: ko, v: {} };
    opd.filter((r) => r.date === ko).forEach((r) => { const a = div(r.qty_all || 0, r.dev || 0); C.op.v[r.code] = [a == null ? '0 device' : pc(a), a != null && a < div(opM.q, opM.d)]; });

    // AR Bolttech (TecPro / device, dd = "device/tecpro" per hari)
    const bst = rows(bs).filter((s) => codes.has(s.code) && s.dd);
    const month = ((rows(bi)[0] || {}).cutoff || '').slice(0, 7);
    let kbDay = 0; const bM = { t: 0, d: 0 };
    bst.forEach((s) => { const dd = s.dd.split(';'); kbDay = Math.max(kbDay, dd.length); dd.forEach((x) => { const [d, t] = x.split('/').map(Number); bM.d += d || 0; bM.t += t || 0; }); });
    const kb = month && kbDay ? `${month}-${String(kbDay).padStart(2, '0')}` : '';
    C.bt = { h: 'AR Bolttech', k: kb, v: {} };
    bst.forEach((s) => { const [d, t] = (s.dd.split(';')[kbDay - 1] || '0/0').split('/').map(Number); const a = div(t || 0, d || 0); C.bt.v[s.code] = [a == null ? '0 device' : t ? pc(a) : '0 TecPro', a != null && a < div(bM.t, bM.d)]; });

    // Financing, CNP, Trade-in (MTD s/d tanggal data terakhir)
    const sites = new Set(parseCSV(fsites).filter((s) => s.tsh === TSH).map((s) => s.site));
    const trx = parseCSV(ftrx).filter((r) => codes.has(r.site) || sites.has(r.site));
    const kf = lastOf(trx.map((r) => r.date));
    const FINK = ['hci', 'ind', 'kdv', 'akl', 'spl', 'fo'];
    const fs = {}; const fT = { s: 0, f: 0 };
    trx.filter((r) => r.date.slice(0, 7) === kf.slice(0, 7) && r.date <= kf).forEach((r) => {
      const o = (fs[r.site] = fs[r.site] || { s: 0, f: 0, c: 0 });
      const f = FINK.reduce((t, k) => t + (+r['a_' + k] || 0), 0);
      o.s += +r.sales || 0; o.f += f; o.c += +r.a_onl || 0; fT.s += +r.sales || 0; fT.f += f;
    });
    const tiM = {};
    parseCSV(fti).filter((r) => r.date === kf).forEach((r) => { tiM[r.site] = (tiM[r.site] || 0) + (+r.ti_q || 0); });  // hari data terakhir saja
    C.ti = { h: 'Trade-in', k: kf, v: {} }; C.cnp = { h: 'CNP SOB', k: kf, v: {} }; C.fin = { h: 'Financing', k: kf, v: {} };
    st.forEach(({ code }) => {
      const o = fs[code]; if (!o) return;
      const ti = tiM[code] || 0, cnp = div(o.c, o.s), fin = div(o.f, o.s);
      C.ti.v[code] = [`${ti} unit`, ti === 0];
      C.cnp.v[code] = [pc(cnp), cnp != null && cnp < 0.03];
      C.fin.v[code] = [pc(fin), fin != null && fin < div(fT.f, fT.s)];
    });

    // Google review: ulasan bintang 1–3 di tanggal ulasan terakhir (nama store dicocokkan per kata)
    const rev = parseCSV(gnew);
    const kg = lastOf(rev.map((r) => r.date));
    C.gr = { h: 'Google ★1–3', k: kg, v: {} };
    const match = (name) => { let best = null, sc = 0; st.forEach((s) => { const w = words(s.full + ' ' + s.n), n = words(name).filter((x) => w.includes(x)).length; if (n > sc) { sc = n; best = s.code; } }); return best; };
    const grStores = new Map();
    rev.forEach((r) => { const c = match(r.store); if (c) grStores.set(c, 1); });
    st.forEach(({ code }) => { if (grStores.has(code)) C.gr.v[code] = ['0', false]; });
    rev.filter((r) => r.date === kg && +r.stars <= 3).forEach((r) => { const c = match(r.store); if (!c) return; const n = (+((C.gr.v[c] || ['0'])[0]) || 0) + 1; C.gr.v[c] = [String(n), true]; });

    const cols = ['ar', 'sob', 'op', 'bt', 'ti', 'cnp', 'fin', 'gr'].map((k) => C[k]);
    const red = st.filter((s) => cols.some((c) => (c.v[s.code] || [])[1])).length;
    const dates = [...new Set(cols.map((c) => c.k).filter(Boolean))];
    const sub = dates.length === 1 ? `data ${lab(dates[0])}` : `Acc ${lab(ka)} · Operator ${lab(ko)} · Bolttech ${lab(kb)} · Financing ${lab(kf)} · Review ${lab(kg)}`;
    const head = `<div class="attn-head"><div><div class="card-eyebrow">TOKO YANG BUTUH PERHATIAN</div>
      <h2 class="card-title">${red} dari ${st.length} store ada yang merah</h2><div class="attn-sub">${sub}</div></div>
      <button type="button" class="btn-mini-pill attn-cap">📷 Capture HD</button></div>`;
    const tbl = `<div class="attn-wrap"><table class="attn"><thead><tr><th>Store</th>${cols.map((c) => `<th>${c.h}</th>`).join('')}</tr></thead><tbody>
      ${st.map((s) => `<tr><td title="${s.full}">${s.n}</td>${cols.map((c) => { const v = c.v[s.code]; return `<td class="${v && v[1] ? 'bad' : ''}">${v ? v[0] : '–'}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><div class="attn-note">Merah: di bawah rata-rata MTD Ade (AR, SOB%, Financing), CNP &lt; 3%, trade-in 0 unit di hari itu, ada ulasan bintang 1–3.</div>`;
    box.innerHTML = head + tbl;
    box.hidden = false;

    box.querySelector('.attn-cap').addEventListener('click', () => {
      const font = getComputedStyle(document.body).fontFamily;
      const mc = document.createElement('canvas').getContext('2d'); mc.font = `600 12px ${font}`;
      const S = 3, PAD = 16, RH = 34, CW = 84, NW = Math.max(150, ...st.map((s) => mc.measureText(s.n).width)) + 18;
      const W = PAD * 2 + NW + CW * cols.length, H = 96 + RH * (st.length + 1) + 34;
      const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
      const c = cv.getContext('2d'); c.scale(S, S);
      c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#ff8c42'; c.font = `700 11px ${font}`; c.fillText('TOKO YANG BUTUH PERHATIAN · ADE FAJRI', PAD, 28);
      c.fillStyle = '#f8fafc'; c.font = `700 19px ${font}`; c.fillText(`${red} dari ${st.length} store ada yang merah`, PAD, 54);
      c.fillStyle = '#94a3b8'; c.font = `500 11px ${font}`; c.fillText(sub, PAD, 74);
      let y = 88;
      c.fillStyle = '#1e2636'; c.fillRect(PAD, y, W - 2 * PAD, RH);
      c.fillStyle = '#cbd5e1'; c.font = `700 11px ${font}`; c.textAlign = 'left'; c.fillText('Store', PAD + 8, y + 22);
      c.textAlign = 'center'; cols.forEach((col, i) => c.fillText(col.h, PAD + NW + CW * i + CW / 2, y + 22));
      st.forEach((s, j) => {
        y += RH;
        c.fillStyle = j % 2 ? '#161d2b' : '#111827'; c.fillRect(PAD, y, W - 2 * PAD, RH);
        c.textAlign = 'left'; c.fillStyle = '#f1f5f9'; c.font = `600 12px ${font}`; c.fillText(s.n, PAD + 8, y + 22);
        c.textAlign = 'center';
        cols.forEach((col, i) => {
          const v = col.v[s.code], x = PAD + NW + CW * i;
          if (v && v[1]) { c.fillStyle = 'rgba(239,68,68,0.28)'; c.fillRect(x + 3, y + 4, CW - 6, RH - 8); }
          c.fillStyle = v && v[1] ? '#fca5a5' : '#f8fafc'; c.font = `700 12.5px ${font}`; c.fillText(v ? v[0] : '–', x + CW / 2, y + 22);
        });
      });
      c.textAlign = 'left'; c.fillStyle = '#64748b'; c.font = `500 10px ${font}`;
      c.fillText('Merah: di bawah rata-rata MTD Ade (AR, SOB%, Financing), CNP < 3%, trade-in 0 unit di hari itu, ulasan bintang 1–3 · Sales Review R4', PAD, H - 12);
      if (window.r4ShowCapture) window.r4ShowCapture(cv, `perhatian-${ka || kf}.png`, 'Toko yang butuh perhatian');
    });
  });
})();
