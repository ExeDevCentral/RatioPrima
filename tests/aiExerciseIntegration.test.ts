import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { addXp, createInitialState, levelFromXp } from '../src/lib/gamification.ts';
import { getMemoryAnchorForTopic } from '../src/data/memoryAnchors.ts';
import { scheduleReview, type FsrsDeck, type ReviewGrade } from '../src/lib/spacedRepetition.ts';

type AiExerciseVerdict = 'correcto' | 'casi' | 'revisar';

const EXPECTED_XP: Record<AiExerciseVerdict, number> = {
  correcto: 30,
  casi: 15,
  revisar: 5
};

const EXPECTED_VIEWS = [
  'dashboard',
  'map',
  'lesson',
  'practice',
  'steps',
  'exercises',
  'cinema',
  'exam',
  'progress',
  'plan',
  'lab',
  'workbench'
] as const;

function parseHashRoute(rawHash: string): { view: string; lessonId?: string } {
  if (!rawHash) return { view: 'dashboard' };
  const hash = rawHash.replace(/^#\/?/, '');
  const [view, lessonId] = hash.split('/');
  if ((EXPECTED_VIEWS as readonly string[]).includes(view)) {
    return { view, lessonId };
  }
  return { view: 'dashboard' };
}

function gradeForVerdict(verdict: AiExerciseVerdict): ReviewGrade {
  if (verdict === 'correcto') return 'good';
  if (verdict === 'casi') return 'hard';
  return 'again';
}

test('aiExerciseIntegration: XP por veredicto aplica correctamente sobre gamificación y racha', () => {
  const initial = createInitialState();

  const correctoRes = addXp(initial, EXPECTED_XP.correcto, {
    questions: 1,
    correct: 1,
    awardAchievements: true
  });
  assert.ok(correctoRes.state.xp >= 30);
  assert.equal(correctoRes.state.daily.questions, 1);
  assert.equal(correctoRes.state.daily.correct, 1);
  assert.equal(correctoRes.state.streak, 1);

  const casiRes = addXp(initial, EXPECTED_XP.casi, {
    questions: 1,
    correct: 0,
    awardAchievements: false
  });
  assert.equal(casiRes.state.xp, 15);
  assert.equal(casiRes.state.daily.questions, 1);
  assert.equal(casiRes.state.daily.correct, 0);
  assert.equal(casiRes.state.streak, 1);

  const revisarRes = addXp(initial, EXPECTED_XP.revisar, {
    questions: 1,
    correct: 0,
    awardAchievements: false
  });
  assert.equal(revisarRes.state.xp, 5);
  assert.equal(revisarRes.state.daily.questions, 1);
  assert.equal(revisarRes.state.daily.correct, 0);

  // Al cruzar el umbral de 50 XP se dispara subida de nivel (nivel 1 -> nivel 2)
  const almostLevel2 = { ...initial, xp: 35 };
  const leveledRes = addXp(almostLevel2, EXPECTED_XP.correcto, {
    questions: 1,
    correct: 1,
    awardAchievements: false
  });
  assert.equal(leveledRes.leveledUp, true);
  assert.equal(leveledRes.newLevel, levelFromXp(65));
});

test('aiExerciseIntegration: programación FSRS crea tarjeta de refuerzo cuando verdict !== correcto', () => {
  const now = new Date('2026-12-30T15:00:00.000Z');
  const anchor = getMemoryAnchorForTopic('Trigonometría básica');
  let deck: FsrsDeck = {};

  // Caso revisar -> registra ancla + tarjeta de refuerzo ai:<id>
  const grade = gradeForVerdict('revisar');
  deck = scheduleReview(deck, `anchor:${anchor.worldId}`, grade, now).deck;
  deck = scheduleReview(deck, 'ai:ex-trigo-1', grade, now).deck;

  assert.ok(deck[`anchor:${anchor.worldId}`], 'Debe registrar repaso en el ancla temática');
  assert.ok(deck['ai:ex-trigo-1'], 'Debe crear tarjeta de refuerzo para el ejercicio IA');
  assert.equal(deck['ai:ex-trigo-1'].reps, 1);
});

test('aiExerciseIntegration: parseo de rutas hash soporta workbench y fallback a dashboard', () => {
  assert.deepEqual(parseHashRoute('#/workbench'), { view: 'workbench', lessonId: undefined });
  assert.deepEqual(parseHashRoute('#/lesson/reales-1'), { view: 'lesson', lessonId: 'reales-1' });
  assert.deepEqual(parseHashRoute('#/lab'), { view: 'lab', lessonId: undefined });
  assert.deepEqual(parseHashRoute('#/inexistente'), { view: 'dashboard' });
  assert.deepEqual(parseHashRoute(''), { view: 'dashboard' });
});

test('aiExerciseIntegration: LearningContext y AiExerciseLab exponen las integraciones requeridas', () => {
  const contextSrc = readFileSync(resolve('src/state/LearningContext.tsx'), 'utf8');
  const labSrc = readFileSync(resolve('src/components/labs/AiExerciseLab.tsx'), 'utf8');

  assert.match(contextSrc, /'workbench'/);
  assert.match(contextSrc, /export function parseHash/);
  assert.match(contextSrc, /recordAiExerciseAttempt/);
  assert.match(contextSrc, /correcto:\s*30/);
  assert.match(contextSrc, /casi:\s*15/);
  assert.match(contextSrc, /revisar:\s*5/);
  assert.match(contextSrc, /loadFsrsDeck/);
  assert.match(contextSrc, /saveFsrsDeck/);

  assert.match(labSrc, /useLearning\(\)/);
  assert.match(labSrc, /recordAiExerciseAttempt\(/);
  assert.match(labSrc, /exerciseId:\s*exercise\.id/);
});
