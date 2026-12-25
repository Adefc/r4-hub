// Pseudo-3D map drawn with plain Canvas 2D: no WebGL, no map tiles, so it works in any in-app viewer.
(function (G) {
  const KM_LNG = 111.32 * Math.cos(-8.45 * Math.PI / 180), KM_LAT = 110.57;
  const COL = { ibox: ['#ffffff', '#9aa3ad'], erafone: ['#7dd3fc', '#3f7f9c'], comp: ['#8a949f', '#4b535c'], mall: ['#4a535f', '#2a3038'], cand: ['#ff9a4d', '#c8530c'] };

  function proj(cam, W, H, lng, lat) {
    const x = (lng - cam.lng) * KM_LNG, y = (lat - cam.lat) * KM_LAT, b = cam.bearing * Math.PI / 180;
    const xr = x * Math.cos(b) - y * Math.sin(b), yr = x * Math.sin(b) + y * Math.cos(b);
    const p = cam.pitch * Math.PI / 180;
    return { x: W / 2 + xr * cam.scale, y: H * 0.55 - yr * cam.scale * Math.cos(p), d: yr };
  }
  // tower height in px: grows with zoom but stays readable when zoomed out and never fills the screen
  function hpx(cam, H, metres) { return Math.min(H * 0.34, metres / 1000 * Math.max(cam.scale, 16)) * Math.sin(cam.pitch * Math.PI / 180); }

  function prism(ctx, cam, W, H, lng, lat, halfKm, metres, col) {
    const dLng = halfKm / KM_LNG, dLat = halfKm / KM_LAT, h = hpx(cam, H, metres);
    const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => proj(cam, W, H, lng + a * dLng, lat + b * dLat));
    const top = base.map(q => ({ x: q.x, y: q.y - h, d: q.d }));
    const sides = [0, 1, 2, 3].map(i => [i, (i + 1) % 4]).sort((a, b) => (base[b[0]].d + base[b[1]].d) - (base[a[0]].d + base[a[1]].d));
    ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,.55)';
    for (const [i, j] of sides) {
      ctx.beginPath(); ctx.moveTo(base[i].x, base[i].y); ctx.lineTo(base[j].x, base[j].y); ctx.lineTo(top[j].x, top[j].y); ctx.lineTo(top[i].x, top[i].y); ctx.closePath();
      ctx.fillStyle = col[1]; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); top.forEach((q, k) => k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath();
    ctx.fillStyle = col[0]; ctx.fill(); ctx.stroke();
    const c = proj(cam, W, H, lng, lat); return { x: c.x, y: c.y - h };
  }

  // store logo pin: badge with the brand name above the point, store name under it once zoomed in
  function pin(ctx, cam, W, H, it) {
    const c = proj(cam, W, H, it.lng, it.lat), ib = it.k === 'ibox', t = ib ? 'iBox' : 'erafone';
    if (it.dot) { // competitor from the TSH sheet: coloured dot by category
      ctx.beginPath(); ctx.arc(c.x, c.y, cam.scale < 8 ? 4 : 6, 0, 7); ctx.fillStyle = it.dot === 'M' ? '#e879f9' : '#f59e0b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      if (cam.scale >= 13) { ctx.font = '600 11px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(it.nm, c.x, c.y + 8); ctx.fillStyle = '#fff'; ctx.fillText(it.nm, c.x, c.y + 8); ctx.textBaseline = 'alphabetic'; }
      return { x: c.x, y: c.y, ref: it };
    }
    const sm = cam.scale < 8; ctx.font = '800 ' + (sm ? 9 : ib ? 12 : 11) + 'px Inter,sans-serif';
    const w = ctx.measureText(t).width + (sm ? 8 : 16), h = sm ? 15 : 22, x = c.x - w / 2, y = c.y - 5 - h;
    ctx.fillStyle = ib ? '#ffffff' : '#7dd3fc';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, sm ? 5 : 8) : ctx.rect(x, y, w, h); ctx.fill();
    ctx.beginPath(); ctx.moveTo(c.x - 5, y + h); ctx.lineTo(c.x + 5, y + h); ctx.lineTo(c.x, c.y); ctx.fill();
    ctx.fillStyle = ib ? '#0b0b0b' : '#05202d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, c.x, y + h / 2 + 1);
    if (cam.scale >= 13) { ctx.font = '600 11px Inter,sans-serif'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(it.nm, c.x, c.y + 3); ctx.fillStyle = '#fff'; ctx.fillText(it.nm, c.x, c.y + 3); }
    ctx.textBaseline = 'alphabetic';
    return { x: c.x, y: y + h / 2, ref: it };
  }

  // items: [{lng,lat,k,m,half,label,ring}] ; returns hit list [{x,y,ref}]
  function draw(ctx, W, H, cam, land, items, show) {
    ctx.fillStyle = '#04070b'; ctx.fillRect(0, 0, W, H);
    // faint grid every 0.1 degree
    ctx.strokeStyle = 'rgba(120,140,160,.10)'; ctx.lineWidth = 1;
    for (let v = 114.3; v <= 116; v += 0.1) { const a = proj(cam, W, H, v, -9.1), b = proj(cam, W, H, v, -7.9); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    for (let v = -9.1; v <= -7.9; v += 0.1) { const a = proj(cam, W, H, 114.3, v), b = proj(cam, W, H, 116, v); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.beginPath();
    for (const poly of land) for (const ring of poly) ring.forEach(([lng, lat], k) => { const q = proj(cam, W, H, lng, lat); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
    ctx.fillStyle = '#0e1620'; ctx.fill();
    ctx.save(); ctx.shadowColor = '#ff7a1a'; ctx.shadowBlur = 14; ctx.strokeStyle = 'rgba(255,122,26,.55)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(210,220,230,.65)'; ctx.lineWidth = 0.8; ctx.stroke();
    const p = cam.pitch * Math.PI / 180;
    for (const it of items) if (it.ring && show[it.k] !== false) { const c = proj(cam, W, H, it.lng, it.lat), r = Math.min(70, Math.max(9, 2 * cam.scale)); ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * Math.cos(p), 0, 0, 7); ctx.strokeStyle = 'rgba(255,122,26,.8)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    const vis = items.filter(it => show[it.k] !== false).map(it => ({ it, c: proj(cam, W, H, it.lng, it.lat) }))
      .filter(o => o.c.x > -80 && o.c.x < W + 80 && o.c.y > -40 && o.c.y < H + 400).sort((a, b) => b.c.d - a.c.d);
    const hits = [], pins = [];
    for (const { it } of vis) {
      if (it.logo || it.dot) { pins.push(it); continue; }
      const half = Math.max(it.half, 2.2 / cam.scale);
      const t = prism(ctx, cam, W, H, it.lng, it.lat, half, it.m, COL[it.k]);
      hits.push({ x: t.x, y: t.y, ref: it });
      if (it.label) { ctx.font = '600 11px "JetBrains Mono",monospace'; ctx.fillStyle = '#ff9a4d'; ctx.textAlign = 'center'; ctx.fillText(it.label, t.x, t.y - 6); }
    }
    // logo pins on top of the towers, iBox last so it stays readable where stores sit close together
    pins.sort((a, b) => (!a.dot) - (!b.dot) || (a.k === 'ibox') - (b.k === 'ibox')).forEach(it => hits.push(pin(ctx, cam, W, H, it)));
    return hits;
  }
  G.Peta3D = { draw, proj };
})(typeof window !== 'undefined' ? window : globalThis);
