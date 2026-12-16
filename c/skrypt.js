const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)];
const korzen = document.documentElement;
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches;
const waskie = matchMedia('(max-width: 860px)');
korzen.classList.add(spokojnie ? 'spokojnie' : 'ruch');
const sekcje = $$('[data-tlo]'), gora = $('.gora');

const ogr = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const odc = (x, a, b) => ogr((x - a) / (b - a));
const miekko = t => t * t * (3 - 2 * t);
const wylot = t => 1 - (1 - t) ** 4;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const kolor = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], t))).join()})`; };

/* ---------- odliczanie do niedzieli 12:12 czasu w Poznaniu ---------- */
const odliczanie = () => {
  const cz = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts().map(p => [p.type, p.value]));
  const teraz = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(cz.weekday) * 1440 + +cz.hour * 60 + +cz.minute, start = 732;
  if (teraz >= start && teraz < start + 90) return 'Nabożeństwo właśnie trwa';
  const m = (start - teraz + 10080) % 10080, d = Math.floor(m / 1440), g = Math.floor(m % 1440 / 60);
  const dni = d && `<b>${d}</b> ${d === 1 ? 'dzień' : 'dni'}`, godz = (g || d) && `<b>${g}</b> godz.`;
  return `Zaczynamy za ${[dni, godz, `<b>${m % 60}</b> min`].filter(Boolean).join(' ')}`;
};
const pokazOdliczanie = () => $$('[data-odliczanie]').forEach(e => e.innerHTML = odliczanie());
pokazOdliczanie(); setInterval(pokazOdliczanie, 20000);

/* ---------- otwarcie: góra ze zdjęć rozchodzi się na ludzi, słońce zalewa ekran ---------- */
const otwarcie = $('.otwarcie'), plan = $('.plan'), heroTekst = $('.hero-tekst'), zaproszenie = $('.zaproszenie'), zdanie = $('.zdanie');
if (!spokojnie) zdanie.innerHTML = zdanie.textContent.split(' ').map(s => `<span>${s}</span>`).join(' ');
const slowa = $$('span', zdanie);

// A: kamień w górze, B: miejsce po rozejściu (ułamki ekranu), skąd: kierunek wlotu
const GORA = {
  szeroko: { w: 1440, h: 900, slonce: [1149, 336, 248], k: {
    szczyt: [[985, 148], [1128, 288], [1116, 502], [633, 482], [809, 315]],
    prawa: [[1139, 296], [1212, 243], [1440, 452], [1440, 652], [1127, 592]],
    film: [[624, 494], [1115, 514], [1099, 707], [1083, 900], [552, 900]],
    lewa1: [[611, 504], [595, 600], [580, 694], [424, 684], [517, 594]],
    lewa2: [[413, 695], [578, 706], [559, 803], [540, 900], [212, 900]],
    dol: [[1126, 604], [1440, 664], [1440, 782], [1440, 900], [1095, 900]] },
    B: { szczyt: [.29, .115, .17, .2], prawa: [.8, .17, .165, .36], film: [.5, .76, .23, .27], lewa1: [.05, .18, .12, .23], lewa2: [.03, .59, .2, .33], dol: [.79, .6, .19, .34] } },
  wasko: { w: 390, h: 560, slonce: [262, 128, 108], k: {
    szczyt: [[160, 40], [240, 117], [233, 290], [0, 303], [0, 198]],
    prawa: [[250, 117], [288, 86], [390, 180], [390, 338], [243, 295]],
    film: [[0, 313], [232, 300], [229, 430], [226, 560], [0, 560]],
    dol: [[242, 305], [390, 348], [390, 454], [390, 560], [236, 560]] },
    B: { szczyt: [.04, .112, .44, .19], prawa: [.54, .1, .5, .18], film: [-.05, .69, .52, .19], dol: [.52, .68, .44, .2] } }
};
const KAMIENIE = { film: [.1, 1.1, -5, 0], lewa2: [-.7, .7, 14, .08], dol: [.7, .8, -12, .14], lewa1: [.25, 1.3, -24, .26], prawa: [.9, -.4, 18, .34], szczyt: [1.5, -.1, 16, .46] };
const SKOS = [[.06, 0, 0, .05], [0, .05, .05, 0], [.05, .02, 0, .06], [.03, .05, .05, 0], [0, .03, .04, .05], [.05, 0, .02, .05]];
const kamienie = Object.entries(KAMIENIE).map(([n, [dx, dy, obrot, opoznienie]], i) => ({ n, el: $('.k-' + n), dx, dy, obrot, opoznienie, i }));

// Czworokąt B dostaje piąty punkt na boku i taką kolejność, żeby kształt po drodze się nie skręcał.
const dopasuj = (A, [x, y, w, h], i) => {
  const [a, b, c, d] = SKOS[i], r = [[x + w * a, y + h * b], [x + w * (1 - c), y + h * d], [x + w, y + h * (1 - b)], [x + w * c, y + h * (1 - a)]];
  const bx = A.map(p => p[0]), by = A.map(p => p[1]), mx = Math.min(...bx), my = Math.min(...by), W = Math.max(...bx) - mx, H = Math.max(...by) - my;
  let naj, min = 1e9;
  for (let bok = 0; bok < 4; bok++) {
    const q = [...r]; q.splice(bok + 1, 0, [(r[bok][0] + r[(bok + 1) % 4][0]) / 2, (r[bok][1] + r[(bok + 1) % 4][1]) / 2]);
    for (let o = 0; o < 5; o++) {
      const s = q.map((_, k) => q[(k + o) % 5]);
      const e = s.reduce((z, p, k) => z + Math.hypot((p[0] - x) / w - (A[k][0] - mx) / W, (p[1] - y) / h - (A[k][1] - my) / H), 0);
      if (e < min) [min, naj] = [e, s];
    }
  }
  return naj;
};
const zaokraglona = (pts, r) => pts.map((p, i) => {
  const a = pts[(i + 4) % 5], b = pts[(i + 1) % 5];
  const do_ = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(r, d / 2.2) / d; return `${(p[0] + (q[0] - p[0]) * t).toFixed(1)} ${(p[1] + (q[1] - p[1]) * t).toFixed(1)}`; };
  return `${i ? 'L' : 'M'}${do_(a)}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${do_(b)}`;
}).join('') + 'Z';

let U;
const zmierz = () => {
  const w = plan.clientWidth, h = $('.scena').clientHeight, G = waskie.matches ? GORA.wasko : GORA.szeroko;
  let sx, sy, ox, oy;
  if (waskie.matches) { const od = $('.odliczanie', heroTekst), gora = heroTekst.offsetTop + od.offsetTop + od.offsetHeight; sx = w / G.w; ox = 0; sy = Math.max(.6 * sx, (h - gora + 26) / G.h); oy = gora - 26; }
  else { sx = sy = Math.min(w, 1.6 * h) / G.w; ox = w - G.w * sx; oy = h - G.h * sy; }
  U = { w, h, sx, sy, ox, oy, slonce: [ox + G.slonce[0] * sx, oy + G.slonce[1] * sy, G.slonce[2] * sx], A: {}, B: {} };
  kamienie.forEach(k => {
    const a = G.k[k.n]; k.el.hidden = !a; if (!a) return;
    U.A[k.n] = a.map(([x, y]) => [ox + x * sx, oy + y * sy]);
    const [x, y, bw, bh] = G.B[k.n]; U.B[k.n] = dopasuj(U.A[k.n], [x * w, Math.max(88, y * h), bw * w, bh * h], k.i);
  });
};

const NIEBO = { swit: ['#ffae2b', '#f98d4e', '#ee7258', '#de5c58', '#cf4f5b'], dzien: ['#ffb02e', '#ffc36b', '#ffb37a', '#ffa47b', '#ff967a'] };
let mysz = [0, 0], myszC = [0, 0];
const rysujOtwarcie = (p, t) => { // p: przewinięcie 0..1, t: sekundy od wejścia
  const { w, h } = U, zalew = p => miekko(odc(p, .1, .5));
  // słońce i pierścienie światła: jedno tło z ostrymi kołami, bez rozmytych przejść
  const ws = wylot(odc(t, .1, 2)), z = zalew(p), [sx, sy, r0] = U.slonce, max = Math.hypot(w, h);
  const cx = mix(sx, w * .5, z) - myszC[0] * 10, cy = mix(sy + (1 - ws) * r0 * 1.7, h * .5, z) - myszC[1] * 8;
  const kol = NIEBO.swit.map((c, i) => kolor(c, NIEBO.dzien[i], miekko(odc(t, .2, 1.9))));
  const R = [1, 1.42, 1.9, 2.46].map((f, i) => r0 * (1 + (f - 1) * wylot(odc(t, .35 + i * .16, 2 + i * .2))) + max * 1.1 * miekko(odc(p, .1 + (3 - i) * -.02 + .06, .5 - (3 - i) * .05)));
  let st = `${kol[0]} ${R[0] - .6}px`;
  for (let i = 1; i < 5; i++) st += `,${kol[i]} ${R[i - 1] + .2}px` + (i < 4 ? `,${kol[i]} ${R[i] - .6}px` : '');
  plan.style.background = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px,${st})`;

  for (const k of kamienie) {
    const A = U.A[k.n]; if (!A) continue;
    const B = U.B[k.n], b = miekko(odc(p, .09 + k.i * .015, .41 + k.i * .015)), we = wylot(odc(t, .1 + k.opoznienie, 1.35 + k.opoznienie));
    const P = A.map((q, j) => [mix(q[0], B[j][0], b), mix(q[1], B[j][1], b)]);
    const xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), kw = Math.max(...xs) - x0, kh = Math.max(...ys) - y0;
    const gleb = 6 + k.i * 3, dryf = -odc(p, .5, 1) * (4 + k.i * 1.6);
    const dx = k.dx * (1 - we) * w * .34 + myszC[0] * gleb, dy = k.dy * (1 - we) * h * .5 + myszC[1] * gleb + dryf;
    const s = k.el.style;
    s.width = kw.toFixed(1) + 'px'; s.height = kh.toFixed(1) + 'px';
    s.transform = `translate(${(x0 + dx).toFixed(1)}px,${(y0 + dy).toFixed(1)}px) rotate(${(k.obrot * (1 - we) + Math.sin(b * Math.PI) * k.obrot * .7).toFixed(2)}deg)`;
    s.opacity = odc(t, k.opoznienie, k.opoznienie + .25);
    s.clipPath = `path("${zaokraglona(P.map(q => [q[0] - x0, q[1] - y0]), waskie.matches ? 7 : 9)}")`;
  }
  const u = odc(p, .07, .24);
  heroTekst.style.transform = `translate(${-u * u * w * .3}px,0)`; heroTekst.style.opacity = 1 - u; heroTekst.style.visibility = u === 1 ? 'hidden' : '';
  if (spokojnie) return;
  zaproszenie.style.visibility = p > .3 ? 'visible' : 'hidden';
  slowa.forEach((s, i) => { const v = wylot(odc(p, .43 + i * .014, .54 + i * .014)); s.style.opacity = v; s.style.transform = `translateY(${(1 - v) * .5}em) rotate(${(1 - v) * 4}deg)`; });
};

/* ---------- Ewangelia: dzień, noc i świt w jednym krajobrazie ---------- */
const N = 'http://www.w3.org/2000/svg';
const brzegY = x => 798 + 13 * Math.sin((x - 1180) / 190) - 22 * Math.sin((x - 900) / 620);
let los = 7; const rnd = () => (los = los * 16807 % 2147483647) / 2147483647;
const przygotujPejzaz = svg => {
  let d = 'M-400 1300'; for (let x = -400; x <= 2800; x += 40) d += `L${x} ${brzegY(x).toFixed(1)}`;
  $('.p-brzeg', svg).setAttribute('d', d + 'V1300Z');
  $('.p-dal', svg).setAttribute('d', 'M-900 1300V640L-620 560-380 620-120 500 130 610 360 520 600 600 800 470 1010 590 1240 520 1480 560 1700 450 1930 580 2160 490 2420 590 2700 500 3300 620V1300Z');
  // profil z logo: szczyt, siodło, drugi szczyt
  $('.p-gora', svg).setAttribute('d', 'M-900 1500V800L60 742 380 700 620 742 1200 420 1356 572 1471 506 1780 752 2060 690 2380 752 3300 700V1500Z');
  $('.p-cien', svg).setAttribute('d', 'M1200 420 1356 572 1400 1500H1230L1190 900 1236 640ZM1471 506 1780 752 1840 1500H1560L1500 760Z');
  $('.p-gwiazdy', svg).innerHTML = Array.from({ length: 170 }, () => [rnd() * 2400 - 100, rnd() * 620 - 130])
    .filter(([x, y]) => !(x > 260 && x < 930 && y > 170 && y < 370 || x > 980 && x < 1420 && y > 70 && y < 280)) // bez gwiazd pod tekstem
    .map(([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1 + rnd() ** 3 * 3).toFixed(1)}" style="animation-delay:${(-rnd() * 5).toFixed(1)}s"/>`).join('');
  $('.p-odbicie', svg).innerHTML = Array.from({ length: 6 }, (_, i) => `<rect x="${-190 + i * 24 + (i % 2) * 26}" y="${8 + i * 15}" width="${330 - i * 46}" height="7" rx="3.5"/>`).join('');
  const choinka = (x, s) => `<path d="M${x} ${brzegY(x) + 4}v${-14 * s}h${-17 * s}l${12 * s} ${-19 * s}h${-7 * s}l${12 * s} ${-25 * s} ${12 * s} ${25 * s}h${-7 * s}l${12 * s} ${19 * s}h${-17 * s}z"/>`;
  $('.p-drzewa', svg).innerHTML = [[330, 2], [395, 1.5], [455, 2.3], [1330, 1.6], [1386, 2.2], [1440, 1.4], [1720, 2.4], [1786, 1.7], [1850, 2.1], [2080, 1.6]].map(([x, s]) => choinka(x, s)).join('');
  $('.p-slady', svg).innerHTML = Array.from({ length: 22 }, (_, i) => { const x = 1262 - i * 13; return `<ellipse cx="${x}" cy="${(brzegY(x) + 11 + (i % 2) * 5).toFixed(1)}" rx="3.4" ry="1.7"/>`; }).join('');
};
const PORY = [ // [g, niebo, h1, h2, h3, dal, góra, cień, jezioro, brzeg]
  [0, '#ffc49c', '#ffdf8e', '#ffd693', '#ffcd98', '#f6a284', '#ee7459', '#cf5552', '#4fb0ae', '#0e5560'],
  [.1, '#f6e3b6', '#ffe495', '#fbe0a4', '#f6dfb0', '#ebbb8b', '#f27b5b', '#d45853', '#45a9aa', '#0e5560'],
  [.2, '#a9dfdb', '#ffe79b', '#f3ecb6', '#cfe8cf', '#78c6c0', '#f47c5d', '#d75c52', '#3aa3a5', '#0e5560'],
  [.26, '#f5dfae', '#ffdc84', '#ffd08a', '#fbd49a', '#e0b583', '#e86c59', '#c55053', '#5b8dae', '#17485e'],
  [.32, '#ffb48a', '#ffd16e', '#ffc073', '#ffb97f', '#e2806f', '#d95d55', '#b24353', '#8a6f9e', '#22365a'],
  [.43, '#a53e5c', '#f27a4d', '#d95d55', '#bd4a5a', '#7d2f58', '#54234d', '#3d1a42', '#6b2c56', '#1d1636'],
  [.53, '#10223f', '#17304f', '#142b49', '#122744', '#152b48', '#0b1a30', '#081426', '#122a47', '#050d1c'],
  [.69, '#10223f', '#1d3858', '#172f4f', '#132847', '#152b48', '#0b1a30', '#081426', '#122a47', '#050d1c'],
  [.74, '#7d3a66', '#cf5f5c', '#b04d5e', '#963f61', '#552c57', '#321c42', '#241433', '#4d3468', '#151028'],
  [.79, '#f0765f', '#ffc04a', '#ffa55a', '#f98b5d', '#a53e5c', '#7a2f58', '#5a234d', '#7c4f86', '#2b1b40'],
  [.855, '#ffa583', '#ffd06c', '#ffc07c', '#ffb083', '#d0736f', '#b84f58', '#963b52', '#5f86b0', '#1c3a52'],
  [.92, '#ffc6a0', '#ffe08f', '#ffd897', '#ffcf9b', '#f6a284', '#ee7459', '#cf5552', '#4fb0ae', '#0e5560'],
  [1, '#ffc6a0', '#ffe08f', '#ffd897', '#ffcf9b', '#f6a284', '#ee7459', '#cf5552', '#4fb0ae', '#0e5560']];
const KLASY = ['niebo', 'h1', 'h2', 'h3', 'dal', 'gora', 'cien', 'jezioro', 'brzeg'];
const rysujPejzaz = (svg, g) => {
  const el = svg.el ??= Object.fromEntries(['niebo', 'h1', 'h2', 'h3', 'dal', 'gora', 'cien', 'jezioro', 'brzeg', 'swiat', 'gwiazdy', 'brak', 'slonce', 'foto', 'masyw', 'woda', 'odbicie', 'drzewa', 'slady', 'czlowiek', 'noga2'].map(n => [n, $('.p-' + n, svg)]).concat([['noga', $('.p-noga', svg)], ['przod', $('.p-przod', svg)]]));
  const u = (n, o) => { for (const k in o) el[n].setAttribute(k, o[k]); };
  let i = PORY.findIndex((q, j) => j && g <= q[0]); if (i < 1) i = PORY.length - 1;
  const a = PORY[i - 1], b = PORY[i], t = odc(g, a[0], b[0]);
  KLASY.forEach((n, j) => u(n, { fill: kolor(a[j + 1], b[j + 1], t) })); u('drzewa', { fill: kolor(a[9], b[9], t) });

  const tel = waskie.matches, X = 1200, W = tel ? { dx: 0, gora: 120, dzien: 520, r: 128, fotoY: innerHeight < 720 ? 602 : 570, fotoR: innerHeight < 720 ? 138 : 164, sink: 330, kres: 1035, powrot: 45 } : { dx: 265, gora: 0, dzien: 345, r: 150, fotoY: 400, fotoR: 252, sink: 270, kres: 985, powrot: 130 };
  u('swiat', { transform: `translate(${W.dx} 0)` }); u('przod', { transform: `translate(${tel ? 20 : 190} 0)` });
  const opad = miekko(odc(g, .76, .95)); // kamera podnosi się ku słońcu
  // słońce: wschodzi nad szczyt, zachodzi za górę, wraca większe i otwiera się na zdjęcie chrztu
  let sy, r = W.r;
  if (g < .5) sy = g < .2 ? mix(W.dzien + 105, W.dzien - 40, miekko(odc(g, -.12, .2))) : mix(W.dzien - 40, 1060, miekko(odc(g, .24, .5)));
  else { const w = miekko(odc(g, .72, .9)); sy = mix(1000, W.fotoY, w); r = mix(W.r, W.fotoR, miekko(odc(g, .74, .92))); }
  u('slonce', { cx: X, cy: sy, r });
  const f = miekko(odc(g, .8, .92)), rf = r * mix(0, .94, f);
  u('foto', { transform: `translate(${X} ${sy}) scale(${Math.max(rf, .001)})` });
  [['h1', 1.45], ['h2', 1.95], ['h3', 2.55]].forEach(([n, k]) => u(n, { cx: X, cy: sy, r: r * k * (g > .5 ? mix(1.25, 1, f) : 1) }));
  const noc = odc(g, .44, .54) * (1 - odc(g, .7, .78));
  u('gwiazdy', { opacity: noc });
  u('brak', { cx: X, cy: W.dzien - 40, r: W.r, opacity: noc * .75 }); // puste miejsce po słońcu
  u('masyw', { transform: `translate(0 ${W.gora + opad * W.sink})` }); u('dal', { transform: `translate(0 ${W.gora * .8 + opad * W.sink * .8})` });
  u('woda', { transform: `translate(0 ${(tel ? 738 : 716) + opad * 44})` });
  u('odbicie', { transform: `translate(${X} 0)`, fill: g > .5 ? '#ffe3a1' : '#ffe79b', opacity: Math.max(1 - odc(g, .3, .44), odc(g, .8, .92)) * .9 });
  // człowiek odchodzi od słońca, a o świcie odwraca się i rusza z powrotem
  const idzie = miekko(odc(g, .22, .62)), wraca = miekko(odc(g, .84, 1)), x = mix(1262, W.kres, idzie) + wraca * W.powrot, krok = Math.sin(x / 7) * 24 * (g > .22 && g < .62 || g > .84 && g < 1 ? 1 : 0);
  u('czlowiek', { transform: `translate(${x.toFixed(1)} ${(brzegY(x) + 6).toFixed(1)})` });
  u('noga', { transform: `rotate(${krok} 0 -26)` }); u('noga2', { transform: `rotate(${-krok} 0 -26)` });
  [...el.slady.children].forEach((s, j) => s.setAttribute('opacity', 1262 - j * 13 > x - wraca * W.powrot + 6 ? .85 : 0));
};

const ewangelia = $('.ewangelia'), kadr = $('.kadr'), pejzaz = $('.pejzaz'), kroki = $$('.krok').map(e => ({ e, od: +e.dataset.od, do: +e.dataset.do }));
przygotujPejzaz(pejzaz);
if (spokojnie) { // bez przypinania: trzy nieruchome obrazy, każdy przy swoim kroku
  $$('article.krok', ewangelia).forEach((a, i) => { const s = pejzaz.cloneNode(true); a.prepend(s); rysujPejzaz(s, [.2, .62, 1][i]); });
  pejzaz.remove();
}
const rysujEwangelie = g => {
  rysujPejzaz(pejzaz, g);
  for (const k of kroki) {
    const v = Math.min(miekko(odc(g, k.od, k.od + .045)), 1 - miekko(odc(g, k.do - .035, k.do)));
    k.e.style.opacity = v; k.e.style.visibility = v < .02 ? 'hidden' : 'visible';
    k.e.style.transform = `translateY(${((g < (k.od + k.do) / 2 ? 1 : -1) * (1 - v) * 46).toFixed(1)}px)`;
  }
  const noc = g > .4 && g < .8;
  if (noc !== kadr.classList.contains('noc')) { kadr.classList.toggle('noc', noc); naglowek(); }
};

/* ---------- jedna pętla: przewijanie z lekką bezwładnością ---------- */
const postep = e => { const r = e.getBoundingClientRect(); return ogr(-r.top / (r.height - innerHeight)); };
const naEkranie = e => { const r = e.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50; };
zmierz();
if (spokojnie) {
  const raz = () => { zmierz(); rysujOtwarcie(0, 9); }; raz(); addEventListener('resize', raz); document.fonts.ready.then(raz);
} else {
  let p = postep(otwarcie), g = postep(ewangelia), t0 = p > .05 ? -9e3 : null, bylo = 0, ostP = -1, ostG = -1, brudne = true;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => mysz = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1], { passive: true });
  const petla = czas => {
    t0 ??= czas; const dt = Math.min(60, czas - bylo); bylo = czas; const k = 1 - Math.exp(-dt / 85), t = (czas - t0) / 1000;
    const dobij = (c, cel) => Math.abs(cel - c) < .0004 ? cel : c + (cel - c) * k;
    p = dobij(p, postep(otwarcie)); g = dobij(g, postep(ewangelia));
    const ruszaMysz = Math.hypot(mysz[0] - myszC[0], mysz[1] - myszC[1]) > .004;
    myszC = myszC.map((c, i) => c + (mysz[i] - c) * (1 - Math.exp(-dt / 220)));
    if (naEkranie(otwarcie) && (brudne || p !== ostP || t < 3.2 || ruszaMysz)) { rysujOtwarcie(p, t); ostP = p; }
    if (naEkranie(ewangelia) && (brudne || g !== ostG)) { rysujEwangelie(g); ostG = g; }
    brudne = false; requestAnimationFrame(petla);
  };
  rysujOtwarcie(p, 0); rysujEwangelie(g); requestAnimationFrame(petla);
  const od_nowa = () => { zmierz(); brudne = true; }; addEventListener('resize', od_nowa); document.fonts.ready.then(od_nowa);
}

/* ---------- nagłówek bierze kolor sekcji, nad którą stoi ---------- */
function naglowek() {
  const s = sekcje.findLast(e => e.getBoundingClientRect().top <= 88) ?? sekcje[0];
  let tlo = s.dataset.tlo; const start = s === otwarcie && !spokojnie;
  if (start) tlo = 'brak';
  if (tlo === 'brak' && s.getBoundingClientRect().bottom < innerHeight - 2) tlo = start ? 'slonce' : 'swit'; // scena odjezdza, tekst nie moze wejsc pod menu
  if (spokojnie && tlo === 'brak') tlo = 'mieta';
  gora.dataset.kolor = tlo; gora.classList.toggle('jasny', ['jezioro', 'noc'].includes(tlo) || s === ewangelia && !spokojnie && kadr.classList.contains('noc'));
  korzen.classList.toggle('przewiniete', scrollY > innerHeight * .45);
}
addEventListener('scroll', naglowek, { passive: true }); naglowek();

/* ---------- filmy grają tylko na ekranie ---------- */
if (!spokojnie) {
  const kino = new IntersectionObserver(w => w.forEach(f => f.isIntersecting ? f.target.play().catch(() => {}) : f.target.pause()), { threshold: .15 });
  $$('video').forEach(v => kino.observe(v));
}

/* ---------- dom w burzy i zegar z twarzy ---------- */
$('.d-deszcz').innerHTML = Array.from({ length: 46 }, (_, i) => `<path d="M${(rnd() * 460 - 10).toFixed(0)} ${(rnd() * 400 - 400).toFixed(0)}l-9 34" style="animation-delay:${(-rnd()).toFixed(2)}s"/>`).join('');
const puszczaj = (e, klasa, ms) => { if (spokojnie || e.classList.contains(klasa)) return; e.classList.add(klasa); if (ms) setTimeout(() => e.classList.remove(klasa), ms); };
const burza = () => puszczaj($('.domek'), 'burza', 6200);
const zegar = $('.zegar'), nakrec = () => { if (spokojnie) return; zegar.classList.remove('zlozony'); zegar.classList.add('rozrzucony'); void zegar.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => { zegar.classList.remove('rozrzucony'); zegar.classList.add('zlozony'); })); };
if (!spokojnie) {
  zegar.classList.add('rozrzucony');
  new IntersectionObserver((w, o) => { if (w[0].isIntersecting) { burza(); o.disconnect(); } }, { threshold: .7 }).observe($('.domek'));
  new IntersectionObserver((w, o) => { if (w[0].isIntersecting) { nakrec(); o.disconnect(); } }, { threshold: .6 }).observe(zegar);
}
$('.domek').addEventListener('click', burza); zegar.addEventListener('click', nakrec);

/* ---------- kafel rozwija się w szczegóły (View Transitions) ---------- */
const okno = $('.szczegoly'), przejscie = f => document.startViewTransition && !spokojnie ? document.startViewTransition(f).finished : (f(), Promise.resolve());
let otwarty;
$$('.kafel').forEach(k => $('button', k).addEventListener('click', () => {
  otwarty = k; const foto = $('.kafel-foto', k); foto.style.viewTransitionName = 'kafel-foto'; k.style.viewTransitionName = 'kafel';
  przejscie(() => {
    foto.style.viewTransitionName = k.style.viewTransitionName = '';
    const c = foto.firstElementChild.cloneNode(true); $('.szcz-foto').replaceChildren(c); if (c.play && !spokojnie) { c.muted = true; c.play().catch(() => {}); }
    $('#szcz-tytul').innerHTML = $('strong', k).innerHTML; $('.szcz-tekst .dzien').innerHTML = $('.dzien', k).innerHTML; $('.szcz-tresc').innerHTML = $('.wiecej', k).innerHTML;
    okno.dataset.kolor = k.classList[1]; korzen.classList.add('okno-otwarte'); okno.showModal();
  });
}));
const zamknij = () => {
  const k = otwarty, foto = $('.kafel-foto', k);
  przejscie(() => { okno.close(); korzen.classList.remove('okno-otwarte'); foto.style.viewTransitionName = 'kafel-foto'; k.style.viewTransitionName = 'kafel'; })
    .finally(() => { foto.style.viewTransitionName = k.style.viewTransitionName = ''; $('.szcz-foto').replaceChildren(); });
};
okno.addEventListener('cancel', e => { e.preventDefault(); zamknij(); });
okno.addEventListener('click', e => { if (e.target === okno || e.target.closest('.szcz-zamknij')) zamknij(); else if (e.target.closest('a[href^="#"]')) zamknij(); });

/* ---------- fala dźwięku w kształcie grzbietu ---------- */
const fala = $('.fala'), pioro = fala.getContext('2d'), G = [[0, .2], [.16, .3], [.3, .22], [.5, .98], [.59, .56], [.65, .72], [.82, .26], [1, .36]];
const grzbiet = x => { const i = Math.max(1, G.findIndex(q => x <= q[0])); return mix(G[i - 1][1], G[i][1], odc(x, G[i - 1][0], G[i][0])); };
let glosno = 1, glosnoC = 1, falaWidac = false;
const rysujFale = t => {
  const d = Math.min(2, devicePixelRatio), w = fala.clientWidth, h = fala.clientHeight;
  if (fala.width !== Math.round(w * d)) { fala.width = Math.round(w * d); fala.height = Math.round(h * d); }
  pioro.setTransform(d, 0, 0, d, 0, 0); pioro.clearRect(0, 0, w, h);
  const szer = w < 600 ? 4 : 7, n = Math.floor(w / (szer * 1.75)), graj = t / 26000 % 1; glosnoC += (glosno - glosnoC) * .06;
  const wys = x => h * .78 * grzbiet(x) * (.8 + .2 * glosnoC * Math.sin(t / 310 + x * 46) * Math.sin(t / 470 + x * 19));
  const sx = graj * w, sy = h - h * .78 * grzbiet(graj) - 22;
  pioro.fillStyle = '#ffb02e'; pioro.beginPath(); pioro.arc(sx, Math.max(20, sy), w < 600 ? 11 : 17, 0, 7); pioro.fill();
  for (let i = 0; i < n; i++) { const x = (i + .5) / n, v = wys(x); pioro.fillStyle = x < graj ? '#ff8a6b' : '#2f5d7c'; pioro.beginPath(); pioro.roundRect(x * w - szer / 2, h - v, szer, v, [szer / 2, szer / 2, 0, 0]); pioro.fill(); }
  if (falaWidac && !spokojnie) requestAnimationFrame(rysujFale);
};
new IntersectionObserver(([w]) => { const bylo = falaWidac; falaWidac = w.isIntersecting; if (falaWidac && !bylo) requestAnimationFrame(t => rysujFale(spokojnie ? 13000 : t)); }).observe(fala);
$('.k-foto').addEventListener('pointerenter', () => glosno = 2.6); $('.k-foto').addEventListener('pointerleave', () => glosno = 1);

$$('#menu-tel nav a').forEach(a => a.addEventListener('click', () => $('#menu-tel').hidePopover()));
