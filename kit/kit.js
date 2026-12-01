// Starter kit of the demo builder (quick 261130-uwp item 2): Polish formatters, input validation, a simulated clock and a lazy three.js starter.
// From index.html: import { zl, liczba, sprawdzLiczbe } from './kit/kit.js'. No DOM access at the top level, so node can import this file.
// Never edit this file: import what you need.
const NBSP = ' ';
const PLN = (grosze) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', minimumFractionDigits: grosze ? 2 : 0, maximumFractionDigits: grosze ? 2 : 0 });
const WAW = { timeZone: 'Europe/Warsaw' };

// 12500 -> "12 500 zł", 8640 -> "8640 zł" (Polish does not group four digits), { grosze: true } -> "19,90 zł".
export const zl = (n, { grosze = false } = {}) => PLN(grosze).format(n);
export const liczba = (n, miejsca = 0) => new Intl.NumberFormat('pl-PL', { minimumFractionDigits: miejsca, maximumFractionDigits: miejsca }).format(n);
export const jednostka = (n, j, miejsca = 0) => `${liczba(n, miejsca)}${NBSP}${j}`;
export const data = (d) => new Intl.DateTimeFormat('pl-PL', { ...WAW, day: 'numeric', month: 'long', year: 'numeric' }).format(d);
export const krotkaData = (d) => new Intl.DateTimeFormat('pl-PL', { ...WAW, day: 'numeric', month: 'short' }).format(d);
export const godzina = (d) => new Intl.DateTimeFormat('pl-PL', { ...WAW, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
// 897 s -> "14:57"
export const zegar = (sekundy) => {
  const s = Math.max(0, Math.round(sekundy));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// A non-breaking space after one-letter words (a i o u w z, any case) and between a number and its unit, so a line never ends on them.
export const twardeSpacje = (tekst) => String(tekst)
  .replace(/(?<=^|[\s(„"])([aiouwzAIOUWZ]) (?=\S)/g, `$1${NBSP}`)
  .replace(/(\d) (zł|%|m²|m|cm|kg|l)(?![\p{L}\d])/gu, `$1${NBSP}$2`);
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'PRE', 'CODE']);
export function twardeSpacjeNaStronie(root = document.body) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (SKIP.has(n.parentNode?.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) n.nodeValue = twardeSpacje(n.nodeValue);
}

// Validation. A comma decimal is accepted; empty, non-numbers, out of range, over 30 characters and < or > are refused with a Polish message.
export function sprawdzLiczbe(wartosc, { min = 0, max = 1e9, nazwa = 'Wartość', jednostka: j = '' } = {}) {
  const t = String(wartosc ?? '').trim();
  const zakres = `od ${liczba(min, min % 1 ? 2 : 0)} do ${liczba(max, max % 1 ? 2 : 0)}${j ? `${NBSP}${j}` : ''}`;
  if (!t) return { ok: false, blad: `${nazwa}: wpisz liczbę (${zakres}).` };
  if (t.length > 30 || /[<>]/.test(t) || !/^-?\d+([.,]\d+)?$/.test(t)) return { ok: false, blad: `${nazwa}: wpisz samą liczbę (${zakres}).` };
  const n = Number(t.replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return { ok: false, blad: `${nazwa}: dozwolony zakres to ${zakres}.` };
  return { ok: true, liczba: n };
}
export function sprawdzTekst(wartosc, { min = 1, max = 200, nazwa = 'Pole' } = {}) {
  const t = String(wartosc ?? '').trim();
  if (t.length < min) return { ok: false, blad: `${nazwa}: wpisz co najmniej ${min} ${min === 1 ? 'znak' : 'znaki'}.` };
  if (t.length > max || /[<>]/.test(t)) return { ok: false, blad: `${nazwa}: najwyżej ${max} znaków, bez znaków < i >.` };
  return { ok: true, tekst: t };
}
// Marks the field and fills the .blad element it points to with aria-describedby; an empty message clears both.
export function pokazBlad(pole, komunikat = '') {
  const cel = document.getElementById(pole.getAttribute('aria-describedby') ?? '');
  if (komunikat) pole.setAttribute('aria-invalid', 'true'); else pole.removeAttribute('aria-invalid');
  if (cel) cel.textContent = komunikat;
}

// A simulated clock for scenario cards: teraz() is the shown time, przesun(minuty) moves it and tells onZmiana.
export function zegarSymulowany(start, onZmiana = () => {}) {
  let t = new Date(start);
  return { teraz: () => new Date(t), przesun(minuty) { t = new Date(t.getTime() + minuty * 60000); onZmiana(new Date(t)); } };
}

// Lazy three.js starter: nothing is downloaded until a page calls it. Importmap to put in <head> (pinned; both URLs answer 200):
// <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.178.0/examples/jsm/"}}</script>
// Light from RoomEnvironment (no HDRI download), ACES tone mapping, soft shadows on a ShadowMaterial ground, damped OrbitControls with a polar limit,
// camera presets (ustawKamere), HTML labels (.etykieta-3d) and render on demand. Parts: build your own meshes into `scene`.
export async function scena3d(kontener, opcje = {}) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const { kamery = { przod: [4, 2.5, 6], gora: [0.01, 8, 0.01] }, cel = [0, 0.6, 0] } = opcje;
  const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  kontener.setAttribute('data-ladowanie', '');
  kontener.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a7a, 0.6));
  const slonce = new THREE.DirectionalLight(0xffffff, 1.4);
  slonce.position.set(4, 8, 5);
  slonce.castShadow = true;
  slonce.shadow.mapSize.set(2048, 2048);
  scene.add(slonce);
  const podloga = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
  podloga.rotation.x = -Math.PI / 2;
  podloga.receiveShadow = true;
  scene.add(podloga);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(...Object.values(kamery)[0]);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...cel);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  const etykiety = [];
  let tween = null;
  let zlecone = true;
  const odswiez = () => { zlecone = true; };
  controls.addEventListener('change', odswiez);
  const rozmiar = () => {
    const { clientWidth: w, clientHeight: h } = kontener;
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    odswiez();
  };
  new ResizeObserver(rozmiar).observe(kontener);
  rozmiar();
  // 600 ms ease between presets; instant under reduced motion
  const ustawKamere = (nazwa) => {
    const do_ = new THREE.Vector3(...(kamery[nazwa] ?? Object.values(kamery)[0]));
    if (spokojnie) { camera.position.copy(do_); odswiez(); return; }
    tween = { od: camera.position.clone(), do: do_, start: performance.now() };
  };
  const etykieta = (tekst, wektor) => {
    const el = Object.assign(document.createElement('span'), { className: 'etykieta-3d', textContent: tekst });
    kontener.append(el);
    etykiety.push({ el, v: new THREE.Vector3(...wektor) });
    odswiez();
    return el;
  };
  let pierwsza = true;
  const klatka = (teraz) => {
    requestAnimationFrame(klatka);
    if (tween) {
      const k = Math.min((teraz - tween.start) / 600, 1);
      camera.position.lerpVectors(tween.od, tween.do, 1 - (1 - k) ** 3);
      if (k === 1) tween = null;
      zlecone = true;
    }
    if (controls.update() || zlecone) {
      renderer.render(scene, camera);
      for (const { el, v } of etykiety) {
        const p = v.clone().project(camera);
        el.style.left = `${((p.x + 1) / 2) * kontener.clientWidth}px`;
        el.style.top = `${((1 - p.y) / 2) * kontener.clientHeight}px`;
      }
      zlecone = false;
      if (pierwsza) { pierwsza = false; kontener.removeAttribute('data-ladowanie'); }
    }
  };
  requestAnimationFrame(klatka);
  return { scene, camera, renderer, controls, ustawKamere, etykieta, odswiez };
}
