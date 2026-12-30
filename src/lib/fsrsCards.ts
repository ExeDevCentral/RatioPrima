import { MEMORY_ANCHORS } from '../data/memoryAnchors.ts';
import { WORLDS } from '../data/curriculum.ts';
import { ALL_STEP_EXERCISES } from '../data/stepExercises.ts';
import { getDueItemIds, type FsrsDeck } from './spacedRepetition.ts';

export interface RecallCard {
  id: string;
  source: 'anchor' | 'exercise';
  worldLabel: string;
  prompt: string;
  answer: string;
  rule?: string;
  isDue: boolean;
}

const WORLD_NAMES = new Map(WORLDS.map((w) => [w.id, w.name]));

export function buildAllRecallCards(deck: FsrsDeck, now = new Date()): RecallCard[] {
  const dueSet = new Set(getDueItemIds(deck, now));
  const cards: RecallCard[] = [];

  for (const anchor of Object.values(MEMORY_ANCHORS)) {
    const id = `anchor:${anchor.worldId}`;
    cards.push({
      id,
      source: 'anchor',
      worldLabel: WORLD_NAMES.get(anchor.worldId) ?? anchor.worldId,
      prompt: anchor.recallPrompt,
      answer: anchor.recallAnswer,
      rule: anchor.chunkRule,
      isDue: dueSet.has(id),
    });
  }

  for (const ex of ALL_STEP_EXERCISES) {
    const id = `step:${ex.id}`;
    if (deck[id]) {
      cards.push({
        id,
        source: 'exercise',
        worldLabel: ex.topic,
        prompt: ex.prompt,
        answer: ex.canonicalAnswer,
        rule: ex.commonMistakes[0]?.diagnosis ?? ex.hint,
        isDue: dueSet.has(id),
      });
    }
  }

  return cards;
}

export function buildFsrsReviewQueue(deck: FsrsDeck, limit = 6, now = new Date()): RecallCard[] {
  const all = buildAllRecallCards(deck, now);
  const due = all.filter((c) => c.isDue);
  const unseen = all.filter((c) => !deck[c.id]);

  const queue = [...due];
  for (const card of unseen) {
    if (queue.length >= limit) break;
    if (!queue.some((q) => q.id === card.id)) {
      queue.push(card);
    }
  }

  return queue.slice(0, limit);
}

export function countDueAndNewCards(deck: FsrsDeck, now = new Date()): { due: number; unseen: number; total: number } {
  const all = buildAllRecallCards(deck, now);
  return {
    due: all.filter((c) => c.isDue).length,
    unseen: all.filter((c) => !deck[c.id]).length,
    total: all.length,
  };
}
