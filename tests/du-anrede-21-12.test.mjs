// RW 21.12.: Ruben will überall du, auch gegenüber Kunden. Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = process.env.RW_ROOT || fileURLToPath(new URL('..', import.meta.url));
const lies = f => readFileSync(R + '/' + f, 'utf8');
// Höflichkeitsform; "Sie" als dritte Person (z. B. "Sie ermächtigen Stellen") bleibt erlaubt.
const SIE = /\b(Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer|Ihres|wenden Sie|Schildern Sie|Sie vorhaben|rufen Sie|oder Sie)\b/;
for (const f of ['gruendung.html', 'gruendung-dguv.html', 'barrierefreiheit.html']) {
  test(f + ': keine Sie-Anrede', () => {
    const m = lies(f).match(SIE);
    assert.equal(m, null, f + ': ' + (m && m[0]));
  });
}
for (const f of ['gruendung.html', 'gruendung-dguv.html']) {
  test(f + ': Stand und dateModified 2026-12-21', () => {
    const h = lies(f);
    assert.match(h, /"dateModified":"2026-12-21"/);
    assert.match(h, /Stand: <time datetime="2026-12-21">21\.12\.2026<\/time>/);
  });
}
test('ratgeber.html: dateModified 2026-12-21', () => {
  assert.match(lies('ratgeber.html'), /"dateModified": "2026-12-21"/);
});
