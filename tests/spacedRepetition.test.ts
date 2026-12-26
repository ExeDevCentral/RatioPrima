import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMathInputAsLatex,
  getDueItemIds,
  previewReviewIntervals,
  scheduleReview,
  type FsrsDeck
} from '../web/src/lib/spacedRepetition.ts';

test('ts-fsrs: calcula intervalos de repaso y detecta tarjetas vencidas', () => {
  const now = new Date('2026-12-04T12:00:00.000Z');
  const empty: FsrsDeck = {};

  const preview = previewReviewIntervals(empty, 'zero-01', now);
  assert.ok(preview.again.length > 0);
  assert.ok(preview.good.length > 0);
  assert.ok(preview.easy.length > 0);

  const first = scheduleReview(empty, 'zero-01', 'easy', now);
  assert.ok(first.nextDue.getTime() > now.getTime());
  assert.equal(getDueItemIds(first.deck, now).length, 0);

  const future = new Date(first.nextDue.getTime() + 60_000);
  assert.deepEqual(getDueItemIds(first.deck, future), ['zero-01']);
});

test('formatMathInputAsLatex: convierte fracciones, raíces y potencias en LaTeX legible', () => {
  assert.equal(formatMathInputAsLatex(''), null);
  assert.equal(formatMathInputAsLatex('-9/8'), '-\\frac{9}{8}');
  assert.equal(formatMathInputAsLatex('x = 3/4'), 'x = \\frac{3}{4}');
  assert.equal(formatMathInputAsLatex('2^3'), '2^{3}');
  assert.equal(formatMathInputAsLatex('sqrt(16)'), '\\sqrt{16}');
});
