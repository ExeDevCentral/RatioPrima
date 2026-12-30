import type { Scene3DKind } from '../components/labs/scene3dConfig.ts';

export type ExerciseDifficulty = 'facil' | 'medio' | 'examen';

export interface ExerciseStepSpec {
  label: string;
  placeholder: string;
  hint: string;
}

export interface GeneratedExercise {
  id: string;
  topicKey: Scene3DKind;
  topicTitle: string;
  difficulty: ExerciseDifficulty;
  statement: string;
  formulaLatex: string;
  steps: ExerciseStepSpec[];
  finalLabel: string;
  finalPlaceholder: string;
  createdBy: 'gemini' | 'engine';
}

export interface StepAuditFeedback {
  stepIndex: number;
  ok: boolean;
  comment: string;
}

export interface ExerciseAuditResult {
  verdict: 'correcto' | 'casi' | 'revisar';
  score: number;
  headline: string;
  firstMistakeStep: number | null;
  stepFeedback: StepAuditFeedback[];
  lessonTakeaway: string;
  solutionLatex: string;
  nextChallengeTip: string;
  auditedBy: 'gemini' | 'engine' | 'hybrid';
}

export interface TopicExerciseBlueprint {
  topicKey: Scene3DKind;
  order: number;
  label: string;
  pages: string;
  focusExamples: string;
  quickSymbols: string[];
}

export const DIFFICULTY_META: Record<ExerciseDifficulty, { label: string; desc: string }> = {
  facil: { label: 'Fácil', desc: 'Directo, ideal para arrancar' },
  medio: { label: 'Medio', desc: 'Estilo práctica del cuadernillo' },
  examen: { label: 'Examen', desc: 'Tipo Autoevaluación / Ingreso UNR' }
};

export const TOPIC_EXERCISE_BLUEPRINTS: Record<Scene3DKind, TopicExerciseBlueprint> = {
  sets3d: {
    topicKey: 'sets3d',
    order: 1,
    label: 'Tema 1 · Números reales',
    pages: 'pp. 3–9',
    focusExamples:
      'Clasificar números en ℕ, ℕ₀, ℤ, ℚ, 𝕀 o ℝ; convertir decimal exacto/periódico a fracción; calcular distancia o desigualdad con valor absoluto |x - c| ≤ r e intervalos.',
    quickSymbols: ['ℕ', 'ℤ', 'ℚ', 'ℝ', '∈', '∉', '≤', '≥', '∪', '−', '/']
  },
  powers3d: {
    topicKey: 'powers3d',
    order: 2,
    label: 'Tema 2 · Operaciones y raíces',
    pages: 'pp. 9–16',
    focusExamples:
      'Propiedades de potencias con exponente entero o negativo; simplificación y extracción de factores de radicales (ej. √8 + √18); exponente racional y racionalización simple.',
    quickSymbols: ['√', '^', '−', '/', '·', '(', ')', '=']
  },
  righttriangle3d: {
    topicKey: 'righttriangle3d',
    order: 3,
    label: 'Tema 3 · Triángulo y Sen/Cos',
    pages: 'pp. 17–23',
    focusExamples:
      'Calcular catetos o hipotenusa con Pitágoras y razones trigonométricas (sen, cos, tan) usando ángulos notables 30°, 45°, 60° o triángulo 3-4-5; pasar entre grados y radianes.',
    quickSymbols: ['π', '°', '√', '/', 'sen', 'cos', 'tan', '^2']
  },
  helix3d: {
    topicKey: 'helix3d',
    order: 4,
    label: 'Tema 3 · Círculo unitario y ondas',
    pages: 'pp. 17–23',
    focusExamples:
      'Convertir ángulos a radianes y viceversa; signo de sen(θ) y cos(θ) según cuadrante; identidad pitagórica sen²α + cos²α = 1; valores exactos en el círculo unitario.',
    quickSymbols: ['π', '√', '/', '−', 'sen', 'cos', '^2', '=']
  },
  cube3d: {
    topicKey: 'cube3d',
    order: 5,
    label: 'Tema 4 · Álgebra y factoreo',
    pages: 'pp. 24–29',
    focusExamples:
      'Desarrollar cuadrado/cubo de un binomio (a+b)² o (a+b)³; diferencia de cuadrados a² - b²; factor común y por grupos; valor numérico de expresiones algebraicas.',
    quickSymbols: ['^2', '^3', '(', ')', '−', '+', '·', 'x']
  },
  parabola3d: {
    topicKey: 'parabola3d',
    order: 6,
    label: 'Tema 5 · Ecuaciones',
    pages: 'pp. 30–34',
    focusExamples:
      'Resolver ecuaciones lineales con paréntesis/fracciones; cuadráticas con discriminante Δ = b² - 4ac o factorización; ecuaciones fraccionarias anotando la restricción x ≠ m.',
    quickSymbols: ['x=', '±', '√', '≠', '^2', '/', '−', ';']
  },
  rational3d: {
    topicKey: 'rational3d',
    order: 7,
    label: 'Tema 6 · Inecuaciones',
    pages: 'pp. 35–37',
    focusExamples:
      'Resolver inecuaciones lineales (recordando invertir el signo al dividir por negativo); inecuaciones compuestas y con módulo |x - c| < r; cocientes con análisis de signos y denominador ≠ 0.',
    quickSymbols: ['<', '≤', '>', '≥', '≠', '∪', '∞', '−', '/']
  },
  planes3d: {
    topicKey: 'planes3d',
    order: 8,
    label: 'Tema 7 · Sistemas de ecuaciones',
    pages: 'pp. 38–42',
    focusExamples:
      'Resolver sistemas lineales 2×2 por sustitución, igualación o reducción; clasificar en compatible determinado (1 sol.), incompatible (∅) o indeterminado (∞); problemas cortos de modelado.',
    quickSymbols: ['(', ';', ')', 'x=', 'y=', '−', '/', '∅', '∞']
  },
  wave3d: {
    topicKey: 'wave3d',
    order: 9,
    label: 'Tema 8 · Repaso y simulacros',
    pages: 'pp. 43–49',
    focusExamples:
      'Problemas integradores estilo Autoevaluación 1–4 y exámenes UNR 2006/2013 combinando fracciones, módulo, potencias/raíces, trigonometría o sistemas.',
    quickSymbols: ['√', 'π', '^2', '/', '−', '≤', '≥', '≠', '∪']
  }
};

export const EXERCISE_TOPIC_ORDER: Scene3DKind[] = [
  'sets3d',
  'powers3d',
  'righttriangle3d',
  'helix3d',
  'cube3d',
  'parabola3d',
  'rational3d',
  'planes3d',
  'wave3d'
];

export const AI_EXERCISE_STATS_KEY = 'ratioprima-ai-exercise-stats-v1';

export interface AiExerciseSessionStats {
  total: number;
  correct: number;
  streak: number;
  bestStreak: number;
  lastScore: number | null;
}

export const INITIAL_AI_STATS: AiExerciseSessionStats = {
  total: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  lastScore: null
};

export function recordAttemptStats(
  prev: AiExerciseSessionStats,
  audit: Pick<ExerciseAuditResult, 'verdict' | 'score'>
): AiExerciseSessionStats {
  const isOk = audit.verdict === 'correcto' || audit.score >= 85;
  const nextStreak = isOk ? prev.streak + 1 : 0;
  return {
    total: prev.total + 1,
    correct: prev.correct + (isOk ? 1 : 0),
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    lastScore: Math.max(0, Math.min(100, Math.round(audit.score)))
  };
}

export function loadAiExerciseStats(): AiExerciseSessionStats {
  if (typeof window === 'undefined') return INITIAL_AI_STATS;
  try {
    const raw = window.localStorage.getItem(AI_EXERCISE_STATS_KEY);
    if (!raw) return INITIAL_AI_STATS;
    const parsed = JSON.parse(raw) as Partial<AiExerciseSessionStats>;
    return {
      total: Number.isFinite(parsed.total) ? Math.max(0, Math.floor(parsed.total!)) : 0,
      correct: Number.isFinite(parsed.correct) ? Math.max(0, Math.floor(parsed.correct!)) : 0,
      streak: Number.isFinite(parsed.streak) ? Math.max(0, Math.floor(parsed.streak!)) : 0,
      bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, Math.floor(parsed.bestStreak!)) : 0,
      lastScore:
        typeof parsed.lastScore === 'number' && Number.isFinite(parsed.lastScore)
          ? Math.max(0, Math.min(100, Math.round(parsed.lastScore)))
          : null
    };
  } catch {
    return INITIAL_AI_STATS;
  }
}

export function saveAiExerciseStats(stats: AiExerciseSessionStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_EXERCISE_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function isValidTopicKey(value: unknown): value is Scene3DKind {
  return typeof value === 'string' && value in TOPIC_EXERCISE_BLUEPRINTS;
}

export function isValidDifficulty(value: unknown): value is ExerciseDifficulty {
  return value === 'facil' || value === 'medio' || value === 'examen';
}

export function validateGeneratedExercise(
  raw: unknown,
  topicKey: Scene3DKind,
  difficulty: ExerciseDifficulty,
  createdBy: GeneratedExercise['createdBy'] = 'gemini'
): GeneratedExercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const statement = typeof obj.statement === 'string' ? obj.statement.trim() : '';
  if (statement.length < 8) return null;

  const formulaLatex = typeof obj.formulaLatex === 'string' ? sanitizeAiLatex(obj.formulaLatex) : '';
  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const steps: ExerciseStepSpec[] = rawSteps
    .slice(0, 4)
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const s = item as Record<string, unknown>;
      const label = typeof s.label === 'string' && s.label.trim() ? s.label.trim() : `Paso ${idx + 1}`;
      const placeholder = typeof s.placeholder === 'string' ? s.placeholder.trim() : 'Escribí tu paso';
      const hint = typeof s.hint === 'string' && s.hint.trim() ? s.hint.trim() : 'Aplicá la regla principal del tema.';
      return { label, placeholder, hint };
    })
    .filter((s): s is ExerciseStepSpec => Boolean(s));

  if (steps.length < 2) {
    return null;
  }

  const bp = TOPIC_EXERCISE_BLUEPRINTS[topicKey];
  const finalLabel =
    typeof obj.finalLabel === 'string' && obj.finalLabel.trim()
      ? obj.finalLabel.trim()
      : 'Respuesta final';
  const finalPlaceholder =
    typeof obj.finalPlaceholder === 'string' && obj.finalPlaceholder.trim()
      ? obj.finalPlaceholder.trim()
      : 'Escribí el resultado final';

  return {
    id: `ai-${topicKey}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    topicKey,
    topicTitle: `${bp.label} (${bp.pages})`,
    difficulty,
    statement,
    formulaLatex,
    steps,
    finalLabel,
    finalPlaceholder,
    createdBy
  };
}

export function validateAuditResult(
  raw: unknown,
  stepCount: number,
  auditedBy: ExerciseAuditResult['auditedBy'] = 'gemini'
): ExerciseAuditResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawVerdict = obj.verdict;
  const verdict: ExerciseAuditResult['verdict'] =
    rawVerdict === 'correcto' || rawVerdict === 'casi' || rawVerdict === 'revisar'
      ? rawVerdict
      : 'revisar';

  const scoreRaw = typeof obj.score === 'number' && Number.isFinite(obj.score) ? obj.score : verdict === 'correcto' ? 100 : verdict === 'casi' ? 70 : 30;
  const score = Math.max(0, Math.min(100, Math.round(scoreRaw)));

  const headline = typeof obj.headline === 'string' && obj.headline.trim() ? obj.headline.trim() : 'Revisión completada';
  const lessonTakeaway =
    typeof obj.lessonTakeaway === 'string' && obj.lessonTakeaway.trim()
      ? obj.lessonTakeaway.trim()
      : 'Revisá cada signo y comprobá reemplazando el resultado en el enunciado.';
  const solutionLatex = typeof obj.solutionLatex === 'string' ? sanitizeAiLatex(obj.solutionLatex) : '';
  const nextChallengeTip =
    typeof obj.nextChallengeTip === 'string' && obj.nextChallengeTip.trim()
      ? obj.nextChallengeTip.trim()
      : 'Probá otro ejercicio similar sin mirar la pista.';

  const firstMistakeStep =
    typeof obj.firstMistakeStep === 'number' &&
    Number.isInteger(obj.firstMistakeStep) &&
    obj.firstMistakeStep >= 0 &&
    obj.firstMistakeStep < stepCount
      ? obj.firstMistakeStep
      : null;

  const rawFeedback = Array.isArray(obj.stepFeedback) ? obj.stepFeedback : [];
  const stepFeedback: StepAuditFeedback[] = rawFeedback
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const f = item as Record<string, unknown>;
      const stepIndex =
        typeof f.stepIndex === 'number' && Number.isInteger(f.stepIndex) && f.stepIndex >= 0
          ? f.stepIndex
          : idx;
      const comment = typeof f.comment === 'string' && f.comment.trim() ? f.comment.trim() : '';
      return {
        stepIndex,
        ok: Boolean(f.ok),
        comment
      };
    })
    .filter((f): f is StepAuditFeedback => Boolean(f))
    .slice(0, Math.max(1, stepCount));

  return {
    verdict,
    score,
    headline,
    firstMistakeStep,
    stepFeedback,
    lessonTakeaway,
    solutionLatex,
    nextChallengeTip,
    auditedBy
  };
}

/**
 * Inserta un símbolo matemático en la posición del cursor de un input de texto.
 */
export function insertSymbolAtCursor(
  value: string,
  symbol: string,
  selectionStart: number | null,
  selectionEnd: number | null
): { nextValue: string; nextCursor: number } {
  const start = selectionStart === null ? value.length : Math.max(0, Math.min(value.length, selectionStart));
  const end = selectionEnd === null ? start : Math.max(start, Math.min(value.length, selectionEnd));
  const nextValue = value.slice(0, start) + symbol + value.slice(end);
  return {
    nextValue,
    nextCursor: start + symbol.length
  };
}

/**
 * Repara errores frecuentes de escape en LaTeX devuelto por JSON de IA
 * (ej. "\\\\le" -> "\\le", "\\\\implies" -> "\\implies", "$...$").
 */
export function sanitizeAiLatex(raw: string): string {
  if (!raw) return '';
  // Reparar caracteres de control producidos por escape simple en JSON ANTES de trim()
  // (porque trim() borraría un '\f' o '\t' inicial).
  let s = raw
    .replace(/\f(?=rac\b)/g, '\\f')
    .replace(/\t(?=ext\b|imes\b|heta\b|an\b|o\b)/g, '\\t')
    .replace(/\r(?=ight\b|ho\b)/g, '\\r')
    .replace(/\u0008(?=egin\b|eta\b|ar\b)/g, '\\b')
    .trim();
  // Quitar delimitadores externos $...$ o $$...$$ si el modelo los incluyó
  if (s.startsWith('$$') && s.endsWith('$$') && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith('$') && s.endsWith('$') && s.length > 2) {
    s = s.slice(1, -1).trim();
  }
  // Colapsar doble barra antes de comandos LaTeX (ej. "\\le" -> "\le", "\\implies" -> "\implies")
  s = s.replace(/\\\\([a-zA-Z]+)/g, '\\$1');
  // Colapsar barras duplicadas residuales antes de llaves o símbolos
  s = s.replace(/\\\\(\s*[,;:\[\]{}|])/g, '\\$1');
  return s.trim();
}
