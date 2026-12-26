import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_STEP_EXERCISES } from '../web/src/data/stepExercises.ts';
import { createInitialState } from '../web/src/lib/gamification.ts';
import {
  analyzeAnswerDiff,
  buildExpressSession,
  worldMasteryStatus
} from '../web/src/lib/expressSession.ts';

test('expressSession: arma una sesión de 12 minutos y prioriza debilidades detectadas', () => {
  const base = createInitialState();
  const initialPlan = buildExpressSession(base);

  assert.equal(initialPlan.totalMinutes, 12);
  assert.equal(initialPlan.blocks.length, 3);
  assert.equal(initialPlan.doneCount, 0);
  assert.equal(initialPlan.nextBlock.id, 'concept');

  const exA = ALL_STEP_EXERCISES[0];
  const withWeakness = {
    ...base,
    daily: { ...base.daily, lessons: 1 },
    questionStats: {
      [exA.id]: { attempts: 3, correct: 0 }
    }
  };

  const adapted = buildExpressSession(withWeakness);
  assert.equal(adapted.weaknessTopic, exA.topic);
  assert.equal(adapted.doneCount, 1);
  assert.equal(adapted.nextBlock.id, 'practice');
  assert.match(adapted.blocks[1].title, new RegExp(exA.topic));
});

test('analyzeAnswerDiff: detecta signo invertido y diferencia numérica', () => {
  const ex = ALL_STEP_EXERCISES[0]; // -5 + 8 = 3
  const signFlip = analyzeAnswerDiff(ex, '-3');
  assert.equal(signFlip.kind, 'sign_flip');
  assert.equal(signFlip.badge, 'Signo invertido');

  const gap = analyzeAnswerDiff(ex, '5');
  assert.equal(gap.kind, 'numeric_gap');
  assert.equal(gap.deltaText, '+2');
});

test('worldMasteryStatus: clasifica evidencia real en 4 estados', () => {
  const base = createInitialState();
  const ids = ['l1', 'l2'];

  assert.equal(worldMasteryStatus(ids, base).status, 'unstarted');

  const reinforce = { ...base, completedLessons: ['l1'], lessonBest: { l1: 55 } };
  assert.equal(worldMasteryStatus(ids, reinforce).status, 'reinforce');

  const inProgress = { ...base, completedLessons: ['l1'], lessonBest: { l1: 85 } };
  assert.equal(worldMasteryStatus(ids, inProgress).status, 'in_progress');

  const mastered = { ...base, completedLessons: ['l1', 'l2'], lessonBest: { l1: 90, l2: 80 } };
  const masteredInfo = worldMasteryStatus(ids, mastered);
  assert.equal(masteredInfo.status, 'mastered');
  assert.equal(masteredInfo.avgScore, 85);
});
