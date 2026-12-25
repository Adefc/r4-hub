/* Berita Apple terkini di atas menu.
   Data: news.json (diperbarui tiap pagi). Semua teks dipasang lewat textContent. */
(function () {
  'use strict';

  const ICONS = {
    iphone: { hue: '#ff8c42', bg: 'rgba(255,140,66,.16)', svg:
      '<rect x="7" y="2.5" width="10" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<rect x="8.6" y="4.2" width="4.2" height="6.4" rx="1.6" fill="currentColor" opacity=".22"/>' +
      '<circle cx="10.7" cy="5.9" r="1.05" fill="currentColor"/><circle cx="10.7" cy="8.9" r="1.05" fill="currentColor"/>' +
      '<line x1="10.6" y1="19.2" x2="13.4" y2="19.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
    watch: { hue: '#74dca8', bg: 'rgba(116,220,168,.15)', svg:
      '<path d="M9 5.5 9.6 2h4.8l.6 3.5M9 18.5l.6 3.5h4.8l.6-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<rect x="6.5" y="5.5" width="11" height="13" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<path d="M9.2 12h1.6l1-2 1.4 4 .9-2h.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="17.5" y="9.5" width="1.4" height="3" rx=".6" fill="currentColor"/>' },
    airpods: { hue: '#8cc7ff', bg: 'rgba(140,199,255,.15)', svg:
      '<path d="M4.5 14V11a7.5 7.5 0 0 1 15 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<rect x="3" y="13" width="4.6" height="7" rx="1.8" fill="currentColor" opacity=".9"/>' +
      '<rect x="16.4" y="13" width="4.6" height="7" rx="1.8" fill="currentColor" opacity=".9"/>' +
      '<path d="M8 6.2a6 6 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/>' },
    ios: { hue: '#b79bff', bg: 'rgba(183,155,255,.16)', svg:
      '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<rect x="6.5" y="6.5" width="4" height="4" rx="1.2" fill="currentColor"/>' +
      '<rect x="13.5" y="6.5" width="4" height="4" rx="1.2" fill="currentColor" opacity=".55"/>' +
      '<rect x="6.5" y="13.5" width="4" height="4" rx="1.2" fill="currentColor" opacity=".55"/>' +
      '<rect x="13.5" y="13.5" width="4" height="4" rx="1.2" fill="currentColor"/>' },
    health: { hue: '#ff6b81', bg: 'rgba(255,107,129,.15)', svg:
      '<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z" fill="currentColor" opacity=".9"/>' +
      '<path d="M7.5 12.5h2.3l1.2-2.3 1.8 4.2 1.1-1.9h2.6" fill="none" stroke="#1b120c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>' },
    siri: { hue: '#5ee1e8', bg: 'rgba(94,225,232,.14)', svg:
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/>' +
      '<path d="M6.5 12h1.2M9 9.2v5.6M11.4 7v10M13.8 9v6M16.2 10.6v2.8M17.5 12h.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    ipad: { hue: '#f2c26b', bg: 'rgba(242,194,107,.15)', svg:
      '<rect x="4" y="2.5" width="16" height="19" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<circle cx="12" cy="18.6" r=".9" fill="currentColor"/>' },
    mac: { hue: '#cfd6e0', bg: 'rgba(207,214,224,.13)', svg:
      '<rect x="4" y="4.5" width="16" height="11" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<path d="M2 18.5h20l-1 1.6H3z" fill="currentColor"/>' },
    vision: { hue: '#9fb4ff', bg: 'rgba(159,180,255,.15)', svg:
      '<path d="M3 11.5C3 8.5 6 7 12 7s9 1.5 9 4.5-1.6 5-4 5c-2.2 0-3-1.8-5-1.8S9.2 16.5 7 16.5c-2.4 0-4-2-4-5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' },
    store: { hue: '#ff8c42', bg: 'rgba(255,140,66,.16)', svg:
      '<path d="M5 8h14l-1 12.5H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.8"/>' },
    apple: { hue: '#f4f0ee', bg: 'rgba(255,255,255,.08)', svg:
      '<path d="M4 5h13a1 1 0 0 1 1 1v12a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M18 9h2v9a2 2 0 0 1-2 2M8 9h6M8 13h6M8 17h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' }
  };

  const LABELS = [
    { test: /^resmi/i, cls: 'resmi' },
    { test: /^laporan/i, cls: 'kuat' },
    { test: /^rumor/i, cls: 'rumor' }
  ];

  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const SHOW = 3;

  // Link artikel hanya https dan hanya ke situs berita yang dikenal.
  const SOURCES = {
    'apple.com': 'Apple', 'www.apple.com': 'Apple',
    'bloomberg.com': 'Bloomberg', 'www.bloomberg.com': 'Bloomberg',
    '9to5mac.com': '9to5Mac',
    'macrumors.com': 'MacRumors', 'www.macrumors.com': 'MacRumors',
    'appleinsider.com': 'AppleInsider',
    'www.theverge.com': 'The Verge',
    'techcrunch.com': 'TechCrunch',
    'www.engadget.com': 'Engadget',
    'medium.com': 'Medium',
    'x.com': 'X'
  };

  function safeLink(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    let u;
    try { u = new URL(raw); } catch (e) { return null; }
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
    const name = SOURCES[u.hostname];
    return name ? { href: u.href, name: name } : null;
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function todayWita() {
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  function fmtDate(iso) {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    if (!y || !m || !d) return iso || '';
    return d + ' ' + BULAN[m - 1] + ' ' + y;
  }

  // Umur berita dihitung dari tanggal news.json, bukan jam perangkat.
  function daysBetween(fromIso, toIso) {
    const a = Date.parse(fromIso + 'T00:00:00Z');
    const b = Date.parse(toIso + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b)) return null;
    return Math.round((b - a) / 86400000);
  }

  function agoText(days) {
    if (days < 31) return days + ' hari lalu';
    if (days < 365) return Math.floor(days / 30) + ' bulan lalu';
    return Math.floor(days / 365) + ' tahun lalu';
  }

  function pubFor(published, newsDate) {
    if (typeof published !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(published)) return null;
    const days = daysBetween(published, newsDate);
    const old = days != null && days > 3;
    const p = el('p', 'news-pub' + (old ? ' news-pub--old' : ''));
    p.appendChild(el('span', null, 'Diumumkan ' + fmtDate(published)));
    if (old) p.appendChild(el('span', 'news-pub-ago', ' (' + agoText(days) + ')'));
    return p;
  }

  function iconFor(key) {
    const ic = ICONS[key] || ICONS.apple;
    const box = el('div', 'news-ico');
    box.style.setProperty('--ico', ic.hue);
    box.style.setProperty('--ico-bg', ic.bg);
    box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ic.svg + '</svg>';
    return box;
  }

  function badgeFor(label) {
    const hit = LABELS.find((l) => l.test.test(label || '')) || { cls: 'rumor' };
    return el('span', 'news-badge news-badge--' + hit.cls, label || 'Info');
  }

  function render(root, data) {
    const items = Array.isArray(data.items) ? data.items : [];
    root.querySelector('.news-date').textContent =
      fmtDate(data.date) + (data.posted ? ' · ' + String(data.posted).slice(11, 16) + ' WITA' : '');

    const stale = data.date && data.date < todayWita();
    const staleNote = root.querySelector('.news-stale');
    staleNote.hidden = !stale;
    root.querySelector('.news-live').hidden = !!stale;

    const head = root.querySelector('.news-headline');
    head.textContent = data.headline || '';
    head.hidden = !data.headline;

    const list = root.querySelector('.news-list');
    list.textContent = '';
    items.forEach((it, i) => {
      const li = el('li', 'news-item' + (i >= SHOW ? ' is-extra' : ''));
      const link = safeLink(it.url);
      let btn;
      if (link) {
        btn = el('a', 'news-row news-row--link');
        btn.href = link.href;
        btn.target = '_blank';
        btn.rel = 'noopener noreferrer';
        btn.setAttribute('aria-label', (it.title || 'Berita') + ', baca di ' + link.name + ' (tab baru)');
        li.classList.add('has-link');
      } else {
        btn = el('button', 'news-row');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
      }
      btn.appendChild(iconFor(it.icon));
      const body = el('div', 'news-body');
      const top = el('div', 'news-top');
      top.appendChild(el('span', 'news-title', it.title || ''));
      top.appendChild(badgeFor(it.label));
      body.appendChild(top);
      const pub = pubFor(it.published, data.date);
      if (pub) body.appendChild(pub);
      body.appendChild(el('p', 'news-sum', it.summary || ''));
      if (it.detail) {
        const det = el('p', 'news-detail', it.detail);
        body.appendChild(det);
      }
      if (link) {
        const go = el('span', 'news-go');
        go.appendChild(el('span', null, 'Baca di ' + link.name));
        const arrow = el('span', 'news-go-arrow', '\u2197');
        arrow.setAttribute('aria-hidden', 'true');
        go.appendChild(arrow);
        body.appendChild(go);
      }
      btn.appendChild(body);
      if (!link) {
        btn.addEventListener('click', () => {
          const open = li.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      }
      li.appendChild(btn);
      list.appendChild(li);
    });

    const more = root.querySelector('.news-more');
    const extra = items.length - SHOW;
    more.hidden = extra <= 0;
    more.textContent = 'Lihat ' + extra + ' berita lagi';
    more.onclick = () => {
      const open = root.classList.toggle('show-all');
      more.textContent = open ? 'Tampilkan lebih sedikit' : 'Lihat ' + extra + ' berita lagi';
    };

    root.hidden = items.length === 0;
  }

  function load() {
    const root = document.getElementById('appleNews');
    if (!root) return;
    fetch('news.json?t=' + Date.now(), { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((data) => render(root, data))
      .catch(() => { root.hidden = true; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
