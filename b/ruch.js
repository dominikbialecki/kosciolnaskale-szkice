import { hero } from './hero.js';
import { woda } from './woda.js';
import { mozaika } from './mozaika.js';

export const spokojnie = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const przyciete = (v) => Math.min(1, Math.max(0, v));

/* Litery: napis zostaje dla czytników ekranu, widoczna kopia jest pocięta na litery */
for (const el of $$('[data-litery]')) {
  const tekst = el.textContent; let i = 0;
  const widoczne = document.createElement('span'); widoczne.ariaHidden = 'true';
  for (const slowo of tekst.split(' ')) {
    const s = document.createElement('span'); s.className = 'slowo';
    for (const z of slowo) {
      const l = document.createElement('span'); l.className = 'l'; l.textContent = z;
      const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12543.123, los = [a - Math.floor(a), b - Math.floor(b)];
      l.style.cssText = `--i:${i};--x:${((los[0] - .3) * 70).toFixed(1)}vw;--y:${(-los[1] * 46 - 4).toFixed(1)}svh;--r:${((los[0] - .5) * 90).toFixed(0)}deg`;
      s.append(l); i++;
    }
    widoczne.append(s, el.hasAttribute('data-blisko') ? document.createElement('wbr') : ' ');
  }
  const czytany = document.createElement('span'); czytany.className = 'ukryte'; czytany.textContent = tekst.replace('@ ', '@');
  el.replaceChildren(czytany, widoczne);
}

hero($('[data-hero]'), spokojnie);
woda($('[data-ewangelia]'), spokojnie);
mozaika($('[data-jedno]'), spokojnie);

/* Pasek: po hero staje się czarny i pokazuje godzinę */
new IntersectionObserver(([x]) => $('[data-pasek]').classList.toggle('pelny', !x.isIntersecting), { rootMargin: '-170px 0px 0px' }).observe($('[data-hero]'));
$$('.menu-tel a').forEach((a) => a.addEventListener('click', () => $('#menu-tel').hidePopover()));

/* „Każdy jest”: każda litera ma inną grubość, a przewijanie przesuwa przez nie falę */
(() => {
  const el = $('[data-fala]'), kopie = $$('[data-fala]').map((e) => $$('.l', e));
  const licz = () => {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const faza = (innerHeight - r.top) / innerHeight * 7;
    for (const litery of kopie) litery.forEach((l, i) => { l.style.fontWeight = Math.round(440 + 340 * Math.sin(i * .95 - faza)); });
  };
  if (spokojnie.matches) return;
  addEventListener('scroll', licz, { passive: true }); licz();
})();

/* E-mail: litery grubieją blisko kursora, na dotyku raz przechodzi fala */
(() => {
  const el = $('[data-blisko]'), litery = $$('.l', el); if (spokojnie.matches) return;
  el.classList.add('zywy');
  const cel = litery.map(() => 0), jest = litery.map(() => 0); let rama = 0;
  const krok = () => {
    let ruch = false;
    litery.forEach((l, i) => { jest[i] += (cel[i] - jest[i]) * .16; if (Math.abs(cel[i] - jest[i]) > .004) ruch = true; l.style.fontWeight = Math.round(260 + 640 * jest[i]); });
    rama = ruch ? requestAnimationFrame(krok) : 0;
  };
  const rusz = () => { rama ||= requestAnimationFrame(krok); };
  const fala = () => { litery.forEach((_, i) => setTimeout(() => { cel[i] = 1; rusz(); }, i * 38)); };
  const sekcja = el.parentElement;
  sekcja.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const zasieg = innerWidth * .16;
    litery.forEach((l, i) => { const r = l.getBoundingClientRect(); const d = Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * 1.4); cel[i] = przyciete(1 - d / zasieg) ** .8; }); rusz();
  });
  sekcja.addEventListener('pointerleave', fala);
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { fala(); o.disconnect(); } }, { threshold: .6 }).observe(el);
})();

/* Kursor przechyla kafel: ludzie idą za nim, tytuł w drugą stronę */
if (matchMedia('(hover: hover)').matches && !spokojnie.matches) for (const k of $$('.kafel')) {
  const ustaw = (x, y) => { k.style.setProperty('--mx', x.toFixed(3)); k.style.setProperty('--my', y.toFixed(3)); };
  k.addEventListener('pointermove', (e) => { const r = k.getBoundingClientRect(); ustaw((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
  k.addEventListener('pointerleave', () => ustaw(0, 0));
}

/* Kafel rozwija się w kartę ze szczegółami: to samo zdjęcie i ten sam tytuł przechodzą na nowe miejsce */
(() => {
  const przejdz = async (z, na, zmiana) => {
    if (!document.startViewTransition || spokojnie.matches) return zmiana();
    const nazwij = (e, jest) => { $('img,video', e).style.viewTransitionName = jest ? 'karta-zdjecie' : ''; $('h3', e).style.viewTransitionName = jest ? 'karta-tytul' : ''; e.style.viewTransitionName = jest ? 'karta-tlo' : ''; };
    nazwij(z, true);
    const t = document.startViewTransition(() => { nazwij(z, false); zmiana(); nazwij(na, true); });
    await t.finished.catch(() => {}); nazwij(na, false);
  };
  for (const kafel of $$('[data-otworz]')) {
    const karta = document.getElementById(kafel.dataset.otworz);
    kafel.addEventListener('click', (e) => { e.preventDefault(); przejdz(kafel, karta, () => karta.showModal()); });
    const zamknij = () => przejdz(karta, kafel, () => karta.close());
    karta.addEventListener('cancel', (e) => { e.preventDefault(); zamknij(); });
    karta.addEventListener('click', (e) => { if (e.target === karta || e.target.closest('[data-zamknij]')) zamknij(); });
  }
})();

/* Kazania: najechanie na tytuł pokazuje jego kadr */
(() => {
  const kadr = $('[data-kadr]'), staly = kadr.src;
  const pokaz = (src) => {
    if (kadr.getAttribute('src') === src) return;
    kadr.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0)' }], { duration: spokojnie.matches ? 0 : 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    kadr.parentElement.style.backgroundImage = `url("${kadr.src}")`; kadr.src = src;
  };
  for (const a of $$('[data-podglad]')) {
    a.addEventListener('pointerenter', () => { new Image().src = a.dataset.podglad; pokaz(a.dataset.podglad); });
    a.addEventListener('focus', () => pokaz(a.dataset.podglad));
  }
  $('.lista').addEventListener('pointerleave', () => pokaz(staly));
})();

/* Mapa: trasa z tramwaju rysuje się, gdy mapa jest na ekranie. Na telefonie kadr jest ciaśniejszy. */
(() => {
  const m = $('[data-mapa]'), waski = matchMedia('(max-width: 760px)');
  const kadr = () => m.setAttribute('viewBox', waski.matches ? '612 60 832 732' : '0 0 1800 1080');
  waski.addEventListener('change', kadr); kadr();
  new IntersectionObserver(([x]) => m.classList.toggle('widac', x.isIntersecting), { threshold: .45 }).observe(m);
})();

/* Data najbliższego nabożeństwa, liczona w czasie polskim */
(() => {
  const teraz = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
  const min = teraz.getHours() * 60 + teraz.getMinutes(), el = $('[data-najblizsza]');
  if (teraz.getDay() === 0 && min < 732) { el.textContent = 'Najbliższe nabożeństwo: dzisiaj'; return; }
  const ile = 7 - teraz.getDay(), d = new Date(teraz); d.setDate(d.getDate() + ile);
  el.textContent = `Najbliższe nabożeństwo: ${d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })}, ${ile === 1 ? 'jutro' : `za ${ile} dni`}`;
})();

$('[data-kopiuj]').addEventListener('click', async ({ currentTarget: b }) => {
  try { await navigator.clipboard.writeText(b.dataset.kopiuj); b.textContent = 'Skopiowano'; }
  catch { getSelection().selectAllChildren($('.email .ukryte')); b.textContent = 'Nie udało się skopiować'; }
  setTimeout(() => { b.textContent = 'Skopiuj e-mail'; }, 2200);
});
