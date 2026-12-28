// T-2009: Film ohne weiße Fläche im Dunkelmodus, Einzellinks 44 px, Veranstalter im Kalender über die ganze Breite. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const lies = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const roh = (f) => readFileSync(new URL('../' + f, import.meta.url));
test('Film: Fassungen mit Transparenz für Safari und die übrigen Browser, Standbild mit Alpha', () => {
  const h = lies('index.html');
  for (const [, f] of h.matchAll(/data-src(?:-webm|-mov)?="([^"]+)"/g)) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
  assert.match(h, /data-src-mov="media\/kurs-film\.mov"/);
  assert.ok(roh('media/kurs-film.webm').includes(Buffer.from([0x53, 0xc0])), 'webm: AlphaMode');
  assert.ok(roh('assets/illu/kurs-film-poster.webp').subarray(0, 60).includes('ALPH') || (roh('assets/illu/kurs-film-poster.webp')[20] & 0x10), 'Standbild: Alpha');
  assert.doesNotMatch(lies('auftritt.css'), /\.film__video\{[^}]*(filter|background)/);
});
test('Film startet erst bei Sichtbarkeit und stumm', () => {
  assert.match(lies('index.html'), /<video[^>]*muted[^>]*preload="none"/);
  assert.match(lies('assets/film.js'), /IntersectionObserver/);
});
test('Einzeln stehende Links auf Presse und Barrierefreiheit: 44 px', () => {
  const css = lies('auftritt.css');
  for (const s of ['.legal li>a[href^="mailto:"]', '.legal li>a[href^="tel:"]', '#in-der-presse li>a', '#in-der-presse p>a']) assert.ok(css.includes(s), s);
});
test('Kalender: Veranstalter über beide Spalten', () => assert.match(lies('assets/kalender.css'), /dl div:nth-child\(5\) \{ grid-column: 1 \/ -1; \}/));
test('Kalender: „BWW UG (haftungsbeschränkt)“ bleibt in einer Zeile', () => {
  const js = lies('assets/kalender.js');
  assert.ok(js.includes('BWW\\u00a0UG\\u00a0(haftungsbeschränkt), '));
  assert.ok(js.includes("_veranstalter.replace(/ (?=UG|\\()/g, '\\u00a0')"));
});
