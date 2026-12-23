// T-1776: „Lehrbeauftragter“ lief bei 375 px rechts aus der Zahlenleiste; mobil steht je Wert eine Zeile.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
const lies = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('Zahlenleiste mobil einspaltig (in allen drei CSS-Fassungen)', () => {
  for (const f of ['rw-fx.css', 'rw-base.css', 'apple.css']) assert.match(lies(f), /max-width: 520px\) \{ \.stats__grid \{ grid-template-columns: 1fr; gap: 20px; \} \}/, f);
});
