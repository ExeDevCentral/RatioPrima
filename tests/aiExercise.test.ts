import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXERCISE_TOPIC_ORDER,
  INITIAL_AI_STATS,
  TOPIC_EXERCISE_BLUEPRINTS,
  insertSymbolAtCursor,
  recordAttemptStats,
  sanitizeAiLatex,
  validateAuditResult,
  validateGeneratedExercise
} from '../src/lib/aiExercise.ts';
import { SCENE_ORDER } from '../src/components/labs/scene3dConfig.ts';

test('aiExercise: EXERCISE_TOPIC_ORDER coincide con el orden del cuadernillo SCENE_ORDER', () => {
  assert.deepEqual(EXERCISE_TOPIC_ORDER, SCENE_ORDER);
  for (const key of EXERCISE_TOPIC_ORDER) {
    const bp = TOPIC_EXERCISE_BLUEPRINTS[key];
    assert.ok(bp.label.length > 3);
    assert.ok(bp.pages.startsWith('pp. '));
    assert.ok(bp.focusExamples.length > 20);
    assert.ok(bp.quickSymbols.length >= 6);
  }
});

test('aiExercise: validateGeneratedExercise valida estructura y completa defaults', () => {
  const valid = validateGeneratedExercise(
    {
      statement: 'Calculá el conjunto solución de |x - 2| ≤ 3',
      formulaLatex: '|x - 2| \\le 3',
      steps: [
        { label: 'Desarmá el módulo', placeholder: '-3 <= x - 2 <= 3', hint: 'Usá -r ≤ expresión ≤ r' },
        { label: 'Sumá 2 en los tres lados', placeholder: '...', hint: 'Aislá x en el medio' }
      ],
      finalLabel: 'Intervalo solución',
      finalPlaceholder: '[a; b]'
    },
    'sets3d',
    'medio'
  );
  assert.ok(valid);
  assert.equal(valid.topicKey, 'sets3d');
  assert.equal(valid.difficulty, 'medio');
  assert.equal(valid.steps.length, 2);
  assert.equal(valid.createdBy, 'gemini');
  assert.equal(valid.finalLabel, 'Intervalo solución');

  // Rechaza ejercicios incompletos (<2 pasos o enunciado corto)
  assert.equal(validateGeneratedExercise({ statement: 'corto', steps: [] }, 'sets3d', 'facil'), null);
  assert.equal(
    validateGeneratedExercise(
      { statement: 'Enunciado suficientemente largo', steps: [{ label: 'Solo 1' }] },
      'sets3d',
      'facil'
    ),
    null
  );
});

test('aiExercise: validateAuditResult acota puntaje y paso de error', () => {
  const audit = validateAuditResult(
    {
      verdict: 'casi',
      score: 120,
      headline: 'Muy cerca: revisá un signo',
      firstMistakeStep: 1,
      stepFeedback: [
        { stepIndex: 0, ok: true, comment: 'Bien planteado.' },
        { stepIndex: 1, ok: false, comment: 'Al pasar restando cambiaste el signo al revés.' }
      ],
      lessonTakeaway: 'Cuando sumás 2 a la izquierda y derecha, también lo sumás al medio.',
      solutionLatex: 'x \\in [-1; 5]',
      nextChallengeTip: 'Probá con > en vez de ≤.'
    },
    2
  );
  assert.ok(audit);
  assert.equal(audit.score, 100); // acotado
  assert.equal(audit.firstMistakeStep, 1);
  assert.equal(audit.stepFeedback.length, 2);
  assert.equal(audit.auditedBy, 'gemini');

  // Fuera de rango -> null
  const outOfRange = validateAuditResult(
    { verdict: 'revisar', score: -5, firstMistakeStep: 99, stepFeedback: [] },
    2
  );
  assert.ok(outOfRange);
  assert.equal(outOfRange.score, 0);
  assert.equal(outOfRange.firstMistakeStep, null);
});

test('aiExercise: insertSymbolAtCursor inserta y reemplaza selección correctamente', () => {
  assert.deepEqual(insertSymbolAtCursor('x+1', '√', 0, 0), { nextValue: '√x+1', nextCursor: 1 });
  assert.deepEqual(insertSymbolAtCursor('x+1', '^2', 1, 1), { nextValue: 'x^2+1', nextCursor: 3 });
  assert.deepEqual(insertSymbolAtCursor('12/34', 'π', 2, 3), { nextValue: '12π34', nextCursor: 3 });
});

test('aiExercise: recordAttemptStats mantiene racha y récord', () => {
  const s1 = recordAttemptStats(INITIAL_AI_STATS, { verdict: 'correcto', score: 100 });
  assert.deepEqual(s1, { total: 1, correct: 1, streak: 1, bestStreak: 1, lastScore: 100 });

  const s2 = recordAttemptStats(s1, { verdict: 'casi', score: 70 });
  assert.deepEqual(s2, { total: 2, correct: 1, streak: 0, bestStreak: 1, lastScore: 70 });

  const s3 = recordAttemptStats(s2, { verdict: 'correcto', score: 90 });
  assert.deepEqual(s3, { total: 3, correct: 2, streak: 1, bestStreak: 1, lastScore: 90 });
});

test('aiExercise: sanitizeAiLatex repara escapes dobles y delimitadores externos de IA', () => {
  assert.equal(
    sanitizeAiLatex('|x - 2| \\\\le 5 \\\\implies -5 \\\\le x - 2 \\\\le 5'),
    '|x - 2| \\le 5 \\implies -5 \\le x - 2 \\le 5'
  );
  assert.equal(sanitizeAiLatex('$$\\\\frac{1}{2} \\\\cdot 4 = 2$$'), '\\frac{1}{2} \\cdot 4 = 2');
  assert.equal(sanitizeAiLatex('$x^2 = 9$'), 'x^2 = 9');
  assert.equal(sanitizeAiLatex('\frac{3}{4}'), '\\frac{3}{4}');
});
