// RW 22.12.: Du-Anrede auch auf Kunden- und Formularseiten (Ruben 17.12.). Lauf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = process.env.RW_ROOT || fileURLToPath(new URL('..', import.meta.url));
const SIE = /\b(Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer|Ihres)\b\s*\S*/g;
// dritte Person bleibt erlaubt
const ERLAUBT = new Set(['Sie behandelt', 'Sie kann', 'Sie ist']);
const DATEIEN = ['index.html', 'kontakt.html', 'angebote.html', 'gruendung-ablauf.html', 'gruendung-anfrage.html',
  'gruendung-faq.html', 'gruendung-fev.html', 'gruendung-unterstuetzung.html', 'rettungssanitaeter.html',
  'presse.html', 'ueber-ruben.html'];
for (const f of DATEIEN) {
  test(f + ': keine Sie-Anrede', () => {
    const treffer = (readFileSync(R + '/' + f, 'utf8').match(SIE) || []).filter(t => !ERLAUBT.has(t));
    assert.deepEqual(treffer, []);
  });
}
