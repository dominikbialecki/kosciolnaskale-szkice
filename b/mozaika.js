import { CYFRA } from './cyfry.js';

/* „Jest jedno, lecz członków ma wiele”: twarze rozsypane po ekranie składają się w jedno 12:12 */
export function mozaika(sekcja, spokojnie) {
  const plotno = sekcja.querySelector('canvas'), scena = plotno.parentElement, cytat = sekcja.querySelector('blockquote'), c = plotno.getContext('2d');
  const los = ((n) => () => (n = (n * 16807) % 2147483647) / 2147483647)(1212);
  const atlas = new Image(); let w, h, dpr, bok, pola = [], czeka = false, mysz = null, powieksz = 0, nad = null;

  function uklad() {
    w = scena.clientWidth; h = scena.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); plotno.width = w * dpr; plotno.height = h * dpr;
    const dwa = w / h < .8, brzeg = Math.min(32, Math.max(16, w * .02)), gora = 64 + (dwa ? 14 : 0), miejsce = cytat.offsetTop - gora - (dwa ? 20 : 8);
    const wiersze = dwa ? 13 : 16, krok = 700 / wiersze, probka = document.createElement('canvas').getContext('2d');
    const rzedy = dwa ? [[1, 2, ':'], [1, 2]] : [[1, 2, ':', 1, 2]], szer = dwa ? 943 : 1743, wys = dwa ? 1440 : 700;
    const s = Math.min((w - 2 * brzeg) / szer, miejsce / wys), x0 = (w - szer * s) / 2, y0 = gora + (miejsce - wys * s) / 2;
    bok = krok * s; pola = []; const ostatnie = [];
    rzedy.forEach((r, nr) => { let x = -21; for (const z of r) {
      for (let k = Math.floor(x / krok); k * krok < x + CYFRA[z].adv + krok; k++) for (let i = 0; i < wiersze; i++) {
        const px = (k + .5) * krok, py = -700 + (i + .5) * krok; if (!probka.isPointInPath(CYFRA[z].d, px - x, py)) continue;
        let t; do t = los() * 64 | 0; while (ostatnie.includes(t)); ostatnie.push(t); if (ostatnie.length > 24) ostatnie.shift();
        const duzy = 1.2 + los() ** 3 * 4.2;
        pola.push({ t, x: x0 + (k + .5) * bok, y: y0 + (nr * 740 + 700) * s + py * s, sx: (los() * 1.16 - .08) * w, sy: (los() * 1.2 - .1) * h, duzy, kat: (los() - .5) * .7, op: los() * .34 });
      } x += CYFRA[z].adv; } });
    pola.sort((a, b) => b.duzy - a.duzy); rysuj();
  }
  const postep = () => spokojnie.matches ? 1 : Math.min(1, Math.max(0, (-sekcja.getBoundingClientRect().top + h * .25) / ((sekcja.offsetHeight - h) * .82 + h * .25)));
  const kafel = (p, x, y, b, kat) => { c.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); if (kat) c.rotate(kat); c.drawImage(atlas, p.t % 8 * 128 + 1, (p.t >> 3) * 128 + 1, 126, 126, -b / 2, -b / 2, b, b); };

  function rysuj() {
    czeka = false; if (!pola.length) return;
    const p = postep(), jestRazem = p > .97;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, plotno.width, plotno.height);
    sekcja.style.setProperty('--razem', Math.min(1, Math.max(0, (p - .72) / .22)).toFixed(3));
    for (const q of pola) {
      const v = Math.min(1, Math.max(0, (p - q.op) / .64)), e = v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
      const dryf = (1 - e) * (1 - p) * h * .18 * (q.duzy - 1.5);
      kafel(q, q.sx + (q.x - q.sx) * e, q.sy + (q.y - q.sy) * e + dryf, bok * (q.duzy + (1 - q.duzy) * e) - e * Math.min(1.5, bok * .05), q.kat * (1 - e));
    }
    const pod = jestRazem && mysz ? pola.find((q) => Math.abs(q.x - mysz.x) < bok / 2 && Math.abs(q.y - mysz.y) < bok / 2) : null;
    if (pod !== nad && pod) { nad = pod; powieksz = 0; }
    const cel = pod ? 1 : 0; powieksz += (cel - powieksz) * .22;
    if (nad && powieksz > .02) { const b = bok * (1 + 2.6 * powieksz), x = Math.min(w - b / 2, Math.max(b / 2, nad.x)); c.setTransform(dpr, 0, 0, dpr, x * dpr, nad.y * dpr); c.fillStyle = '#fbad48'; c.fillRect(-b / 2 - 4, -b / 2 - 4, b + 8, b + 8); kafel(nad, x, nad.y, b); }
    if (Math.abs(cel - powieksz) > .01) zaplanuj();
  }
  const zaplanuj = () => { if (!czeka) { czeka = true; requestAnimationFrame(rysuj); } };
  addEventListener('scroll', () => { const r = sekcja.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) zaplanuj(); }, { passive: true });
  addEventListener('resize', () => atlas.complete && (scena.clientWidth !== w || Math.abs(scena.clientHeight - h) > 1) && uklad());
  scena.addEventListener('pointermove', (e) => { const r = plotno.getBoundingClientRect(); mysz = { x: e.clientX - r.left, y: e.clientY - r.top }; zaplanuj(); });
  scena.addEventListener('pointerleave', () => { mysz = null; zaplanuj(); });
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { o.disconnect(); atlas.onload = uklad; atlas.src = 'media/twarze.webp'; } }, { rootMargin: '150% 0px' }).observe(sekcja);
}
