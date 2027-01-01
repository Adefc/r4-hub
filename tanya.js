// Asisten data di Beranda (1 Jan 2027, Adee): tanya cepat tanpa AI, jawab dari data yang sudah terbuka setelah login.
// Tidak ada panggilan keluar. Angka dari ar-day.js (window.r4DayData) dan teks kartu dashboard ([data-kpi], [data-asof]).
(function (G) {
  // kata kunci -> jenis pertanyaan; urutan penting: menu spesifik dulu, lalu umum
  const RULES = [
    ['tradein', /trade|tukar\s*tambah|\bti\b/],
    ['bolttech', /bol+t+(e?c?h|e?k)|tecpro|proteksi/],
    ['operator', /operator|indosat|telkomsel|\btsel\b|\bisat\b|\bxl\b|paket|kartu perdana/],
    ['acc', /\bacc\b|aksesori|sob\s*%?\s*acc/],
    ['financing', /financ|kredit|\bcnp\b|cicilan|\bfin\b|paylater|kredivo|akulaku|indodana/],
    ['racing', /racing|rank|peringkat|leaderboard/],
    ['google', /google|review|ulasan|rating/],
    ['learning', /learning|quiz|kuis|wfl/],
    ['rendah', /rendah|terendah|paling kecil|paling jelek|bawah standar|kejar|lemah/],
    ['tanggal', /s\/d|sampai tanggal|tanggal berapa|update terakhir|terakhir update|kapan|data terakhir/],
    ['ringkasan', /pencapaian|ringkas|rekap|semua|hari ini|kemarin|summary|achievement/],
  ];
  function match(q) {
    const s = String(q || '').toLowerCase();
    const hit = RULES.find(([, re]) => re.test(s));
    return hit ? hit[0] : null;
  }
  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = { match }; return; }

  const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const lab = (k) => `${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}`;
  const pct = (a, b, d = 1) => (b ? ((a / b) * 100).toFixed(d).replace('.', ',') + '%' : '–');
  const num = (n) => Math.round(n || 0).toLocaleString('id-ID');
  const rp = (n) => 'Rp ' + (n >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' M' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : num(n));
  const card = (k) => { const el = document.querySelector(`[data-kpi="${k}"]`); return el ? el.textContent.trim() : ''; };
  const asof = (k) => { const el = document.querySelector(`[data-asof="${k}"]`); return el ? el.textContent.trim() : ''; };

  // hari terakhir berisi data + jumlah MTD per store dari peta {tanggal: {kode: {...}}}
  function sums(map, mapS, fields) {
    const last = Object.keys(map).filter((k) => Object.values(mapS[k] || {}).some((o) => fields.some((f) => o[f]))).sort().pop();
    if (!last) return null;
    const mon = last.slice(0, 7), tot = {}, st = {};
    Object.keys(mapS).filter((k) => k.slice(0, 7) === mon && k <= last).forEach((k) => {
      Object.entries(mapS[k]).forEach(([c, o]) => {
        const a = (st[c] = st[c] || {});
        fields.forEach((f) => { a[f] = (a[f] || 0) + (o[f] || 0); tot[f] = (tot[f] || 0) + (o[f] || 0); });
      });
    });
    return { last, day: map[last], tot, st };
  }
  // store dengan rasio a/b MTD terendah (hanya yang punya penyebut)
  function lowest(S, a, b, names) {
    const L = Object.entries(S.st).filter(([, o]) => o[b] > 0).sort((x, y) => x[1][a] / x[1][b] - y[1][a] / y[1][b]);
    return L.length ? `${names[L[0][0]] || L[0][0]} ${pct(L[0][1][a], L[0][1][b])}` : '–';
  }

  const A = {
    bolttech(D) {
      const S = sums(D.bolt, D.boltS, ['dev', 'tec']);
      if (!S) return 'Data Bolttech belum ada.';
      return `AR Bolttech ${lab(S.last)}: ${pct(S.day.tec, S.day.dev)} (${num(S.day.tec)} TecPro / ${num(S.day.dev)} device)\n` +
        `MTD: ${pct(S.tot.tec, S.tot.dev)}, standar 35%\nStore terendah MTD: ${lowest(S, 'tec', 'dev', D.names)}` +
        (card('bolttech') ? `\nKartu: ${card('bolttech')}` : '');
    },
    operator(D) {
      const S = sums(D.op, D.opS, ['dev', 'qty']);
      if (!S) return 'Data Operator belum ada.';
      return `AR Operator ${lab(S.last)}: ${pct(S.day.qty, S.day.dev)} (${num(S.day.qty)} paket / ${num(S.day.dev)} device), revenue ${rp(S.day.rev)}\n` +
        `MTD: ${pct(S.tot.qty, S.tot.dev)}, standar 30%\nStore terendah MTD: ${lowest(S, 'qty', 'dev', D.names)}` +
        (card('operator') ? `\nKartu: ${card('operator')}` : '');
    },
    acc(D) {
      const S = sums(D.acc, D.accS, ['acc_q', 'dev', 'acc_v', 'omset']);
      if (!S) return 'Data Aksesoris belum ada.';
      return `Acc ${lab(S.last)}: AR ${pct(S.day.acc_q, S.day.dev, 0)}, SOB% ${pct(S.day.acc_v, S.day.omset)}\n` +
        `MTD: AR ${pct(S.tot.acc_q, S.tot.dev, 0)} (standar 180%), SOB% ${pct(S.tot.acc_v, S.tot.omset)} (standar 8%)\n` +
        `Store terendah MTD: AR ${lowest(S, 'acc_q', 'dev', D.names)} · SOB ${lowest(S, 'acc_v', 'omset', D.names)}`;
    },
    financing(D) {
      const S = sums(D.fin, D.finS, ['sales', 'fn', 'cnp', 'ti']);
      if (!S) return 'Data Financing belum ada.';
      return `Financing ${lab(S.last)}: ${pct(S.day.fn, S.day.sales)} (${rp(S.day.fn)} dari ${rp(S.day.sales)}), CNP ${pct(S.day.cnp, S.day.sales)}\n` +
        `MTD: financing ${pct(S.tot.fn, S.tot.sales)}, CNP ${pct(S.tot.cnp, S.tot.sales)} (standar 3%), trade-in ${num(S.tot.ti)} unit\n` +
        `CNP terendah MTD: ${lowest(S, 'cnp', 'sales', D.names)}\n` + A.tradein(D, true);
    },
    tradein(D, short) {
      const S = sums(D.fin, D.finS, ['sales', 'ti']);
      if (!S) return 'Data trade-in belum ada.';
      const zero = Object.keys(D.names).filter((c) => !(S.st[c] && S.st[c].ti)).map((c) => D.names[c]);
      const z = zero.length ? `Belum ada trade-in bulan ini: ${zero.join(', ')}` : 'Semua store sudah ada trade-in bulan ini.';
      if (short) return z;
      const day = Object.entries(D.finS[S.last] || {}).filter(([, o]) => o.ti).map(([c, o]) => `${D.names[c] || c} (${num(o.ti)})`);
      return `Trade-in ${lab(S.last)}: ${num(S.day.ti)} unit${day.length ? ' dari ' + day.join(', ') : ''}\nMTD: ${num(S.tot.ti)} unit\n${z}`;
    },
    racing: () => card('racing-apple') ? `Racing Apple: ${card('racing-apple')} (${asof('racing-apple')})` : 'Angka Racing Apple belum termuat.',
    google: () => card('google-review') ? `Google Review: ${card('google-review')} (${asof('google-review')})` : 'Angka Google Review belum termuat.',
    learning: () => card('learning') ? `Learning: ${card('learning')} (${asof('learning')})` : 'Angka Learning belum termuat.',
    rendah(D) {
      const out = [];
      const b = sums(D.bolt, D.boltS, ['dev', 'tec']); if (b) out.push(`AR Bolttech: ${lowest(b, 'tec', 'dev', D.names)}`);
      const o = sums(D.op, D.opS, ['dev', 'qty']); if (o) out.push(`AR Operator: ${lowest(o, 'qty', 'dev', D.names)}`);
      const a = sums(D.acc, D.accS, ['acc_q', 'dev', 'acc_v', 'omset']); if (a) out.push(`AR Acc: ${lowest(a, 'acc_q', 'dev', D.names)}`, `SOB% Acc: ${lowest(a, 'acc_v', 'omset', D.names)}`);
      const f = sums(D.fin, D.finS, ['sales', 'cnp']); if (f) out.push(`SOB CNP: ${lowest(f, 'cnp', 'sales', D.names)}`);
      return out.length ? 'Store terendah MTD per menu:\n' + out.map((x) => '• ' + x).join('\n') : 'Data belum ada.';
    },
    tanggal: () => ['racing-apple:Racing Apple', 'google-review:Google Review', 'financing:Financing', 'operator:Operator', 'bolttech:Bolttech', 'aksesoris:Aksesoris', 'learning:Learning']
      .map((x) => { const [k, n] = x.split(':'); return `• ${n}: ${asof(k) || '–'}`; }).join('\n'),
    ringkasan: () => {
      const L = [['racing-apple', 'Racing Apple'], ['google-review', 'Google Review'], ['financing', 'Financing'], ['operator', 'Operator'], ['bolttech', 'Bolttech'], ['aksesoris', 'Aksesoris']]
        .map(([k, n]) => card(k) && `• ${n}: ${card(k).replace(/^Ade · /, '').replace(/\n/g, ' · ')}${asof(k) ? ` (${asof(k)})` : ''}`).filter(Boolean);
      return L.length ? 'Ringkasan area Ade:\n' + L.join('\n') : 'Angka kartu belum termuat, coba lagi sebentar.';
    },
  };
  const HELP = 'Saya bisa jawab: ringkasan semua menu, AR Bolttech, AR Operator, AR & SOB Acc, financing/CNP, trade-in, Racing Apple, Google Review, store terendah, dan data s/d tanggal berapa. Pertanyaan lain bisa lewat "Tanya Claude di chat".';
  const CHIPS = [['Ringkasan', 'ringkasan'], ['AR Bolttech', 'bolttech'], ['AR Operator', 'operator'], ['Acc', 'acc'], ['Financing & CNP', 'financing'],
    ['Trade-in nol', 'tradein'], ['Store terendah', 'rendah'], ['Racing Apple', 'racing'], ['Google Review', 'google'], ['Data s/d', 'tanggal']];

  async function answer(kind) {
    if (!kind) return HELP;
    const f = A[kind];
    const needData = f.length > 0;
    if (!needData) return f();
    if (!G.r4DayData) return 'Data belum siap, coba lagi sebentar.';
    try { return f(await G.r4DayData()); } catch (e) { return 'Data belum bisa dibaca, coba muat ulang halaman.'; }
  }

  G.r4Tanya = { match, answer };  // untuk cek di konsol

  // ---- panel ----
  const fab = document.querySelector('.ask-fab');
  if (!fab) return;
  const wrap = document.createElement('div');
  wrap.className = 'ask-wrap'; wrap.hidden = true;
  wrap.innerHTML = `<div class="ask-scrim"></div>
    <section class="ask-sheet glass" role="dialog" aria-modal="true" aria-labelledby="askTitle">
      <header class="ask-head"><h3 id="askTitle">Tanya data</h3><button type="button" class="ask-x" aria-label="Tutup">×</button></header>
      <div class="ask-log" aria-live="polite"></div>
      <div class="ask-chips"></div>
      <form class="ask-form"><input class="ask-in" type="text" enterkeyhint="send" autocomplete="off" placeholder="Tanya, mis. AR Bolttech" aria-label="Pertanyaan" />
        <button type="submit" class="ask-send" aria-label="Kirim"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
      <a class="ask-link" href="https://claude.ai/messages" target="_blank" rel="noopener noreferrer">Tanya Claude di chat ↗</a>
    </section>`;
  document.body.appendChild(wrap);
  const log = wrap.querySelector('.ask-log'), inp = wrap.querySelector('.ask-in');
  const say = (who, text) => { const p = document.createElement('div'); p.className = 'ask-msg ask-msg--' + who; p.textContent = text; log.appendChild(p); log.scrollTop = log.scrollHeight; };
  const ask = async (q, kind) => { say('me', q); say('bot', await answer(kind === undefined ? match(q) : kind)); };
  CHIPS.forEach(([t, k]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ask-chip'; b.textContent = t; b.onclick = () => ask(t, k); wrap.querySelector('.ask-chips').appendChild(b); });
  wrap.querySelector('.ask-form').addEventListener('submit', (e) => { e.preventDefault(); const q = inp.value.trim(); if (!q) return; inp.value = ''; ask(q); });
  const close = () => { wrap.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.focus(); };
  wrap.querySelector('.ask-x').onclick = close;
  wrap.querySelector('.ask-scrim').onclick = close;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wrap.hidden) close(); });
  fab.addEventListener('click', () => {
    wrap.hidden = false; fab.setAttribute('aria-expanded', 'true');
    if (!log.childElementCount) say('bot', 'Halo, pilih pertanyaan cepat di bawah atau ketik sendiri. ' + HELP.split('. ')[0].replace('Saya bisa jawab: ', 'Contoh: ') + '.');
    if (matchMedia('(hover: hover)').matches) inp.focus();  // di HP jangan langsung buka keyboard
  });
})(typeof window !== 'undefined' ? window : globalThis);
