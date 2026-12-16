
const $ = (s, z = document) => z.querySelector(s);
const $$ = (s, z = document) => [...z.querySelectorAll(s)];
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)');
const telefon = matchMedia('(max-width: 800px)');

// Data najbliższego nabożeństwa w czasie polskim. W niedzielę po 14:00 pokazuje następną.
{
  const teraz = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
  const dni = teraz.getDay() === 0 && teraz.getHours() >= 14 ? 7 : (7 - teraz.getDay()) % 7;
  const niedziela = new Date(teraz);
  niedziela.setDate(teraz.getDate() + dni);
  const data = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long' }).format(niedziela);
  $('#najblizsze').textContent = dni === 0 ? 'Najbliższe nabożeństwo jest dziś o 12:12.' : `Najbliższe nabożeństwo: niedziela, ${data}, 12:12.`;
}

// Kolor dnia: tło strony i nagłówek biorą kolor sekcji, do której doszło przewijanie.
{
  const sledz = (cel, margines, sekcje) => {
    const o = new IntersectionObserver((wpisy) => {
      for (const w of wpisy) if (w.isIntersecting) cel.dataset.tlo = w.target.dataset.tlo;
    }, { rootMargin: margines });
    $$(sekcje).forEach((s) => o.observe(s));
  };
  // Ciemne sekcje mają własne tło. Tło strony zmienia się tylko między jasnymi, więc tekst zawsze jest czytelny.
  sledz(document.body, '-50% 0px -49% 0px', ['swit', 'papier', 'niebo', 'slonce'].map((k) => `main [data-tlo="${k}"]`).join());
  sledz($('.gora'), '-36px 0px -95% 0px', 'main [data-tlo], footer [data-tlo]');
}

// Film na start
{
  const film = $('#film');
  const stop = $('#film-stop');
  if (matchMedia('(max-width: 700px)').matches) film.poster = 'film/hero-telefon.webp';
  const opis = () => { stop.textContent = film.paused ? 'Odtwórz film' : 'Zatrzymaj film'; };
  film.addEventListener('play', opis);
  film.addEventListener('pause', opis);
  stop.hidden = false;
  opis();
  stop.addEventListener('click', () => (film.paused ? film.play() : film.pause()));
  if (!spokojnie.matches) film.play().catch(opis);
}
const widok = new IntersectionObserver((wpisy) => {
  for (const { target, isIntersecting } of wpisy) {
    if (isIntersecting && !spokojnie.matches) target.play().catch(() => {});
    else target.pause();
  }
}, { threshold: 0.35 });
$$('.cichy-film').forEach((film) => widok.observe(film));

// Ewangelia: krok przy linii czytania ustawia zdjęcie. Wodę porusza WebGL, a bez niego zostają zwykłe zdjęcia.
{
  const sekcja = $('#ewangelia');
  const scena = $('.ew-scena');
  const kroki = $$('.ew-krok', sekcja);
  let woda = null;
  let obserwator;
  const obserwuj = () => {
    obserwator?.disconnect();
    obserwator = new IntersectionObserver((wpisy) => {
      for (const w of wpisy) {
        if (!w.isIntersecting) continue;
        const k = kroki.indexOf(w.target);
        sekcja.dataset.krok = k;
        woda?.krok(k);
      }
    }, { rootMargin: telefon.matches ? '-87% 0px -12% 0px' : '-70% 0px -29% 0px' });
    kroki.forEach((krok) => obserwator.observe(krok));
  };
  obserwuj();
  telefon.addEventListener('change', obserwuj);

  const wczytaj = async () => {
    const maska = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const obrazy = $$('img', scena);
    obrazy.forEach((i) => { i.loading = 'eager'; });
    await Promise.all(obrazy.map((i) => i.decode()));
    const maski = await Promise.all(['uscisk', 'radosc', 'wzruszenie'].map((n) => maska(`zdjecia/maska-${n}.webp`)));
    woda = ozywWode($('canvas', scena), obrazy, [...maski, null], [
      { kroki: [0], do: [.44, .5, 1] },
      { kroki: [1], od: [.4, .5, 1.22], do: [.345, .5, 1.04] },
      { kroki: [2, 3], od: [.84, .66, 2.3], do: [.8, .62, 2], cele: { 2: [.8, .62, 2], 3: [.46, .5, 1.02] } },
      { kroki: [4], od: [.52, .5, 1.2], do: [.52, .5, 1] },
    ]);
    if (!woda) return;
    scena.classList.add('zywa');
    const k = Number(sekcja.dataset.krok);
    if (k) woda.krok(k);
    new IntersectionObserver(([w]) => woda.graj(w.isIntersecting)).observe(scena);
    let ostatni = 0;
    scena.addEventListener('pointermove', (e) => {
      if (e.timeStamp - ostatni < 170) return;
      ostatni = e.timeStamp;
      const r = scena.getBoundingClientRect();
      woda.krag((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    scena.addEventListener('pointerdown', (e) => {
      const r = scena.getBoundingClientRect();
      woda.krag((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
  };
  if (!spokojnie.matches) {
    const blisko = new IntersectionObserver(([w]) => {
      if (!w.isIntersecting) return;
      blisko.disconnect();
      wczytaj().catch(() => {});
    }, { rootMargin: '150% 0px' });
    blisko.observe(sekcja);
  }
}

// Zegar na słońcu: przewijanie prowadzi go od świtu do 12:12.
{
  const tor = $('.poludnie-tor');
  const zegar = $('#zegar');
  let czeka = false;
  const licz = () => {
    czeka = false;
    const r = tor.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)) / .66);
    const min = spokojnie.matches ? 732 : Math.round(360 + 372 * p);
    $('.gora').classList.toggle('pelna', r.bottom < innerHeight + 4);
    zegar.textContent = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
  };
  addEventListener('scroll', () => { if (!czeka) { czeka = true; requestAnimationFrame(licz); } }, { passive: true });
  licz();
}

// Spotkania: zdjęcie z kafla rośnie w okno ze szczegółami.
{
  let kafel = null;
  const zmien = (z, na, fn) => {
    if (!document.startViewTransition || spokojnie.matches) { fn(); return; }
    z.style.viewTransitionName = 'zdjecie';
    const t = document.startViewTransition(() => { z.style.viewTransitionName = ''; na.style.viewTransitionName = 'zdjecie'; fn(); });
    t.finished.finally(() => { na.style.viewTransitionName = ''; });
  };
  const zamknij = (okno) => {
    if (!okno.open) return;
    $('video', okno)?.pause();
    const powrot = kafel;
    zmien($('.okno-foto', okno), $('.foto', powrot), () => okno.close());
    powrot.focus({ preventScroll: true });
  };
  $$('[data-okno]').forEach((guzik) => guzik.addEventListener('click', () => {
    const okno = document.getElementById(guzik.dataset.okno);
    kafel = guzik;
    zmien($('.foto', guzik), $('.okno-foto', okno), () => { okno.showModal(); okno.scrollTop = 0; $('h2', okno).focus(); });
    if (!spokojnie.matches) $('video', okno)?.play().catch(() => {});
  }));
  $$('.okno').forEach((okno) => {
    $('.okno-zamknij', okno).addEventListener('click', () => zamknij(okno));
    okno.addEventListener('cancel', (e) => { e.preventDefault(); zamknij(okno); });
  });
}

// Fragment kazania: prawdziwa fala dźwięku i napisy, które zapalają się ze słowami.
{
  const audio = $('#kazanie');
  const box = $('#fragment');
  const pasek = $('#fala');
  const graj = $('#graj');
  const napisy = $('#napisy');
  pasek.innerHTML = fala.map((h) => `<i style="--h:${Math.max(.06, h)}"></i>`).join('');
  napisy.innerHTML = slowa.map(([, s]) => `<span>${s}</span>`).join(' ');
  const slupki = [...pasek.children];
  const spany = [...napisy.children];
  pasek.ariaValueMax = Math.round(dlugosc);
  const pokaz = () => {
    const t = audio.currentTime;
    slupki.forEach((s, i) => s.classList.toggle('bylo', i / slupki.length * dlugosc < t));
    spany.forEach((s, i) => s.classList.toggle('bylo', slowa[i][0] <= t + .05));
    $('#czas').textContent = `0:${String(Math.floor(t || dlugosc)).padStart(2, '0')}`;
    pasek.ariaValueNow = Math.round(t);
    pasek.ariaValueText = `${Math.round(t)} z ${Math.round(dlugosc)} sekund`;
  };
  const petla = () => { pokaz(); if (!audio.paused) requestAnimationFrame(petla); };
  const stan = () => {
    box.classList.toggle('gra', !audio.paused);
    graj.ariaLabel = audio.paused ? 'Odtwórz fragment kazania' : 'Zatrzymaj fragment kazania';
    petla();
  };
  graj.addEventListener('click', () => (audio.paused ? audio.play().catch(stan) : audio.pause()));
  audio.addEventListener('play', () => { box.classList.add('ruszylo'); stan(); });
  audio.addEventListener('pause', stan);
  audio.addEventListener('ended', () => { box.classList.remove('ruszylo'); audio.currentTime = 0; stan(); });
  const skocz = (t) => { audio.currentTime = Math.min(dlugosc, Math.max(0, t)); box.classList.add('ruszylo'); pokaz(); };
  pasek.addEventListener('pointerdown', (e) => {
    const r = pasek.getBoundingClientRect();
    skocz((e.clientX - r.left) / r.width * dlugosc);
    if (audio.paused) audio.play().catch(() => {});
  });
  pasek.addEventListener('keydown', (e) => {
    const o = { ArrowRight: 2, ArrowLeft: -2 }[e.key];
    if (o) { e.preventDefault(); skocz(audio.currentTime + o); }
  });
  pokaz();
}

// Godzina i miejsce wracają po przewinięciu hero: na komputerze w nagłówku, na telefonie w pasku na dole.
new IntersectionObserver(([w]) => document.body.classList.toggle('po-hero', !w.isIntersecting)).observe($('.hero-akcje'));
new IntersectionObserver(([w]) => document.body.classList.toggle('przy-dojezdzie', w.isIntersecting || w.boundingClientRect.top < 0)).observe($('#dojazd'));

const szuflada = $('#menu-telefon');
szuflada.addEventListener('click', (e) => { if (e.target.closest('a')) szuflada.hidePopover(); });

$('#kopiuj').addEventListener('click', async ({ currentTarget: guzik }) => {
  try {
    await navigator.clipboard.writeText('kontakt@kosciolnaskale.pl');
    guzik.textContent = 'Adres skopiowany';
  } catch {
    guzik.textContent = 'Nie udało się skopiować';
  }
  setTimeout(() => { guzik.textContent = 'Skopiuj adres'; }, 2500);
});
