// RW 16.12.: Medizin-Hinweis auf den medizinnahen Ratgeber-/Fachbeitragsseiten. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('..', import.meta.url));
test('medizinnahe Seiten tragen den Medizin-Hinweis', () => {
  for (const f of ['fachbeitrag-hemmschwelle.html', 'ratgeber.html', 'fachbeitrag-schulen-kitas.html']) {
    const h = readFileSync(R + f, 'utf8');
    assert.match(h.slice(h.indexOf('<main'), h.indexOf('</main>')), /ersetzt keine ärztliche Beratung oder Behandlung\. Im Notfall sofort 112 wählen\./, f);
  }
});
