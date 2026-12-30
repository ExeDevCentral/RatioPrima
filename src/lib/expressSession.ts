import { ALL_LESSONS, getLesson, getWorldOfLesson } from '../data/curriculum.ts';
import {
  normalizeMathInput,
  parseNumericValue,
  type StepExercise,
  type StepSeriesId
} from '../data/stepExercises.ts';
import { auditLearningProfile, seriesProgress } from './exerciseAudit.ts';
import { recommendedLesson, type ProgressState } from './gamification.ts';

export type ExpressBlockAction =
  | { type: 'lesson'; lessonId: string }
  | { type: 'view'; view: 'exercises' | 'practice' | 'lab' | 'cinema' };

export interface ExpressBlock {
  id: 'concept' | 'practice' | 'check';
  step: 1 | 2 | 3;
  title: string;
  subtitle: string;
  minutes: number;
  done: boolean;
  ctaLabel: string;
  action: ExpressBlockAction;
}

export interface ExpressSessionPlan {
  totalMinutes: number;
  doneCount: number;
  weaknessTopic: string | null;
  activeSeries: StepSeriesId;
  blocks: ExpressBlock[];
  nextBlock: ExpressBlock;
}

export interface AnswerVisualDiff {
  userDisplay: string;
  expectedDisplay: string;
  kind: 'sign_flip' | 'numeric_gap' | 'format_or_symbolic';
  badge: string;
  detail: string;
  deltaText?: string;
}

export type MasteryStatus = 'unstarted' | 'in_progress' | 'reinforce' | 'mastered';

export interface WorldMasteryInfo {
  status: MasteryStatus;
  label: string;
  color: string;
  avgScore: number | null;
  completedCount: number;
  totalCount: number;
}

function activeSeriesFor(state: ProgressState): StepSeriesId {
  const challenge = seriesProgress('challenge', state.questionStats);
  if (challenge.unlocked && challenge.solved < challenge.total) return 'challenge';
  const simple = seriesProgress('simple', state.questionStats);
  if (simple.unlocked && simple.solved < simple.total) return 'simple';
  return 'zero';
}

function seriesName(series: StepSeriesId): string {
  if (series === 'zero') return 'Nivel 0 · Desde Cero';
  if (series === 'simple') return 'Nivel 1 · Básico';
  return 'Nivel 2 · Desafío';
}

export function buildExpressSession(state: ProgressState): ExpressSessionPlan {
  const audit = auditLearningProfile(state.questionStats);
  const weaknessTopic = audit.weaknesses[0] ?? null;
  const lessonId = recommendedLesson(state);
  const lesson = getLesson(lessonId) ?? ALL_LESSONS[0];
  const world = lesson ? getWorldOfLesson(lesson.id) : undefined;
  const activeSeries = activeSeriesFor(state);
  const seriesStats = seriesProgress(activeSeries, state.questionStats);

  const conceptDone = state.daily.lessons >= 1;
  const practiceDone = state.daily.correct >= 3;
  const checkDone = state.daily.xp >= Math.min(state.daily.goal, 60);

  const blocks: ExpressBlock[] = [
    {
      id: 'concept',
      step: 1,
      title: lesson ? `Idea visual: ${lesson.title}` : 'Repaso de concepto clave',
      subtitle: world
        ? `${world.name} · mirá el modelo 3D y probá 1 minuto el laboratorio.`
        : 'Revisá la fórmula y su representación visual.',
      minutes: 4,
      done: conceptDone,
      ctaLabel: conceptDone ? 'Repasar concepto' : 'Abrir concepto',
      action: { type: 'lesson', lessonId: lesson.id }
    },
    {
      id: 'practice',
      step: 2,
      title: weaknessTopic
        ? `Reforzar: ${weaknessTopic}`
        : `3 ejercicios en ${seriesName(activeSeries)}`,
      subtitle: weaknessTopic
        ? `Detectamos margen de mejora en ${weaknessTopic}. Hacé 3 pasos guiados.`
        : `Llevás ${seriesStats.solved}/${seriesStats.total} en esta etapa. Resolvé 3 con diagnóstico.`,
      minutes: 5,
      done: practiceDone,
      ctaLabel: practiceDone ? 'Seguir practicando' : 'Ir a ejercicios',
      action: { type: 'view', view: 'exercises' }
    },
    {
      id: 'check',
      step: 3,
      title: 'Mini-chequeo de retención',
      subtitle: 'Confirmá lo estudiado en 3 minutos para sellar la memoria.',
      minutes: 3,
      done: checkDone,
      ctaLabel: checkDone ? 'Repetir chequeo' : 'Hacer chequeo',
      action: { type: 'view', view: 'practice' }
    }
  ];

  const doneCount = blocks.filter((b) => b.done).length;
  const nextBlock = blocks.find((b) => !b.done) ?? blocks[0];

  return {
    totalMinutes: blocks.reduce((acc, b) => acc + b.minutes, 0),
    doneCount,
    weaknessTopic,
    activeSeries,
    blocks,
    nextBlock
  };
}

export function analyzeAnswerDiff(exercise: StepExercise, rawInput: string): AnswerVisualDiff {
  const userDisplay = rawInput.trim() || '—';
  const expectedDisplay = exercise.canonicalAnswer;
  const norm = normalizeMathInput(rawInput);
  const userNum = parseNumericValue(norm);
  const expectedNum = exercise.numericValue;

  if (
    expectedNum !== undefined &&
    userNum !== null &&
    expectedNum !== 0 &&
    Math.abs(userNum + expectedNum) < 1e-4
  ) {
    return {
      userDisplay,
      expectedDisplay,
      kind: 'sign_flip',
      badge: 'Signo invertido',
      detail: 'La magnitud es exacta, solo cambió el signo (+ / -).',
      deltaText: `${userNum > 0 ? '+' : ''}${userNum} vs ${expectedNum > 0 ? '+' : ''}${expectedNum}`
    };
  }

  if (expectedNum !== undefined && userNum !== null) {
    const diff = Number((userNum - expectedNum).toFixed(4));
    const direction = diff > 0 ? 'por encima' : 'por debajo';
    const absDiff = Math.abs(diff);
    return {
      userDisplay,
      expectedDisplay,
      kind: 'numeric_gap',
      badge: `Diferencia de ${absDiff}`,
      detail: `Tu valor quedó ${absDiff} ${direction} del resultado formal.`,
      deltaText: `${diff > 0 ? '+' : ''}${diff}`
    };
  }

  return {
    userDisplay,
    expectedDisplay,
    kind: 'format_or_symbolic',
    badge: 'Revisar expresión',
    detail: 'Compará paso a paso el despeje o la simplificación con la forma esperada.'
  };
}

export function worldMasteryStatus(
  lessonIds: string[],
  state: ProgressState
): WorldMasteryInfo {
  const totalCount = lessonIds.length;
  const completedCount = lessonIds.filter((id) => state.completedLessons.includes(id)).length;
  const scores = lessonIds
    .map((id) => state.lessonBest[id])
    .filter((score): score is number => typeof score === 'number');
  const avgScore = scores.length > 0
    ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    : null;

  if (completedCount === 0 && scores.length === 0) {
    return {
      status: 'unstarted',
      label: 'Sin iniciar',
      color: '#8494ab',
      avgScore,
      completedCount,
      totalCount
    };
  }

  if (completedCount === totalCount && (avgScore === null || avgScore >= 80)) {
    return {
      status: 'mastered',
      label: avgScore !== null ? `Dominado · ${avgScore}%` : 'Dominado',
      color: '#34d399',
      avgScore,
      completedCount,
      totalCount
    };
  }

  if (avgScore !== null && avgScore < 70) {
    return {
      status: 'reinforce',
      label: `Reforzar · ${avgScore}%`,
      color: '#fb923c',
      avgScore,
      completedCount,
      totalCount
    };
  }

  return {
    status: 'in_progress',
    label: avgScore !== null ? `En práctica · ${avgScore}%` : 'En práctica',
    color: '#22d3ee',
    avgScore,
    completedCount,
    totalCount
  };
}
