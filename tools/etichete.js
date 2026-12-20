// Verifică mărimea etichetelor din desenele SVG la telefon: node tools/etichete.js [latime=390] [filtru-pagina]
// Cere: npm i playwright și un server pornit în rădăcina repo-ului (python3 -m http.server 8123). OVER=1 arată și suprapunerile/etichetele tăiate; OPEN=1 deschide detaliile ascunse.
// Listează etichetele cu mai puțin de 12 px efectivi (font × scara desenului); țintă: zero.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const W = +process.argv[2] || 390, filt = process.argv[3] || '';
const root = path.resolve(__dirname, '..');
function walk(d, o = []) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/lib|modele3d|img/.test(f)) walk(p, o); } else if (f.endsWith('.html')) o.push(p); } return o; }
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const pages = walk(root + '/invata-altfel').filter(p => p.includes(filt));
  let total = 0; const out = {};
  const ctx = await b.newContext({ viewport: { width: W, height: 800 } });
  for (const f of pages) {
    const pg = await ctx.newPage();
    await pg.goto('' + (process.env.URL || 'http://localhost:8123') + '/' + path.relative(root, f), { waitUntil: 'load' });
    await pg.waitForTimeout(400);
    if (process.env.OPEN) { await pg.evaluate(() => { document.querySelectorAll('details').forEach(d => d.open = true); document.querySelectorAll('[hidden]').forEach(e => e.hidden = false); }); await pg.waitForTimeout(500); }
    const r = await pg.evaluate(() => {
      const res = [];
      document.querySelectorAll('main svg, .hero svg').forEach((s, i) => {
        const m = s.getScreenCTM(); if (!m || !s.getClientRects().length) return;
        const k = Math.hypot(m.a, m.b);
        s.querySelectorAll('text').forEach(t => {
          if (!t.getClientRects().length || !t.textContent.trim()) return;
          const mt = t.getScreenCTM(); const px = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(mt.a, mt.b);
          if (px < 11.8) res.push({ svg: i, id: s.closest('[id]')?.id || '', px: +px.toFixed(1), t: t.textContent.trim().slice(0, 30) });
        });
      });
      if (window.__over) {}
      return res;
    });
    if (process.env.OVER) {
      const o = await pg.evaluate(() => {
        const res = [];
        document.querySelectorAll('main svg, .hero svg').forEach((s, i) => {
          if (!s.getClientRects().length) return;
          const sb = s.getBoundingClientRect();
          const ts = [...s.querySelectorAll('text')].filter(t => t.getClientRects().length && t.textContent.trim());
          const bs = ts.map(t => t.getBoundingClientRect());
          const id = s.closest('[id]')?.id || '';
          ts.forEach((t, a) => { const b = bs[a]; if (b.left < sb.left - 1 || b.right > sb.right + 1 || b.top < sb.top - 1 || b.bottom > sb.bottom + 1) res.push('CLIP ' + id + ' ' + t.textContent.trim().slice(0, 25)); });
          for (let a = 0; a < ts.length; a++) for (let c = a + 1; c < ts.length; c++) {
            const x = bs[a], y = bs[c], w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
            if (w > 2 && h > 3) res.push('OVER ' + id + ' [' + ts[a].textContent.trim().slice(0, 18) + '] x [' + ts[c].textContent.trim().slice(0, 18) + ']');
          }
        });
        return res;
      });
      if (o.length) console.log(path.relative(root + '/invata-altfel', f) + '\n  ' + o.join('\n  '));
    }
    if (r.length) { out[path.relative(root + '/invata-altfel', f)] = r; total += r.length; }
    await pg.close();
  }
  for (const [p, v] of Object.entries(out)) for (const x of v) console.log('SMALL', p, x.id, x.px, x.t);
  console.log('TOTAL', total, 'pagini', Object.keys(out).length);
  await b.close();
})();
