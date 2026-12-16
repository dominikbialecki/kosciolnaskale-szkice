import { CYFRA } from './cyfry.js';

/* Zegar pokazuje aktualną godzinę, przewija się na 12:12 i otwiera na film.
   Przewijanie strony wchodzi przez dolną kropkę dwukropka. Kursor niesie ze sobą taką samą kropkę. */
export function hero(sekcja, spokojnie) {
  const q = (s) => sekcja.querySelector(s);
  const film = q('.hero-film'), plotno = q('.hero-okno'), scena = q('.hero-scena'), podpis = q('.hero-dol');
  const c = plotno.getContext('2d'), CEL = [1, 2, 1, 2];
  const t = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
  const TERAZ = [t.getHours() / 10 | 0, t.getHours() % 10, t.getMinutes() / 10 | 0, t.getMinutes() % 10];
  const OBROTY = TERAZ.map((z, i) => (CEL[i] - z + 10) % 10 + (i > 1 ? 10 : i ? 10 : 0));
  const POSTOJ = 650, OBROT = 1700, ODSTEP = 130, OTWARCIE = 850, KONIEC = POSTOJ + OBROT + 3 * ODSTEP;
  let w, h, dpr, s, rzedy, ox, oy, max, miasto, gotowe = false, start = 0, filmGra = false, czeka = false;
  const kursor = { x: 0, y: 0, cx: 0, cy: 0, r: 0, cel: 0 };

  const obraz = new Image(); obraz.onload = () => { gotowe = true; uklad(); };
  const wybierz = () => { const n = innerWidth / innerHeight < .8 ? 'media/miasto-ratusz-tel.webp' : 'media/miasto-ratusz.webp'; if (!obraz.src.endsWith(n)) obraz.src = n; };
  const szer = (znaki) => znaki.reduce((a, z) => a + CYFRA[z].adv, 0);
  // pozycje znaków w rzędzie, od lewej krawędzi pierwszego
  const pozycje = (znaki) => { let x = 0; return znaki.map((z) => { const p = x; x += CYFRA[z].adv; return p; }); };

  function uklad() {
    w = scena.clientWidth; h = scena.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    plotno.width = w * dpr; plotno.height = h * dpr;
    const dwa = w / h < .8, brzeg = Math.min(32, Math.max(16, w * .02)), gora = 64;
    const dol = h - podpis.offsetTop + (dwa ? 18 : 10), miejsce = h - gora - dol;
    if (dwa) {
      s = Math.min((w - 2 * brzeg) / 943, miejsce / 1440);
      const y = gora + (miejsce - 1440 * s) / 2, x = (w - 943 * s) / 2 - 21 * s;
      rzedy = [{ x, y: y + 700 * s, i: [0, 1], kropki: true }, { x, y: y + 1440 * s, i: [2, 3] }];
    } else {
      s = Math.min((w - 2 * brzeg) / 1743, miejsce / 700);
      rzedy = [{ x: (w - 1743 * s) / 2 - 21 * s, y: gora + (miejsce + 700 * s) / 2, i: [0, 1, 2, 3], kropki: true, srodek: true }];
    }
    ox = rzedy[0].x + 893 * s; oy = rzedy[0].y - 89.5 * s;
    max = 1.15 * Math.max(w / (142 * s), h / (179 * s));
    const k = Math.max(w / obraz.width, h / obraz.height) * 1.02;
    miasto = document.createElement('canvas'); miasto.width = plotno.width; miasto.height = plotno.height;
    const m = miasto.getContext('2d'); m.scale(dpr, dpr);
    m.drawImage(obraz, (w - obraz.width * k) / 2, (h - obraz.height * k) * .5, obraz.width * k, obraz.height * k);
    m.fillStyle = 'rgba(0,0,0,.5)'; m.fillRect(0, 0, w, h);
    const g = m.createLinearGradient(0, h - dol * 1.5, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
    m.fillStyle = g; m.fillRect(0, 0, w, h);
    rysuj();
  }

  const postep = () => spokojnie.matches ? 0 : Math.min(1, Math.max(0, -sekcja.getBoundingClientRect().top / (h * .85)));
  const wolno = (v) => 1 - (1 - v) ** 4;

  function zegar(czas) {
    c.fillStyle = '#fbad48';
    const obrot = TERAZ.map((_, i) => wolno(Math.min(1, Math.max(0, (czas - POSTOJ - i * ODSTEP) / OBROT))));
    for (const r of rzedy) {
      const zn = (tab) => r.srodek ? [tab[0], tab[1], ':', tab[2], tab[3]] : r.kropki ? [tab[0], tab[1], ':'] : [tab[2], tab[3]];
      const od = pozycje(zn(TERAZ)), doo = pozycje(zn(CEL)), zap = r.srodek ? (szer(zn(CEL)) - szer(zn(TERAZ))) / 2 : 0;
      c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.beginPath(); c.rect(0, r.y - 712 * s, w, 724 * s); c.clip();
      // aktualna godzina bywa szersza niż 12:12, więc na starcie ściska się do szerokości ekranu
      const wolne = w - 2 * Math.min(32, Math.max(16, w * .02)), wys = Math.min(1, wolne / (szer(zn(TERAZ)) * s)), srodek = r.srodek ? w / 2 : r.x + 21 * s;
      let nr = 0;
      zn(CEL).forEach((z, k) => {
        const i = z === ':' ? -1 : r.i[nr++], o = i < 0 ? obrot[Math.min(3, r.i[1])] : obrot[i];
        const sx = wys + (1 - wys) * o, x = srodek + (r.x + ((od[k] + zap) * (1 - o) + doo[k] * o) * s - srodek) * sx;
        const znak = (co, dy) => { c.setTransform(s * sx * dpr, 0, 0, s * dpr, x * dpr, (r.y + dy * s) * dpr); c.fill(CYFRA[co].d); };
        if (i < 0) return znak(':', 0);
        const v = OBROTY[i] * o, n = Math.floor(v), f = v - n, cyfra = (TERAZ[i] + n) % 10;
        znak(cyfra, -f * 800); if (f > .001) znak((cyfra + 1) % 10, (1 - f) * 800);
      });
      c.restore();
    }
  }

  function rysuj() {
    czeka = false; if (!gotowe) return;
    const p = postep(), e = p * p * (3 - 2 * p);
    scena.style.setProperty('--zejscie', Math.max(0, (p - .35) / .65)); scena.style.setProperty('--e', e.toFixed(4));
    plotno.hidden = p >= 1; if (p >= 1) return;
    let czas = start ? performance.now() - start : 0;
    if (spokojnie.matches || p > .02) { start ||= 1; czas = 1e9; }
    const z = Math.exp(Math.log(max) * e), ruch = 1 - (1 - p) ** 2.2;
    const fx = ox + (w / 2 - ox) * ruch, fy = oy + (h / 2 - oy) * ruch, zm = 1 + e * .5;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    c.drawImage(miasto, (1 - zm) * plotno.width / 2, (1 - zm) * plotno.height / 2, plotno.width * zm, plotno.height * zm);
    if (czas < KONIEC || !filmGra && czas < KONIEC + 1500) { zegar(Math.min(czas, KONIEC)); if (start) zaplanuj(); return; }
    otwarcie ||= performance.now();
    const cyfry = () => { for (const r of rzedy) {
      const zn = r.srodek ? [1, 2, ':', 1, 2] : r.kropki ? [1, 2, ':'] : [1, 2];
      pozycje(zn).forEach((px, k) => { c.setTransform(s * z * dpr, 0, 0, s * z * dpr, (fx + (r.x + px * s - ox) * z) * dpr, (fy + (r.y - oy) * z) * dpr); c.fill(CYFRA[zn[k]].d); });
    } };
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; cyfry();
    if (kursor.r > .01) { const a = 142 * s * kursor.r * .8, b = a * 179 / 142, x = kursor.x - a / 2, y = kursor.y - b / 2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillRect(x, y, a, b); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#fbad48'; c.lineWidth = 4 * kursor.r; c.strokeRect(x, y, a, b); }
    const o = spokojnie.matches || p > .02 ? 1 : Math.min(1, (performance.now() - otwarcie) / OTWARCIE);
    if (o < 1) { c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(251,173,72,${(1 - o) ** 1.5})`; cyfry(); zaplanuj(); }
    // kropka przy kursorze dogania go i znika, gdy strona zaczyna się przewijać
    const cel = p > .02 || o < 1 ? 0 : kursor.cel;
    kursor.x += (kursor.cx - kursor.x) * .18; kursor.y += (kursor.cy - kursor.y) * .18; kursor.r += (cel - kursor.r) * .16;
    if (Math.abs(cel - kursor.r) > .01 || kursor.r > .01 && Math.hypot(kursor.cx - kursor.x, kursor.cy - kursor.y) > .4) zaplanuj();
  }
  let otwarcie = 0;
  const zaplanuj = () => { if (!czeka) { czeka = true; requestAnimationFrame(rysuj); } };

  wybierz();
  addEventListener('scroll', zaplanuj, { passive: true });
  addEventListener('resize', () => { if (innerWidth !== w || Math.abs(scena.clientHeight - h) > 1) { wybierz(); if (gotowe) uklad(); } });
  document.fonts.ready.then(() => { if (gotowe) uklad(); start ||= performance.now(); zaplanuj(); });
  scena.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    kursor.cx = e.clientX; kursor.cy = e.clientY;
    scena.style.setProperty('--mx', ((.5 - e.clientX / w) * 26).toFixed(1)); scena.style.setProperty('--my', ((1 - e.clientY / h) * 10).toFixed(1));
    if (kursor.r < .02) { kursor.x = e.clientX; kursor.y = e.clientY; }
    kursor.cel = e.target.closest('a,button') ? 0 : 1; zaplanuj();
  });
  scena.addEventListener('pointerleave', () => { kursor.cel = 0; zaplanuj(); });

  film.addEventListener('playing', () => { filmGra = true; zaplanuj(); }, { once: true });
  const gra = () => spokojnie.matches ? film.pause() : film.play().catch(() => {});
  spokojnie.addEventListener('change', () => { gra(); uklad(); });
  new IntersectionObserver(([x]) => x.isIntersecting ? gra() : film.pause()).observe(sekcja);
}
