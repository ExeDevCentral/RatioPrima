import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnostic
} from '../src/lib/diagnostic.ts';

test('diagnostic: integridad de las 6 preguntas y bloques clave del ingreso UNR', () => {
  assert.equal(DIAGNOSTIC_QUESTIONS.length, 6);

  const expectedTopics = [
    'sets3d',
    'powers3d',
    'righttriangle3d',
    'cube3d',
    'parabola3d',
    'rational3d'
  ];
  assert.deepEqual(
    DIAGNOSTIC_QUESTIONS.map((q) => q.topicKey),
    expectedTopics
  );

  const ids = new Set<string>();
  for (const q of DIAGNOSTIC_QUESTIONS) {
    assert.ok(q.id.trim().length > 0);
    assert.equal(ids.has(q.id), false, `ID duplicado: ${q.id}`);
    ids.add(q.id);
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.prompt.trim().length > 5);
    assert.ok(q.explanation.trim().length > 10);
    assert.ok(q.options.every((opt) => opt.trim().length > 0));
  }
});

test('diagnostic: 0/6 clasifica en Nivel 0 y recomienda sets3d', () => {
  const wrongAnswers: Record<string, number> = {};
  for (const q of DIAGNOSTIC_QUESTIONS) {
    wrongAnswers[q.id] = (q.correctIndex + 1) % 4;
  }

  const result = evaluateDiagnostic(wrongAnswers);
  assert.equal(result.score, 0);
  assert.equal(result.total, 6);
  assert.equal(result.percent, 0);
  assert.equal(result.levelBand, 'nivel-0');
  assert.equal(result.recommendedScene, 'sets3d');
  assert.equal(result.weakTopics.length, 6);
  assert.equal(result.weakTopics[0], 'sets3d');
});

test('diagnostic: 4/6 clasifica en Nivel 1 y recomienda la primera brecha detectada', () => {
  const answers: Record<string, number> = {};
  for (const q of DIAGNOSTIC_QUESTIONS) {
    if (q.topicKey === 'righttriangle3d' || q.topicKey === 'rational3d') {
      answers[q.id] = (q.correctIndex + 1) % 4;
    } else {
      answers[q.id] = q.correctIndex;
    }
  }

  const result = evaluateDiagnostic(answers);
  assert.equal(result.score, 4);
  assert.equal(result.total, 6);
  assert.equal(result.percent, 67);
  assert.equal(result.levelBand, 'nivel-1');
  assert.deepEqual(result.weakTopics, ['righttriangle3d', 'rational3d']);
  assert.equal(result.recommendedScene, 'righttriangle3d');
});

test('diagnostic: 6/6 clasifica en Nivel 2 y recomienda wave3d', () => {
  const perfectAnswers: Record<string, number> = {};
  for (const q of DIAGNOSTIC_QUESTIONS) {
    perfectAnswers[q.id] = q.correctIndex;
  }

  const result = evaluateDiagnostic(perfectAnswers);
  assert.equal(result.score, 6);
  assert.equal(result.total, 6);
  assert.equal(result.percent, 100);
  assert.equal(result.levelBand, 'nivel-2');
  assert.deepEqual(result.weakTopics, []);
  assert.equal(result.recommendedScene, 'wave3d');
});
