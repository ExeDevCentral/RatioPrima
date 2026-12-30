import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFsrsReviewQueue, countDueAndNewCards } from '../src/lib/fsrsCards.ts';
import { scheduleReview, type FsrsDeck } from '../src/lib/spacedRepetition.ts';

test('fsrsCards: un mazo vacío ofrece anclas de memoria nuevas para repaso activo', () => {
  const deck: FsrsDeck = {};
  const counts = countDueAndNewCards(deck);
  assert.equal(counts.due, 0);
  assert.ok(counts.unseen >= 4);
  const queue = buildFsrsReviewQueue(deck, 5);
  assert.equal(queue.length, 5);
  assert.ok(queue.every((c) => c.source === 'anchor'));
});

test('fsrsCards: prioriza tarjetas vencidas antes que las nuevas', () => {
  const past = new Date(Date.now() - 86400 * 1000 * 10);
  const { deck } = scheduleReview({}, 'anchor:trigonometria', 'again', past);
  const now = new Date();
  const counts = countDueAndNewCards(deck, now);
  assert.ok(counts.due >= 1);
  const queue = buildFsrsReviewQueue(deck, 4, now);
  assert.equal(queue[0].id, 'anchor:trigonometria');
  assert.equal(queue[0].isDue, true);
});
