import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areMathAnswersEquivalent,
  auditExerciseLocally,
  generateVerifiedExercise,
  normalizeMathInput
} from '../src/lib/mathEngine.ts';
import { EXERCISE_TOPIC_ORDER, type ExerciseDifficulty } from '../src/lib/aiExercise.ts';

test('mathEngine: normalizeMathInput y areMathAnswersEquivalent aceptan equivalencias reales', () => {
  // Fracciones y coma/punto decimal
  assert.equal(normalizeMathInput('0,5'), '0.5');
  assert.equal(areMathAnswersEquivalent('1/2', '0,5'), true);
  assert.equal(areMathAnswersEquivalent('0,5', '0.5'), true);
  assert.equal(areMathAnswersEquivalent('3/4', '0,75'), true);

  // Prefijo x= y espacios
  assert.equal(areMathAnswersEquivalent('x = 3', '3'), true);
  assert.equal(areMathAnswersEquivalent('  x= -4  ', '-4'), true);

  // Raíces y constantes
  assert.equal(areMathAnswersEquivalent('√2', 'sqrt(2)'), true);
  assert.equal(areMathAnswersEquivalent('5√3', '5*sqrt(3)'), true);
  assert.equal(areMathAnswersEquivalent('2π/3', '2*pi/3'), true);

  // Intervalos con ; o ,
  assert.equal(areMathAnswersEquivalent('[-1; 5]', '[-1, 5]'), true);
  assert.equal(areMathAnswersEquivalent('(-∞; 3]', '(-Infinity; 3]'), true);
  assert.equal(areMathAnswersEquivalent('[-1; 5]', '(-1; 5]'), false);

  // Pares ordenados
  assert.equal(areMathAnswersEquivalent('(2; -1)', '(2, -1)'), true);
  assert.equal(areMathAnswersEquivalent('(2; -1)', '(-1; 2)'), false);

  // Conjuntos y álgebra
  assert.equal(areMathAnswersEquivalent('{-2; 5}', '{5, -2}'), true);
  assert.equal(areMathAnswersEquivalent('x^2 + 6x + 9', '(x + 3)^2'), true);
  assert.equal(areMathAnswersEquivalent('2(x-3)(x+3)', '2*(x - 3)*(x + 3)'), true);

  // Desigualdades y casos distintos
  assert.equal(areMathAnswersEquivalent('x <= 4', '4 >= x'), true);
  assert.equal(areMathAnswersEquivalent('3', '-3'), false);
});

test('mathEngine: generateVerifiedExercise cubre los 9 temas × 3 dificultades (27 combinaciones) con auto-verificación', () => {
  const difficulties: ExerciseDifficulty[] = ['facil', 'medio', 'examen'];
  let count = 0;

  for (const topicKey of EXERCISE_TOPIC_ORDER) {
    for (const difficulty of difficulties) {
      const record = generateVerifiedExercise(topicKey, difficulty);
      count++;

      assert.equal(record.exercise.topicKey, topicKey);
      assert.equal(record.exercise.difficulty, difficulty);
      assert.equal(record.exercise.createdBy, 'engine');
      assert.ok(record.exercise.statement.length >= 8, `Enunciado corto en ${topicKey}/${difficulty}`);
      assert.ok(record.exercise.steps.length >= 2, `Menos de 2 pasos en ${topicKey}/${difficulty}`);
      assert.equal(
        record.expectedSteps.length,
        record.exercise.steps.length,
        `expectedSteps no coincide en ${topicKey}/${difficulty}`
      );
      assert.ok(record.expectedAnswer.length > 0, `Sin expectedAnswer en ${topicKey}/${difficulty}`);
      assert.ok(record.solutionLatex.length > 0, `Sin solutionLatex en ${topicKey}/${difficulty}`);
      assert.ok(record.lessonTakeaway.length > 10, `Sin lessonTakeaway en ${topicKey}/${difficulty}`);

      // Toda solución generada debe auditar 100/100 contra sí misma
      const selfAudit = auditExerciseLocally(record, record.expectedSteps, record.expectedAnswer);
      assert.equal(selfAudit.verdict, 'correcto', `Auto-auditoría falló en ${topicKey}/${difficulty}`);
      assert.equal(selfAudit.score, 100, `Score != 100 en ${topicKey}/${difficulty}`);
      assert.equal(selfAudit.auditedBy, 'engine');
      assert.equal(selfAudit.firstMistakeStep, null);
    }
  }

  assert.equal(count, 27);
});

test('mathEngine: auditExerciseLocally evalúa correcto, error de signo, placeholder y "no sé"', () => {
  // Usamos un ejercicio determinista numérico directo (sets3d / facil: distancia positiva)
  const record = generateVerifiedExercise('sets3d', 'facil');
  const expectedNum = Number(record.expectedAnswer);
  assert.ok(Number.isFinite(expectedNum) && expectedNum > 0);

  // 1. Caso correcto (score >= 85)
  const okAudit = auditExerciseLocally(record, record.expectedSteps, record.expectedAnswer);
  assert.equal(okAudit.verdict, 'correcto');
  assert.ok(okAudit.score >= 85);
  assert.equal(okAudit.firstMistakeStep, null);
  assert.equal(okAudit.auditedBy, 'engine');
  assert.ok(okAudit.stepFeedback.every((s) => s.ok));

  // 2. Caso error de signo / casi
  const signAudit = auditExerciseLocally(record, record.expectedSteps, String(-expectedNum));
  assert.equal(signAudit.verdict, 'casi');
  assert.ok(signAudit.score >= 50 && signAudit.score < 85);
  assert.match(signAudit.headline.toLowerCase(), /signo|cerca/);

  // 3. Caso placeholder genérico ("a - b", "...") -> rechazado con ok: false
  const placeholderAudit = auditExerciseLocally(record, ['a - b', '...'], 'a - b');
  assert.equal(placeholderAudit.verdict, 'revisar');
  assert.equal(placeholderAudit.stepFeedback[0].ok, false);
  assert.equal(placeholderAudit.stepFeedback[1].ok, false);
  assert.match(placeholderAudit.stepFeedback[0].comment.toLowerCase(), /números reales/);

  // 4. Caso "no sé" -> explicación empática usando los números reales del ejercicio
  const dontKnowAudit = auditExerciseLocally(record, ['no sé', ''], 'no se');
  assert.equal(dontKnowAudit.verdict, 'revisar');
  assert.equal(dontKnowAudit.firstMistakeStep, 0);
  assert.match(dontKnowAudit.headline.toLowerCase(), /tranqui/);
  assert.match(dontKnowAudit.stepFeedback[0].comment.toLowerCase(), /tranqui/);
  assert.ok(dontKnowAudit.stepFeedback[0].comment.includes(record.expectedSteps[0]));
});
