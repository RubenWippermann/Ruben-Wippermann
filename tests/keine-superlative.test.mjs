// RW 20.12.: Keine Superlative ohne Beleg im sichtbaren Inhalt. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = process.env.RW_ROOT || fileURLToPath(new URL('..', import.meta.url));
const VERBOTEN = /\b(Nr\. ?1|Nummer ?(eins|1)|beste[rn]? Weg|marktführend\w*|Marktführer\w*|unschlagbar\w*|beliebteste\w*|erfolgreichste\w*)\b/i;
test('kein Superlativ ohne Beleg in main (Presse-Zitate ausgenommen)', () => {
  for (const f of readdirSync(R).filter(n => n.endsWith('.html') && n !== 'presse.html')) {
    const h = readFileSync(R + '/' + f, 'utf8');
    const i = h.indexOf('<main');
    if (i < 0) continue;
    const m = h.slice(i, h.indexOf('</main>')).match(VERBOTEN);
    assert.equal(m, null, f + ': ' + (m && m[0]));
  }
});
