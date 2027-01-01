// Asisten data di Beranda (1 Jan 2027, Adee): tanya bebas tanpa AI, jawab dari data yang sudah terbuka setelah login.
// Tidak ada panggilan keluar. Angka dari ar-day.js (window.r4DayData) dan teks kartu dashboard ([data-kpi], [data-asof]).
// Pemahaman = kata kunci + toleransi salah ketik + nama store + tanggal/bulan + ingat topik/store pertanyaan sebelumnya.
(function (G) {
  // ---------- pemahaman kalimat (murni, dites di tools/test_tanya.js) ----------
  const TOPICS = {
    bolttech: ['bolttech', 'boltech', 'boltek', 'bolt', 'tecpro', 'proteksi', 'asuransi', 'bt'],
    operator: ['operator', 'opr', 'indosat', 'isat', 'telkomsel', 'tsel', 'xl', 'paket', 'perdana', 'provider'],
    acc: ['acc', 'aksesori', 'aksesoris', 'asesoris', 'accessories', 'accessory', 'casing', 'charger'],
    financing: ['financing', 'finance', 'fin', 'kredit', 'cicilan', 'leasing', 'hci', 'kredivo', 'akulaku', 'indodana', 'paylater', 'spaylater'],
    cnp: ['cnp', 'pickup'],
    tradein: ['tradein', 'trade', 'ti', 'tukar'],
    sales: ['sales', 'omset', 'omzet', 'penjualan', 'jualan', 'revenue', 'selling'],
    racing: ['racing', 'rank', 'ranking', 'peringkat', 'leaderboard', 'rangking'],
    google: ['google', 'review', 'ulasan', 'rating', 'gmaps', 'bintang'],
    learning: ['learning', 'quiz', 'kuis', 'wfl', 'belajar'],
  };
  const SOFT = {  // dipakai hanya bila tidak ada topik menu
    ringkasan: ['ringkasan', 'ringkas', 'rekap', 'summary', 'pencapaian', 'capaian', 'achievement', 'ach', 'semua', 'overview', 'performa', 'kinerja'],
    tanggal: ['kapan', 'terakhir', 'tanggal'],
    help: ['bantuan', 'help', 'bisa', 'apa'],
  };
  const PHRASES = [[/click\s*(and|&|n)?\s*pick\s*up/, 'cnp'], [/tukar\s*tambah|trade\s*-?\s*in/, 'tradein'], [/sob\s*%?\s*acc/, 'acc'],
    [/data\s*(s\/d|sampai)|update\s*terakhir|terakhir\s*update|tanggal\s*berapa|sampai\s*tanggal|\bs\/d\b/, 'tanggal']];
  const LOW = ['terendah', 'rendah', 'kecil', 'jelek', 'buruk', 'bawah', 'kejar', 'lemah', 'worst', 'kurang', 'jeblok', 'anjlok'];
  const HIGH = ['tertinggi', 'tinggi', 'terbaik', 'bagus', 'top', 'juara', 'best', 'terbesar', 'unggul'];
  const CMP = ['banding', 'dibanding', 'bandingkan', 'vs', 'versus', 'compare', 'komparasi'];
  // store: kode situs -> alias (kata pendek hanya cocok persis, supaya "kata"/"kita" tidak jadi "Kuta")
  const STORES = {
    X009: ['tu', 'teuku', 'umar'], X103: ['gs', 'gatot', 'subroto'], X109: ['lw', 'living', 'livingworld'], X181: ['ib', 'icon'],
    X162: ['gi', 'gianyar'], X130: ['sv', 'seminyak'], X008: ['lm', 'lippo', 'kuta'], X136: ['du', 'udayana'], X140: ['dm', 'discovery'],
    X113: ['ks', 'kutasquare'], X061: ['tsm', 'trans', 'studio', 'transstudio'],
  };
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
  const MONTHS_LONG = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }
  // satu kata cocok dengan kata kunci? (imbuhan -nya/-lah/-kah/-dong/-sih dibuang; salah ketik 1-2 huruf untuk kata panjang)
  function hit(tok, kw, strict) {
    const t = tok.replace(/(nya|lah|kah|dong|sih|deh)$/, '') || tok;
    if (t === kw || tok === kw) return true;
    if (kw.length <= 3 || (strict && kw.length < 6)) return false;
    if (t.length >= kw.length && t.startsWith(kw)) return true;
    return lev(t, kw) <= (kw.length >= 7 ? 2 : 1);
  }
  // kata yang persis kata kunci lain tidak ikut dicocokkan longgar ("racing" bukan salah ketik "rating")
  const EXACT = new Set([].concat(...Object.values(TOPICS)));
  const any = (toks, list, strict) => toks.some((t) => list.some((k) => (EXACT.has(t) ? t === k : hit(t, k, strict))));

  function parse(q, ctx, nameWords) {
    ctx = ctx || {};
    const s = String(q || '').toLowerCase().replace(/[?!.,;:"'()]/g, ' ').replace(/\s+/g, ' ').trim();
    const toks = s.split(' ').filter(Boolean);
    const joined = s.replace(/\s/g, '');
    const topics = [];
    PHRASES.forEach(([re, k]) => { if (re.test(s) && !topics.includes(k)) topics.push(k); });
    Object.entries(TOPICS).forEach(([k, list]) => { if (!topics.includes(k) && any(toks, list)) topics.push(k); });
    let store = null;
    if (/kuta\s*square/.test(s)) store = 'X113';
    else {
      Object.entries(STORES).some(([c, list]) => (any(toks, list, 1) || list.some((k) => k.length >= 9 && joined.includes(k))) && (store = c));
      if (!store && nameWords) Object.entries(nameWords).some(([c, ws]) => any(toks, ws, 1) && (store = c));
    }
    // tanggal & bulan (nama bulan persis dulu, baru yang salah ketik, supaya "juli" tidak jadi "juni")
    let day = null, month = null, rel = null;
    let mi = MONTHS_LONG.findIndex((m) => toks.includes(m));
    if (mi < 0) mi = MONTHS.findIndex((m) => toks.includes(m));
    if (mi < 0) mi = MONTHS_LONG.findIndex((m) => m.length >= 6 && toks.some((t) => hit(t, m)));
    if (mi >= 0) month = mi + 1;
    let m = s.match(/(?:tanggal|tgl|tg)\s*(\d{1,2})\b/) || s.match(/\b(\d{1,2})\s*(?:jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)/);
    if (m) day = +m[1];
    m = s.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/);
    if (m && !/s\/d/.test(s)) { day = +m[1]; month = +m[2]; }
    if (/bulan\s*(lalu|kemarin|sebelumnya)|last\s*month/.test(s)) rel = 'lastmonth';
    else if (/\bmtd\b|bulan\s*ini|sebulan/.test(s)) rel = 'mtd';
    else if (/kemarin|kemaren|hari\s*ini|\bkmrn\b|\bkmarin\b|tadi|terbaru|today/.test(s)) rel = 'last';
    const low = any(toks, LOW), high = !low && any(toks, HIGH), cmp = any(toks, CMP);
    const menu = topics.filter((k) => k !== 'tanggal');
    let soft = null;
    if (!menu.length) soft = topics.includes('tanggal') ? 'tanggal' : Object.keys(SOFT).find((k) => any(toks, SOFT[k])) || null;
    const out = { topics: menu, soft, store, day, month, rel, low, high, cmp, followup: false };
    // pertanyaan lanjutan: tanpa topik → topik sebelumnya; kalimat pendek tanpa store → store sebelumnya
    const detail = store || day || month || rel || low || high || cmp;
    if (!menu.length && detail && ctx.topics && ctx.topics.length && (soft !== 'tanggal' || day) && !/(semua|tiap|per|setiap)\s*menu/.test(s)) { out.topics = ctx.topics.slice(); out.soft = null; out.followup = true; }
    const talk = /\b(kalau|kalo|klo|gimana|gmn|bagaimana|terus|trus|lalu)\b/.test(s);
    if (out.topics.length && !store && !low && !high && ctx.store && !/semua|area|total|tsh/.test(s) && (talk || (toks.length <= 3 && !day && !month && !rel) || out.followup)) { out.store = ctx.store; out.followup = true; }
    if (out.topics.length) out.soft = null;
    return out;
  }
  // menu terdekat untuk saran bila tidak paham
  function suggest(q) {
    const toks = String(q || '').toLowerCase().split(/[^a-z]+/).filter((t) => t.length >= 3);
    if (!toks.length) return [];
    const score = Object.entries(TOPICS).map(([k, list]) => [k, Math.min(9, ...toks.flatMap((t) => list.filter((w) => w.length >= 4).map((w) => lev(t, w))))]);
    return score.sort((a, b) => a[1] - b[1]).filter(([, d]) => d <= 3).slice(0, 3).map(([k]) => k);
  }

  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = { parse, suggest }; return; }

  // ---------- jawaban ----------
  const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const MONL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const lab = (k) => `${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}`;
  const monLab = (mk) => `${MONL[+mk.slice(5, 7) - 1]} ${mk.slice(0, 4)}`;
  const prevMon = (mk) => { const d = new Date(+mk.slice(0, 4), +mk.slice(5, 7) - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const pct = (a, b, d = 1) => (b ? ((a / b) * 100).toFixed(d).replace('.', ',') + '%' : '–');
  const num = (n) => Math.round(n || 0).toLocaleString('id-ID');
  const rp = (n) => 'Rp ' + (n >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' M' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : num(n));
  const card = (k) => { const el = document.querySelector(`[data-kpi="${k}"]`); return el ? el.textContent.trim() : ''; };
  const asof = (k) => { const el = document.querySelector(`[data-asof="${k}"]`); return el ? el.textContent.trim() : ''; };

  // tiap menu angka: peta per store (dari ar-day.js), rasio utama, standar
  const M = {
    bolttech: { n: 'AR Bolttech', st: 'boltS', a: 'tec', b: 'dev', std: '35%', f: (o) => `${num(o.tec)} TecPro / ${num(o.dev)} device` },
    operator: { n: 'AR Operator', st: 'opS', a: 'qty', b: 'dev', std: '30%', f: (o) => `${num(o.qty)} paket / ${num(o.dev)} device` },
    acc: { n: 'AR Acc', st: 'accS', a: 'acc_q', b: 'dev', std: '180%', d: 0, f: (o) => `${num(o.acc_q)} acc / ${num(o.dev)} device · SOB% ${pct(o.acc_v, o.omset)} (standar 8%)` },
    financing: { n: 'Financing', st: 'finS', a: 'fn', b: 'sales', f: (o) => `${rp(o.fn)} dari ${rp(o.sales)}` },
    cnp: { n: 'SOB CNP', st: 'finS', a: 'cnp', b: 'sales', std: '3%', f: (o) => `${rp(o.cnp)} dari ${rp(o.sales)}` },
    tradein: { n: 'Trade-in', st: 'finS', a: 'ti', unit: 'unit' },
    sales: { n: 'Sales (exc PPN)', st: 'finS', a: 'sales', money: 1 },
  };
  const FIELDS = ['tec', 'dev', 'qty', 'acc_q', 'acc_v', 'omset', 'fn', 'sales', 'cnp', 'ti'];
  const add = (t, o) => { FIELDS.forEach((f) => { if (o && o[f] != null) t[f] = (t[f] || 0) + o[f]; }); return t; };
  const val = (d, o) => (d.b ? pct(o[d.a], o[d.b], d.d) : d.money ? rp(o[d.a] || 0) : `${num(o[d.a])} ${d.unit}`);
  const ratio = (d, o) => (d.b ? (o[d.b] ? o[d.a] / o[d.b] : null) : o[d.a] || 0);

  function answerMenu(k, p, D) {
    const d = M[k], S = D[d.st] || {}, nm = (c) => D.names[c] || c;
    const days = Object.keys(S).filter((x) => Object.values(S[x]).some((o) => o[d.a] || (d.b && o[d.b]))).sort();
    if (!days.length) return `Data ${d.n} belum ada.`;
    const latest = days[days.length - 1];
    const months = [...new Set(days.map((x) => x.slice(0, 7)))];
    let mk = latest.slice(0, 7);
    if (p.rel === 'lastmonth' && !p.cmp) mk = prevMon(mk);  // "vs bulan lalu" = bulan ini dibanding bulan lalu
    else if (p.month) mk = months.filter((x) => +x.slice(5, 7) === p.month).pop() || `${mk.slice(0, 4)}-${String(p.month).padStart(2, '0')}`;
    const mDays = days.filter((x) => x.slice(0, 7) === mk);
    if (!mDays.length) return `${d.n}: data ${monLab(mk)} belum ada di dashboard (data mulai ${lab(days[0])}).`;
    const mLast = mDays[mDays.length - 1], isNow = mk === latest.slice(0, 7);
    let dayKey = null;
    if (p.day) { dayKey = `${mk}-${String(p.day).padStart(2, '0')}`; if (!S[dayKey]) return `${d.n}: belum ada data tanggal ${p.day} ${MON[+mk.slice(5, 7) - 1]} (data terakhir ${lab(mLast)}).`; }
    else if (p.rel === 'last' && isNow) dayKey = latest;
    const per = {};
    (dayKey ? [dayKey] : mDays).forEach((x) => Object.entries(S[x]).forEach(([c, o]) => add(per[c] = per[c] || {}, o)));
    const when = dayKey ? lab(dayKey) : isNow ? `MTD s/d ${lab(mLast)}` : `${monLab(mk)}${mLast.slice(8) < '28' ? ` (s/d ${lab(mLast)})` : ''}`;
    const line = (who, o, detail) => `${d.n}${who}` + `: ${val(d, o)}${d.std ? ` (standar ${d.std})` : ''}` + (detail && d.f ? `\n${d.f(o)}` : '');
    const prevLine = () => {  // bulan sebelumnya untuk perbandingan
      const pk = prevMon(mk), pd = days.filter((x) => x.slice(0, 7) === pk);
      if (!pd.length) return `\nData ${monLab(pk)} belum ada untuk menu ini.`;
      const pt = {}; pd.forEach((x) => Object.entries(S[x]).forEach(([c, o]) => { if (!p.store || c === p.store) add(pt, o); }));
      return `\n${monLab(pk)}: ${val(d, pt)}`;
    };
    const ranked = () => Object.keys(per).filter((c) => ratio(d, per[c]) != null && (!d.b || per[c][d.b])).sort((x, y) => ratio(d, per[x]) - ratio(d, per[y]));
    if (p.low || p.high) {
      const L = ranked(); if (p.high) L.reverse();
      if (!L.length) return `${d.n}: belum ada data store.`;
      return `${d.n} ${p.high ? 'tertinggi' : 'terendah'} (${when}):${p.multi ? ' ' : '\n'}` + (p.multi ? `${nm(L[0])} ${val(d, per[L[0]])}${d.std ? ` (standar ${d.std})` : ''}` : L.slice(0, 3).map((c, i) => `${i + 1}. ${nm(c)} ${val(d, per[c])}`).join('\n') + (d.std ? `\nStandar ${d.std}` : ''));
    }
    if (p.store) {
      const o = per[p.store] || (d.b ? null : {});
      if (!o) return `${d.n} ${nm(p.store)}: belum ada data ${when}.`;
      let t = line(` ${nm(p.store)} ${when}`, o, 1);
      if (!dayKey && isNow && !p.cmp && S[latest][p.store] && (!d.b || S[latest][p.store][d.b])) t += `\nHari terakhir ${lab(latest)}: ${val(d, S[latest][p.store])}`;
      if (p.cmp && !dayKey) t += prevLine();
      if (k === 'tradein' && !dayKey && !o.ti) t += '\nBelum ada trade-in di periode ini.';
      return t;
    }
    const tot = Object.values(per).reduce(add, {});
    let t = line(` area Ade ${when}`, tot, 1);
    if (!dayKey && isNow && !p.cmp) t = `${d.n} ${lab(latest)}: ${val(d, Object.values(S[latest]).reduce(add, {}))}\n` + t;
    if (p.cmp && !dayKey) t += prevLine();
    if (k === 'tradein') {
      const zero = Object.keys(D.names).filter((c) => !(per[c] && per[c].ti)).map(nm);
      t += zero.length ? `\nBelum ada trade-in: ${zero.join(', ')}` : '\nSemua store sudah ada trade-in.';
    } else if (d.b) {
      const L = ranked();
      if (L.length > 1) t += `\nTerendah: ${nm(L[0])} ${val(d, per[L[0]])} · Tertinggi: ${nm(L[L.length - 1])} ${val(d, per[L[L.length - 1]])}`;
    }
    return t;
  }

  const CARDS = { racing: ['racing-apple', 'Racing Apple'], google: ['google-review', 'Google Review'], learning: ['learning', 'Learning'] };
  const cardAns = (k) => { const [id, n] = CARDS[k]; return card(id) ? `${n}: ${card(id).replace(/^Ade · /, '')} (${asof(id)})` : `Angka ${n} belum termuat, coba lagi sebentar.`; };
  const HELP = 'Tanya bebas, misalnya "AR bolttech kemarin", "acc Udayana bulan ini", "trade-in tanggal 20", "operator terendah", "CNP vs bulan lalu", lalu lanjut "kalau TU?". Untuk hal lain, pakai "Tanya Claude di chat".';
  const SOFTA = {
    ringkasan: () => {
      const L = [['racing-apple', 'Racing Apple'], ['google-review', 'Google Review'], ['financing', 'Financing'], ['operator', 'Operator'], ['bolttech', 'Bolttech'], ['aksesoris', 'Aksesoris']]
        .map(([k, n]) => card(k) && `• ${n}: ${card(k).replace(/^Ade · /, '').replace(/\n/g, ' · ')}${asof(k) ? ` (${asof(k)})` : ''}`).filter(Boolean);
      return L.length ? 'Ringkasan area Ade:\n' + L.join('\n') : 'Angka kartu belum termuat, coba lagi sebentar.';
    },
    tanggal: () => 'Data terakhir per menu:\n' + [['racing-apple', 'Racing Apple'], ['google-review', 'Google Review'], ['financing', 'Financing'], ['operator', 'Operator'], ['bolttech', 'Bolttech'], ['aksesoris', 'Aksesoris'], ['learning', 'Learning']]
      .map(([k, n]) => `• ${n}: ${asof(k) || '–'}`).join('\n'),
    help: () => HELP,
  };
  const LABEL = { bolttech: 'AR Bolttech', operator: 'AR Operator', acc: 'Acc', financing: 'Financing', cnp: 'CNP', tradein: 'Trade-in', sales: 'Sales', racing: 'Racing Apple', google: 'Google Review', learning: 'Learning' };
  // kata dari nama store (mis. "udayana") untuk dikenali di kalimat
  const nameWordsOf = (names) => Object.fromEntries(Object.entries(names || {}).map(([c, n]) => [c, n.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5 && !/^(store|square|world|plaza)$/.test(w))]));

  async function respond(q, ctx) {
    let D = null;
    try { D = G.r4DayData ? await G.r4DayData() : null; } catch (e) { D = null; }
    const p = parse(q, ctx, D && nameWordsOf(D.names));
    if (!p.topics.length && (p.low || p.high)) { p.topics = ['bolttech', 'operator', 'acc', 'cnp']; p.soft = null; }  // "store terendah?" tanpa topik
    if (p.topics.length) { ctx.topics = p.topics; ctx.store = p.store; }
    p.multi = p.topics.length > 1;
    if (p.soft) return { text: SOFTA[p.soft]() };
    if (!p.topics.length) {
      const s = suggest(q);
      return s.length ? { text: 'Belum yakin maksudnya. Mungkin ini?', chips: s.map((k) => LABEL[k]) }
        : { text: 'Belum paham pertanyaannya. ' + HELP, chips: ['Ringkasan', 'Store terendah', 'Data s/d'] };
    }
    return { text: p.topics.map((k) => (CARDS[k] ? cardAns(k) : D ? answerMenu(k, p, D) : 'Data belum siap, coba lagi sebentar.')).join('\n\n') };
  }
  G.r4Tanya = { parse, respond };  // untuk cek di konsol

  // ---------- panel ----------
  const fab = document.querySelector('.ask-fab');
  if (!fab) return;
  const CHIPS = ['Ringkasan', 'AR Bolttech', 'AR Operator', 'Acc', 'Financing', 'CNP', 'Trade-in', 'Sales', 'Store terendah', 'Racing Apple', 'Google Review', 'Data s/d'];
  const QUERY = { 'Store terendah': 'store terendah semua menu', 'Data s/d': 'data s/d tanggal berapa' };
  const wrap = document.createElement('div');
  wrap.className = 'ask-wrap'; wrap.hidden = true;
  wrap.innerHTML = `<div class="ask-scrim"></div>
    <section class="ask-sheet glass" role="dialog" aria-modal="true" aria-labelledby="askTitle">
      <header class="ask-head"><h3 id="askTitle">Tanya data</h3><button type="button" class="ask-x" aria-label="Tutup">×</button></header>
      <div class="ask-log" aria-live="polite"></div>
      <div class="ask-chips"></div>
      <form class="ask-form"><input class="ask-in" type="text" enterkeyhint="send" autocomplete="off" placeholder="Tanya, mis. acc Udayana kemarin" aria-label="Pertanyaan" />
        <button type="submit" class="ask-send" aria-label="Kirim"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
      <a class="ask-link" href="https://claude.ai/messages" target="_blank" rel="noopener noreferrer">Tanya Claude di chat ↗</a>
    </section>`;
  document.body.appendChild(wrap);
  const log = wrap.querySelector('.ask-log'), inp = wrap.querySelector('.ask-in'), ctx = {};
  const chip = (t, box) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ask-chip'; b.textContent = t; b.onclick = () => ask(t, QUERY[t] || t); box.appendChild(b); };
  const say = (who, text, chips) => {
    const el = document.createElement('div'); el.className = 'ask-msg ask-msg--' + who; el.textContent = text; log.appendChild(el);
    if (chips && chips.length) { const r = document.createElement('div'); r.className = 'ask-chips ask-chips--inline'; chips.forEach((t) => chip(t, r)); log.appendChild(r); }
    log.scrollTop = log.scrollHeight;
  };
  async function ask(shown, q) { say('me', shown); const r = await respond(q || shown, ctx); say('bot', r.text, r.chips); }
  CHIPS.forEach((t) => chip(t, wrap.querySelector('.ask-chips')));
  wrap.querySelector('.ask-form').addEventListener('submit', (e) => { e.preventDefault(); const q = inp.value.trim(); if (!q) return; inp.value = ''; ask(q); });
  const close = () => { wrap.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.focus(); };
  wrap.querySelector('.ask-x').onclick = close;
  wrap.querySelector('.ask-scrim').onclick = close;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wrap.hidden) close(); });
  fab.addEventListener('click', () => {
    wrap.hidden = false; fab.setAttribute('aria-expanded', 'true');
    if (!log.childElementCount) say('bot', 'Halo, tanya apa saja soal angka area Ade. ' + HELP);
    if (matchMedia('(hover: hover)').matches) inp.focus();  // di HP jangan langsung buka keyboard
  });
})(typeof window !== 'undefined' ? window : globalThis);
