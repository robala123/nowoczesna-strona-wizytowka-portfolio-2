import { zl, liczba, data, krotkaData, godzina, zegar, sprawdzLiczbe, sprawdzTekst, pokazBlad, zegarSymulowany, twardeSpacje, twardeSpacjeNaStronie } from './kit/kit.js';

const $ = (id) => document.getElementById(id);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const h = (tag, klasa = '', tekst) => Object.assign(document.createElement(tag), { className: klasa }, tekst == null ? {} : { textContent: tekst });
const lista = (ul, linie) => { ul.replaceChildren(...linie.map((t) => h('li', '', twardeSpacje(t)))); };
const klik = (el, fn) => el.addEventListener('click', fn);
const DZIEN = new Intl.DateTimeFormat('pl-PL', { weekday: 'long' });
const DZIS = new Date(2026, 11, 1, 12); // data pokazu

// Wejście sekcji przy przewijaniu
const obs = new IntersectionObserver((wpisy) => wpisy.forEach((w) => {
  if (w.isIntersecting) { w.target.classList.add('widac'); obs.unobserve(w.target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('.odslon').forEach((el) => obs.observe(el));
document.documentElement.dataset.gotowe = '1';

// Odtwarzacz płyty: tylko licznik czasu
const UTWORY = [['Nad Wisłą o 4 rano', 221], ['Piernikowe miasto', 198], ['Ostatni autobus do Podgórza', 254], ['Pierwszy taniec na Bulwarze', 187]];
let nr = 0, sek = 0, timer = null;
UTWORY.forEach(([t, s], i) => {
  const b = h('button');
  b.type = 'button';
  b.append(h('span', 'mono', String(i + 1)), h('span', '', t), h('span', 'mono', zegar(s)));
  klik(b, () => { nr = i; sek = 0; graj(true); });
  const li = h('li');
  li.append(b);
  $('utwory').append(li);
});
const pokazUtwor = () => {
  const [t, s] = UTWORY[nr];
  $('tytul').textContent = t;
  $('czas').textContent = `${zegar(sek)} / ${zegar(s)}`;
  $('pasek').style.width = `${(sek / s) * 100}%`;
  $$('#utwory button').forEach((b, i) => b.setAttribute('aria-current', i === nr));
};
const graj = (wlacz) => {
  clearInterval(timer);
  timer = wlacz ? setInterval(() => { if (++sek >= UTWORY[nr][1]) { sek = 0; nr = (nr + 1) % UTWORY.length; } pokazUtwor(); }, 1000) : null;
  $('graj').firstElementChild.className = `ph ph-${wlacz ? 'pause' : 'play'}`;
  $('graj').setAttribute('aria-label', wlacz ? 'Pauza' : 'Odtwórz');
  pokazUtwor();
};
klik($('graj'), () => graj(!timer));
$$('[data-skok]').forEach((b) => klik(b, () => { nr = (nr + +b.dataset.skok + UTWORY.length) % UTWORY.length; sek = 0; graj(!!timer); }));
pokazUtwor();

// Podgląd kadrów i teledysków
const okno = $('okno');
let galeria = [], poz = 0;
const pokazOkno = (o = 0) => {
  poz = (poz + o + galeria.length) % galeria.length;
  const b = galeria[poz], img = b.querySelector('img');
  Object.assign($('okno-img'), { src: img.currentSrc || img.src, alt: img.alt });
  $('okno-podpis').textContent = b.dataset.podpis;
  $('okno-uwaga').hidden = !b.hasAttribute('data-klip');
};
$$('[data-podpis]').forEach((b) => klik(b, () => {
  galeria = $$('[data-podpis]', b.parentElement);
  poz = galeria.indexOf(b);
  if (b.hasAttribute('data-klip')) graj(false);
  pokazOkno();
  okno.showModal();
}));
$$('[data-okno]').forEach((b) => klik(b, () => pokazOkno(+b.dataset.okno)));
klik($('okno-x'), () => okno.close());
klik(okno, (e) => { if (e.target === okno) okno.close(); });
okno.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') pokazOkno(-1); if (e.key === 'ArrowRight') pokazOkno(1); });

// Grafik: zajętość liczona z daty, więc pokaz jest powtarzalny
const klucz = (d) => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
const OPIS = { wolny: 'wolny', wstepnie: 'wstępnie zajęty, czeka na zadatek', zajety: 'zajęty', minal: 'minął' };
const status = (d) => {
  const k = klucz(d);
  if (k < klucz(DZIS)) return 'minal';
  if (k === 20270612) return 'wolny';
  const r = Math.abs(Math.sin(k) * 1e4) % 1, w = d.getDay(), sezon = d.getMonth() > 3 && d.getMonth() < 9;
  const p = w === 6 ? (sezon ? 0.7 : 0.35) : w === 5 ? 0.3 : w === 0 ? 0.15 : 0.06;
  return r < p ? 'zajety' : r < p + 0.12 ? 'wstepnie' : 'wolny';
};
const nazwaDnia = (d) => { const t = `${DZIEN.format(d)}, ${data(d)}`; return t[0].toUpperCase() + t.slice(1); };
const dzien = (r, m, d) => new Date(r, m, d, 12);
let widok = dzien(2027, 5, 1), wybrana = dzien(2027, 5, 12), propozycja = null;

const rysujKal = () => {
  const r = widok.getFullYear(), m = widok.getMonth(), mi = r * 12 + m;
  $('kal-miesiac').textContent = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' }).format(widok);
  const kom = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((t) => h('span', 'kal-dt', t));
  for (let i = (dzien(r, m, 1).getDay() + 6) % 7; i > 0; i--) kom.push(h('span'));
  for (let d = 1, n = dzien(r, m + 1, 0).getDate(); d <= n; d++) {
    const dt = dzien(r, m, d), s = status(dt), b = h('button', 'dzien', String(d));
    Object.assign(b, { type: 'button', disabled: s === 'minal' });
    b.dataset.s = s;
    b.setAttribute('aria-pressed', klucz(dt) === klucz(wybrana));
    b.setAttribute('aria-label', `${data(dt)}, ${OPIS[s]}`);
    klik(b, () => { wybierz(dt); $('kal').querySelector('[aria-pressed="true"]')?.focus(); });
    kom.push(b);
  }
  $('kal').replaceChildren(...kom);
  $('kal-wstecz').disabled = mi <= 2026 * 12 + 11;
  $('kal-dalej').disabled = mi >= 2027 * 12 + 11;
};
const wybierz = (d) => { wybrana = d; widok = dzien(d.getFullYear(), d.getMonth(), 1); rysujKal(); przelicz(); };
[['kal-wstecz', -1], ['kal-dalej', 1]].forEach(([id, o]) => klik($(id), () => { widok = dzien(widok.getFullYear(), widok.getMonth() + o, 1); rysujKal(); }));
const nastepnyWolny = (d) => {
  for (let i = 7; i < 182; i += 7) {
    const n = dzien(d.getFullYear(), d.getMonth(), d.getDate() + i);
    if (klucz(n) > 20271231) break;
    if (status(n) === 'wolny') return n;
  }
  return null;
};
klik($('stan-alt'), () => propozycja && wybierz(propozycja));

// Kosztorys wieczoru
const form = $('kosztorys');
const POLA = [['godziny', { min: 2, max: 12, nazwa: 'Czas grania', jednostka: 'h' }], ['goscie', { min: 10, max: 600, nazwa: 'Liczba gości', jednostka: 'osób' }], ['km', { min: 0, max: 800, nazwa: 'Odległość', jednostka: 'km' }]];
const zazn = (n) => $$(`[name=${n}]:checked`, form);
const suma = (l) => l.reduce((s, i) => s + +i.value, 0);
const kwoty = $$('#kwoty dd');
const minus = (n) => (n ? `−${zl(n)}` : zl(0));
let wycena = null;

function przelicz() {
  const s = status(wybrana);
  propozycja = s === 'wolny' ? null : nastepnyWolny(wybrana);
  $('stan-ikona').className = `ph ph-${{ wolny: 'check-circle', zajety: 'x-circle' }[s] || 'clock'}`;
  $('stan-tekst').textContent = twardeSpacje(`${nazwaDnia(wybrana)}: ${OPIS[s]}.`);
  $('stan-alt').hidden = !propozycja;
  if (propozycja) $('stan-alt').textContent = `Wybierz wolny dzień: ${krotkaData(propozycja)}`;

  const w = {};
  for (const [id, o] of POLA) {
    const r = sprawdzLiczbe($(id).value, o);
    const blad = !r.ok ? r.blad : id !== 'godziny' && !Number.isInteger(r.liczba) ? `${o.nazwa}: wpisz liczbę całkowitą.` : '';
    pokazBlad($(id), blad);
    if (!blad) w[id] = r.liczba;
  }
  const role = zazn('rola');
  $('blad-role').textContent = role.length ? '' : 'Zaznacz co najmniej jedną rolę: konferansjer, DJ albo wodzirej.';
  if (!role.length || Object.keys(w).length < 3) {
    kwoty.forEach((dd) => { dd.textContent = '—'; });
    $('suma-tel').textContent = '—';
    $('skutek').textContent = 'Popraw zaznaczone pola, a kosztorys przeliczy się sam.';
    $('zadatek').textContent = '';
    wycena = null;
    return;
  }
  const ma = (id) => role.some((r) => r.dataset.id === id);
  const honor = suma(role), pakiet = role.length === 3 ? Math.round(honor * 0.1) : 0;
  const nadg = +zazn('rodzaj')[0].value + Math.ceil(Math.max(0, w.godziny - 6)) * 350;
  const duze = ma('dj') && w.goscie > 150;
  const sprzet = (duze ? 600 : 0) + suma(zazn('efekt'));
  const tydz = wybrana.getDay(), proc = tydz === 6 ? 0 : tydz === 5 || tydz === 0 ? 10 : 20;
  const czesc = honor - pakiet + nadg + sprzet, rabat = Math.round((czesc * proc) / 100);
  const dojazd = Math.round(Math.max(0, w.km - 50) * 3.6) + (w.km > 250 ? 350 : 0);
  const netto = czesc - rabat + dojazd, brutto = Math.round(netto * 1.23), zadatek = Math.ceil(brutto * 0.003) * 100;
  [zl(honor), minus(pakiet), zl(nadg), zl(sprzet), minus(rabat), zl(dojazd), zl(netto), zl(brutto - netto), zl(brutto)].forEach((t, i) => { kwoty[i].textContent = t; });
  $('dzien-opis').textContent = `${nazwaDnia(wybrana).split(',')[0]}, ${proc ? `−${proc}%` : 'pełna stawka'}`;
  $('suma-tel').textContent = zl(brutto);

  const g = liczba(w.godziny, w.godziny % 1 ? 1 : 0);
  const skutki = [`${g} h programu`];
  if (ma('dj')) skutki.push(`ok. ${Math.round(w.godziny * 16)} utworów w ${Math.max(2, Math.round(w.godziny / 1.6))} blokach tanecznych`, duze ? 'nagłośnienie 4 × 1000 W i 2 subbasy' : 'nagłośnienie 2 × 1000 W');
  if (ma('konf')) skutki.push(`ok. ${Math.round(w.godziny * 2)} zapowiedzi`);
  if (ma('wodz')) skutki.push('6 zabaw z listy 24');
  if (w.km > 250) skutki.push('nocleg na miejscu');
  $('skutek').textContent = twardeSpacje(`${skutki.join(', ')}.`);
  $('zadatek').textContent = twardeSpacje(`Zadatek 30%: ${zl(zadatek)} brutto. Reszta przelewem do 7 dni po wydarzeniu.`);
  const nazwy = role.map((r) => r.nextElementSibling.textContent.toLowerCase()).join(', ');
  wycena = { goscie: w.goscie, zadatek, tekst: `${nazwaDnia(wybrana)} (${OPIS[s]}): ${nazwy}, ${g} h, ${liczba(w.goscie)} gości, ${liczba(w.km)} km od Torunia. Netto ${zl(netto)}, VAT 23% ${zl(brutto - netto)}, brutto ${zl(brutto)}, zadatek ${zl(zadatek)}.` };
}
['input', 'change'].forEach((t) => form.addEventListener(t, przelicz));
form.addEventListener('submit', (e) => e.preventDefault());

const info = (t) => { $('info').textContent = t; };
const PRZYKLADY = [
  ['0', 'konf dj wodz dym', 10, 120, 25, [2027, 5, 12]],
  ['400', 'konf dj swiatlo', 6, 300, 45, [2027, 8, 17]],
  ['700', 'konf', 4, 400, 180, [2027, 2, 11]],
];
$$('[data-przyklad]').forEach((b) => klik(b, () => {
  const [rodzaj, zaz, ...liczby] = PRZYKLADY[b.dataset.przyklad];
  $$('[name=rodzaj]', form).forEach((i) => { i.checked = i.value === rodzaj; });
  $$('[data-id]', form).forEach((i) => { i.checked = zaz.split(' ').includes(i.dataset.id); });
  ['godziny', 'goscie', 'km'].forEach((id, i) => { $(id).value = liczby[i]; });
  wybierz(dzien(...liczby[3]));
  info('Wczytano przykład. Zmień dowolne pole, a kwoty przeliczą się od nowa.');
}));

klik($('kopiuj'), async () => {
  if (!wycena) return info('Najpierw popraw pola kosztorysu, potem skopiuj wycenę.');
  const tekst = `${wycena.tekst} Michał Sobieraj, +48 512 345 678`;
  let ok = true;
  try { await navigator.clipboard.writeText(tekst); } catch {
    const t = Object.assign(h('textarea'), { value: tekst });
    document.body.append(t);
    t.select();
    ok = document.execCommand('copy');
    t.remove();
  }
  info(ok ? 'Wycena jest w schowku. Wklej ją do maila albo SMS-a.' : 'Przeglądarka zablokowała schowek. Zaznacz kwoty i skopiuj je ręcznie.');
});

const dmy = (d) => [d.getDate(), d.getMonth() + 1].map((x) => String(x).padStart(2, '0')).join('.') + `.${d.getFullYear()}`;
$$('[data-zapytaj]').forEach((b) => klik(b, () => {
  if (wycena) {
    $('f-data').value = dmy(wybrana);
    $('f-goscie').value = String(wycena.goscie);
    $('f-wiad').value = wycena.tekst;
  }
  $('zapytanie').scrollIntoView();
  $('f-imie').focus({ preventScroll: true });
}));

// Scenariusz: dwie pary, ta sama sobota
const pokazCzas = (t) => { $('zegar').textContent = `${krotkaData(t)}, ${godzina(t)}`; };
const czas = zegarSymulowany(new Date('2026-12-01T09:00:00Z'), pokazCzas);
pokazCzas(czas.teraz());
const wynik = document.querySelector('[data-scenariusz-wynik]');
const NAJPIERW = 'Najpierw kliknij „Dwie pary pytają o 12 czerwca”.';
let koniec = null, oplacone = false;
const zadatekSceny = () => zl(wycena ? wycena.zadatek : 2400); // 30% brutto z kosztorysu
klik(document.querySelector('[data-scenariusz]'), () => {
  const t = czas.teraz();
  koniec = new Date(+t + 48 * 36e5);
  oplacone = false;
  lista(wynik, [
    `${godzina(t)} Karolina pyta o sobotę 12 czerwca 2027. Termin jest wolny, więc dostaje wstępną rezerwację na 48 h.`,
    `${godzina(t)} Grzegorz pyta o ten sam dzień. Widzi „czeka na zadatek” i zostaje pierwszy na liście rezerwowej.`,
    `Rezerwacja Karoliny trwa do ${krotkaData(koniec)}, ${godzina(koniec)}. Zadatek 30%, ${zadatekSceny()} brutto, blokuje datę na stałe.`,
  ]);
});
$$('[data-czas]').forEach((b) => klik(b, () => {
  const min = +b.dataset.czas, ile = min < 60 ? `${min} min` : '1 dzień';
  czas.przesun(min);
  const zost = koniec - czas.teraz();
  lista(wynik, !koniec ? [`Minęło ${ile}. ${NAJPIERW}`]
    : oplacone ? [`Minęło ${ile}. Termin Karoliny jest opłacony i nie wraca do puli.`]
    : zost > 0 ? [`Minęło ${ile}. Do końca wstępnej rezerwacji Karoliny: ${Math.floor(zost / 36e5)} h ${Math.floor((zost % 36e5) / 6e4)} min.`]
    : [`${krotkaData(koniec)}, ${godzina(koniec)}: zadatek nie wpłynął, rezerwacja Karoliny wygasła.`, 'Grzegorz dostaje SMS: „12 czerwca jest Wasz, jeśli wpłacicie zadatek w ciągu 48 h”.']);
}));
klik($('wplata'), () => {
  const t = czas.teraz();
  if (!koniec || oplacone || t >= koniec) return lista(wynik, [!koniec ? NAJPIERW : oplacone ? 'Zadatek już wpłynął. Termin Karoliny jest zajęty na stałe.' : 'Za późno: rezerwacja Karoliny wygasła, termin przeszedł do Grzegorza.']);
  oplacone = true;
  lista(wynik, [`${godzina(t)} Karolina wpłaca ${zadatekSceny()} zadatku. Sobota 12 czerwca jest zajęta na stałe.`, 'Grzegorz dostaje propozycję: piątek 11 czerwca 2027, stawka niższa o 10%.']);
});

// Zapytanie o termin
const DATA_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
const tekst = (min, max, nazwa) => (v) => { const r = sprawdzTekst(v, { min, max, nazwa }); return r.ok ? '' : r.blad; };
const ZASADY = {
  'f-imie': tekst(2, 60, 'Imię'),
  'f-kontakt': (v) => {
    const t = v.trim(), cyfry = t.replace(/\D/g, '').length;
    if (!t) return 'Telefon lub e-mail: wpisz jedno z nich, żebym mógł odpowiedzieć.';
    const ok = (/^\+?[\d\s-]+$/.test(t) && cyfry >= 9 && cyfry <= 12) || (t.length <= 80 && /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(t));
    return ok ? '' : 'Telefon lub e-mail: wpisz np. +48 512 345 678 albo ania@poczta.pl.';
  },
  'f-data': (v) => {
    const m = v.trim().match(DATA_RE);
    if (!m) return 'Data: wpisz dzień w formacie dd.mm.rrrr, np. 12.06.2027.';
    const d = dzien(+m[3], m[2] - 1, +m[1]);
    if (d.getDate() !== +m[1] || d.getMonth() !== m[2] - 1) return 'Data: taki dzień nie istnieje w kalendarzu.';
    if (d < DZIS) return 'Data: ten dzień już minął, wpisz późniejszy.';
    return d.getFullYear() > 2028 ? 'Data: przyjmuję zapytania do końca 2028 roku.' : '';
  },
  'f-goscie': (v) => { const r = sprawdzLiczbe(v, { min: 10, max: 600, nazwa: 'Liczba gości', jednostka: 'osób' }); return !r.ok ? r.blad : Number.isInteger(r.liczba) ? '' : 'Liczba gości: wpisz liczbę całkowitą.'; },
  'f-miejsce': tekst(2, 60, 'Miejscowość'),
  'f-wiad': tekst(0, 800, 'Wiadomość'),
};
const f = $('formularz');
f.addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) pokazBlad(e.target, ''); });
f.addEventListener('submit', (e) => {
  e.preventDefault();
  const zle = Object.entries(ZASADY).filter(([id, z]) => { const b = z($(id).value); pokazBlad($(id), b); return b; });
  if (zle.length) { $('potwierdzenie').replaceChildren(); $(zle[0][0]).focus(); return; }
  const m = $('f-data').value.trim().match(DATA_RE), d = dzien(+m[3], m[2] - 1, +m[1]), s = status(d);
  lista($('potwierdzenie'), [
    `Dziękuję, ${$('f-imie').value.trim()}. Zapytanie nr ${klucz(d)}-${String(Date.now()).slice(-3)} jest zapisane.`,
    `${nazwaDnia(d)}, ${$('f-miejsce').value.trim()}, ${liczba(parseFloat($('f-goscie').value.replace(',', '.')))} gości. W grafiku ten dzień jest: ${OPIS[s]}.`,
    s === 'wolny' ? 'Trzymam go dla Was wstępnie przez 48 h i oddzwonię w ciągu 24 h.' : 'Oddzwonię w ciągu 24 h z propozycją innego dnia albo zastępstwa.',
  ]);
});

rysujKal();
przelicz();
twardeSpacjeNaStronie();
