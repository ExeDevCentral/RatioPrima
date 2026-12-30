import type { Scene3DKind } from '../components/labs/scene3dConfig.ts';

export type DiagnosticLevelBand = 'nivel-0' | 'nivel-1' | 'nivel-2';

export interface DiagnosticQuestion {
  id: string;
  topicKey: Scene3DKind;
  topicLabel: string;
  prompt: string;
  formulaLatex: string;
  options: [string, string, string, string];
  optionsAreLatex?: boolean;
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DiagnosticResult {
  score: number;
  total: number;
  percent: number;
  levelBand: DiagnosticLevelBand;
  levelLabel: string;
  summary: string;
  weakTopics: Scene3DKind[];
  recommendedScene: Scene3DKind;
  recommendedTopicLabel: string;
  answers: Record<string, number>;
  completedAt: string;
}

export const DIAGNOSTIC_STORAGE_KEY = 'ratioprima_diagnostic_v1';

export const DIAGNOSTIC_TOPIC_LABELS: Record<Scene3DKind, string> = {
  sets3d: 'Conjuntos numéricos y módulo',
  powers3d: 'Potenciación y radicación',
  righttriangle3d: 'Trigonometría y Pitágoras',
  helix3d: 'Ángulos, radianes y circunferencia',
  cube3d: 'Polinomios y factoreo',
  parabola3d: 'Ecuación cuadrática y parábola',
  rational3d: 'Expresiones racionales y dominio',
  planes3d: 'Sistemas de ecuaciones lineales',
  wave3d: 'Funciones trigonométricas y ondas'
};

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: 'diag-sets3d',
    topicKey: 'sets3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.sets3d,
    prompt: '¿Qué conjunto de números reales satisface la inecuación con módulo?',
    formulaLatex: '|x - 3| \\le 2',
    options: [
      'Todos los reales en el intervalo [1, 5]',
      'Únicamente los enteros entre 1 y 5',
      'Todos los reales mayores o iguales a 5',
      'Ningún número real (conjunto vacío)'
    ],
    optionsAreLatex: false,
    correctIndex: 0,
    explanation:
      '|x - 3| ≤ 2 significa distancia al 3 menor o igual a 2: va desde 3 - 2 = 1 hasta 3 + 2 = 5, es decir [1, 5].'
  },
  {
    id: 'diag-powers3d',
    topicKey: 'powers3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.powers3d,
    prompt: 'Aplicando propiedades de potencias, ¿a qué equivale esta expresión?',
    formulaLatex: '\\dfrac{2^{5} \\cdot 2^{-2}}{2^{2}}',
    options: ['2^{5}', '2', '4', '\\dfrac{1}{2}'],
    optionsAreLatex: true,
    correctIndex: 1,
    explanation:
      'En productos de igual base se suman exponentes (5 + (-2) = 3) y en cocientes se restan (3 - 2 = 1), dando 2¹ = 2.'
  },
  {
    id: 'diag-righttriangle3d',
    topicKey: 'righttriangle3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.righttriangle3d,
    prompt: 'En un triángulo rectángulo con catetos de 6 cm y 8 cm, ¿cuánto mide la hipotenusa?',
    formulaLatex: 'H = \\sqrt{6^{2} + 8^{2}}',
    options: ['14\\text{ cm}', '10\\text{ cm}', '12\\text{ cm}', '\\sqrt{14}\\text{ cm}'],
    optionsAreLatex: true,
    correctIndex: 1,
    explanation:
      'Por Pitágoras, H = √(36 + 64) = √100 = 10 cm (triángulo proporcional al clásico 3-4-5).'
  },
  {
    id: 'diag-cube3d',
    topicKey: 'cube3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.cube3d,
    prompt: '¿Cuál es la factorización correcta de la siguiente diferencia de cuadrados?',
    formulaLatex: 'x^{2} - 16',
    options: ['(x - 4)^{2}', '(x - 8)(x + 8)', '(x - 4)(x + 4)', '(x - 16)(x + 1)'],
    optionsAreLatex: true,
    correctIndex: 2,
    explanation:
      'Una diferencia de cuadrados a² - b² se factoriza como (a - b)(a + b). Como 16 = 4², resulta (x - 4)(x + 4).'
  },
  {
    id: 'diag-parabola3d',
    topicKey: 'parabola3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.parabola3d,
    prompt: '¿Cuáles son las raíces (soluciones) de esta ecuación cuadrática?',
    formulaLatex: 'x^{2} - 5x + 6 = 0',
    options: [
      'x_{1} = -2,\\; x_{2} = -3',
      'x_{1} = 1,\\; x_{2} = 6',
      'x_{1} = 2,\\; x_{2} = 3',
      'x_{1} = -1,\\; x_{2} = 6'
    ],
    optionsAreLatex: true,
    correctIndex: 2,
    explanation:
      'Dos números que suman 5 y multiplican 6 son 2 y 3, porque (x - 2)(x - 3) = x² - 5x + 6.'
  },
  {
    id: 'diag-rational3d',
    topicKey: 'rational3d',
    topicLabel: DIAGNOSTIC_TOPIC_LABELS.rational3d,
    prompt: '¿Cuál es el dominio (valores permitidos de x) de esta expresión racional?',
    formulaLatex: 'f(x) = \\dfrac{x + 1}{x - 3}',
    options: [
      '\\mathbb{R} \\setminus \\{3\\}',
      '\\mathbb{R} \\setminus \\{-1\\}',
      '\\mathbb{R} \\setminus \\{-1, 3\\}',
      '\\mathbb{R}'
    ],
    optionsAreLatex: true,
    correctIndex: 0,
    explanation:
      'El denominador no puede anularse: x - 3 ≠ 0 implica x ≠ 3. El numerador sí puede valer 0.'
  }
];

export function evaluateDiagnostic(answers: Record<string, number>): DiagnosticResult {
  const total = DIAGNOSTIC_QUESTIONS.length;
  let score = 0;
  const weakTopics: Scene3DKind[] = [];

  for (const question of DIAGNOSTIC_QUESTIONS) {
    const selected = answers[question.id];
    if (selected === question.correctIndex) {
      score += 1;
    } else {
      weakTopics.push(question.topicKey);
    }
  }

  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  const recommendedScene: Scene3DKind = weakTopics[0] ?? 'wave3d';
  const recommendedTopicLabel = DIAGNOSTIC_TOPIC_LABELS[recommendedScene];

  let levelBand: DiagnosticLevelBand;
  let levelLabel: string;
  let summary: string;

  if (score <= 2) {
    levelBand = 'nivel-0';
    levelLabel = 'Nivel 0 · Cimientos desde cero';
    summary =
      'Conviene arrancar desde la base con explicaciones visuales paso a paso. En pocas sesiones vas a afianzar los temas clave del ingreso UNR.';
  } else if (score <= 4) {
    levelBand = 'nivel-1';
    levelLabel = 'Nivel 1 · Base en construcción';
    summary =
      'Tenés buena intuición en varios bloques, pero detectamos brechas puntuales. Atacando primero tu tema recomendado vas a subir rápido.';
  } else {
    levelBand = 'nivel-2';
    levelLabel = 'Nivel 2 · Listo para nivel examen';
    summary =
      weakTopics.length === 0
        ? '¡Dominio completo en los 6 bloques base! Estás listo para profundizar en ondas trigonométricas y entrenar con simulacros UNR.'
        : 'Muy sólida base general. Repasá la brecha puntual detectada y pasá directo a ejercicios de dificultad examen.';
  }

  return {
    score,
    total,
    percent,
    levelBand,
    levelLabel,
    summary,
    weakTopics,
    recommendedScene,
    recommendedTopicLabel,
    answers: { ...answers },
    completedAt: new Date().toISOString()
  };
}

export function loadDiagnosticResult(): DiagnosticResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DIAGNOSTIC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DiagnosticResult>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.score !== 'number' ||
      typeof parsed.total !== 'number' ||
      typeof parsed.recommendedScene !== 'string' ||
      !Array.isArray(parsed.weakTopics)
    ) {
      return null;
    }
    return parsed as DiagnosticResult;
  } catch {
    return null;
  }
}

export function saveDiagnosticResult(result: DiagnosticResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DIAGNOSTIC_STORAGE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function clearDiagnosticResult(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DIAGNOSTIC_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
