// RW 21.12.: Befunde Layout-Prüfung cf-sites. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = process.env.RW_ROOT || fileURLToPath(new URL('..', import.meta.url));
const lies = f => readFileSync(R + '/' + f, 'utf8');
test('Einblenden versteckt keinen Inhalt (kein opacity 0 in has-reveal)', () => {
  const css = lies('rw-fx.css');
  const regeln = css.match(/\.has-reveal[^{]*\{[^}]*\}/g) || [];
  for (const r of regeln) assert.doesNotMatch(r, /opacity:\s*0[;\s]/, r.slice(0, 80));
});
test('Startseite: jedes Firmenlogo und das Wappen nur einmal', () => {
  const h = lies('index.html');
  const bilder = [...h.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m => m[1]);
  const doppelt = bilder.filter((b, i) => bilder.indexOf(b) !== i);
  assert.deepEqual(doppelt, []);
});
test('Knöpfe in Karten werden nicht unter 44 px skaliert (kein scale beim Einblenden)', () => {
  const regeln = lies('rw-fx.css').match(/\.has-reveal \.reveal[^{]*\{[^}]*\}/g) || [];
  for (const r of regeln) assert.doesNotMatch(r, /scale\(/, r);
});
test('/unternehmen: Linkbeschreibung kurz (höchstens 40 Zeichen)', () => {
  for (const m of lies('unternehmen.html').matchAll(/<li><a [^>]*><strong>[^<]*<\/strong><span>([^<]*)<\/span>/g))
    assert.ok(m[1].length <= 40, m[1]);
});
test('/unternehmen: jedes Firmenlogo nur einmal (Logo-Leiste/Karten)', () => {
  const bilder = [...lies('unternehmen.html').matchAll(/<img class="clogo"[^>]*src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(bilder.length >= 3);
  assert.deepEqual(bilder.filter((b, i) => bilder.indexOf(b) !== i), []);
});
test('Link "Gründung und Anerkennung" kurz genug für eine Zeile mobil (<= 28 Zeichen)', () => {
  for (const f of ['index.html', 'beratung.html'])
    for (const m of lies(f).matchAll(/<a class="more" href="gruendung\.html">([^<]*)<\/a>/g))
      assert.ok(m[1].length <= 28, f + ': ' + m[1]);
});
