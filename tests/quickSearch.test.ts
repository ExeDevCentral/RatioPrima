import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuickSearchIndex, searchQuickIndex } from '../src/lib/quickSearch.ts';

test('quickSearch: construye índice con vistas, misiones, símbolos y diccionario', () => {
  const index = buildQuickSearchIndex();
  const kinds = new Set(index.map((item) => item.kind));
  assert.equal(kinds.has('view'), true);
  assert.equal(kinds.has('lesson'), true);
  assert.equal(kinds.has('symbol'), true);
  assert.equal(kinds.has('dictionary'), true);
  assert.ok(index.length >= 60);
});

test('quickSearch: sin query devuelve accesos rápidos a vistas', () => {
  const index = buildQuickSearchIndex();
  const results = searchQuickIndex(index, '');
  assert.ok(results.length >= 5);
  assert.ok(results.every((r) => r.kind === 'view' || r.kind === 'fsrs'));
});

test('quickSearch: encuentra símbolos exactos e ignora acentos', () => {
  const index = buildQuickSearchIndex();
  const bySymbol = searchQuickIndex(index, '∀');
  assert.ok(bySymbol.length >= 1);
  assert.equal(bySymbol[0].symbol, '∀');

  const noAccent = searchQuickIndex(index, 'trigonometria');
  assert.ok(noAccent.length >= 1);
  assert.ok(noAccent.some((r) => r.kind === 'lesson' || r.kind === 'dictionary'));
});
