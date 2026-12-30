import { derivative, det, dot, evaluate, simplify, unit as mathUnit } from 'mathjs';
import type { ParametricExerciseTemplate, ParametricVarSpec } from '../data/coursePackSchema.ts';
import { areMathAnswersEquivalent, normalizeMathInput, type VerifiedExerciseRecord } from './mathEngine.ts';
import type { ExerciseDifficulty } from './aiExercise.ts';

function pickStepValue(spec: ParametricVarSpec): number {
  const step = spec.step > 0 ? spec.step : 1;
  const count = Math.max(1, Math.floor((spec.max - spec.min) / step) + 1);
  for (let tries = 0; tries < 24; tries += 1) {
    const idx = Math.floor(Math.random() * count);
    const val = Number((spec.min + idx * step).toFixed(4));
    if (spec.nonZero && Math.abs(val) < 1e-9) continue;
    return val;
  }
  return spec.nonZero && spec.min === 0 ? step : spec.min;
}

function interpolateTemplate(tpl: string, vars: Record<string, number>): string {
  return tpl.replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, (_match, key: string) => {
    const val = vars[key];
    return typeof val === 'number' ? String(val) : key;
  });
}

function formatComputedValue(val: unknown): string {
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return String(val);
    return String(Number(val.toFixed(4)));
  }
  if (val && typeof val === 'object') {
    if ('re' in val && 'im' in val) {
      const c = val as { re: number; im: number };
      const re = Number(c.re.toFixed(4));
      const im = Number(c.im.toFixed(4));
      if (Math.abs(im) < 1e-9) return String(re);
      if (Math.abs(re) < 1e-9) return `${im}i`;
      return `${re} ${im >= 0 ? '+' : '-'} ${Math.abs(im)}i`;
    }
    if ('toString' in val && typeof val.toString === 'function') {
      return val.toString();
    }
  }
  return String(val ?? '');
}

/**
 * Verifica si dos derivadas simbólicas en una variable (ej. x o t) son equivalentes.
 */
export function verifyDerivativeAnswer(
  originalExpr: string,
  variable: string,
  userAnswer: string
): { ok: boolean; expected: string } {
  const expectedNode = simplify(derivative(originalExpr, variable));
  const expected = expectedNode.toString();
  const normalized = normalizeMathInput(userAnswer);
  if (!normalized) return { ok: false, expected };

  try {
    const diff = simplify(`(${expected}) - (${normalized})`).toString().replace(/\s+/g, '');
    if (diff === '0') return { ok: true, expected };
  } catch {
    // fallback numérico en múltiples puntos
  }

  const samples = [0.7, 1.3, 2.1, -0.9, 3.2];
  let matched = 0;
  for (const pt of samples) {
    try {
      const scope = { [variable]: pt };
      const a = Number(evaluate(expected, scope));
      const b = Number(evaluate(normalized, scope));
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      if (Math.abs(a - b) > 1e-4 * Math.max(1, Math.abs(a))) {
        return { ok: false, expected };
      }
      matched += 1;
    } catch {
      return { ok: false, expected };
    }
  }
  return { ok: matched >= 3, expected };
}

/**
 * Verifica equivalencia de números complejos (ej. "3 + 4i" == "4i + 3", "(1+i)*(2-i)" == "3+i").
 */
export function verifyComplexAnswer(userAnswer: string, expectedAnswer: string): boolean {
  const prep = (raw: string) =>
    normalizeMathInput(raw)
      .replace(/(\d)\s*j\b/gi, '$1i')
      .replace(/\bj\b/gi, 'i');
  const aRaw = prep(userAnswer);
  const bRaw = prep(expectedAnswer);
  if (!aRaw || !bRaw) return false;
  try {
    const va = evaluate(aRaw) as number | { re: number; im: number };
    const vb = evaluate(bRaw) as number | { re: number; im: number };
    const ra = typeof va === 'number' ? va : va.re;
    const ia = typeof va === 'number' ? 0 : va.im;
    const rb = typeof vb === 'number' ? vb : vb.re;
    const ib = typeof vb === 'number' ? 0 : vb.im;
    return (
      Number.isFinite(ra) &&
      Number.isFinite(ia) &&
      Number.isFinite(rb) &&
      Number.isFinite(ib) &&
      Math.abs(ra - rb) <= 1e-4 * Math.max(1, Math.abs(rb)) &&
      Math.abs(ia - ib) <= 1e-4 * Math.max(1, Math.abs(ib))
    );
  } catch {
    return false;
  }
}

/**
 * Verifica cantidades físicas con unidades SI (ej. "1000 W" == "1 kW", "50 cm" == "0.5 m").
 */
export function verifyPhysicalQuantity(userAnswer: string, expectedAnswer: string): boolean {
  const a = normalizeMathInput(userAnswer);
  const b = normalizeMathInput(expectedAnswer);
  if (!a || !b) return false;
  // Si el alumno ingresó solo un número sin letras de unidad, comparar contra la magnitud esperada
  if (!/[a-zA-Z°Ωµ]/.test(a)) {
    const numOnlyExpected = b.match(/^([-+]?\d+(?:\.\d+)?)/)?.[1];
    if (numOnlyExpected && areMathAnswersEquivalent(a, numOnlyExpected)) {
      return true;
    }
  }
  try {
    const ua = mathUnit(a);
    const ub = mathUnit(b);
    if (!ua.equalBase(ub)) return false;
    const valA = ua.toNumber(ub.formatUnits());
    const valB = ub.toNumber(ub.formatUnits());
    return Math.abs(valA - valB) <= 1e-3 * Math.max(1, Math.abs(valB));
  } catch {
    return false;
  }
}

/**
 * Verifica determinantes 2x2 / 3x3 o producto escalar de vectores.
 */
export function computeMatrixDeterminant(matrix: number[][]): number {
  return Number(det(matrix));
}

export function computeVectorDot(u: number[], v: number[]): number {
  return Number(dot(u, v));
}

/**
 * Instancia una ParametricExerciseTemplate de un CoursePack en 0 ms usando mathjs.
 * Permite generar 10/25/50/100 ejercicios frescos 100% verificados para cualquier carrera.
 */
export function instantiateParametricTemplate(
  template: ParametricExerciseTemplate,
  unitTitle: string,
  overrideDifficulty?: ExerciseDifficulty
): VerifiedExerciseRecord {
  const vars: Record<string, number> = {};
  for (const [key, spec] of Object.entries(template.variables)) {
    vars[key] = pickStepValue(spec);
  }

  const statement = interpolateTemplate(template.promptTemplate, vars);
  const latex = template.latexTemplate ? interpolateTemplate(template.latexTemplate, vars) : statement;
  const answerRawExpr = interpolateTemplate(template.answerExpr, vars);

  let expectedAnswer = answerRawExpr;
  if (template.kind === 'derivative') {
    // answerExpr tiene formato "d/dx(expr)" o directamente la expresión a derivar
    const match = answerRawExpr.match(/^d\/d([a-zA-Z])\((.+)\)$/);
    const variable = match ? match[1] : 'x';
    const targetExpr = match ? match[2] : answerRawExpr;
    try {
      expectedAnswer = simplify(derivative(targetExpr, variable)).toString();
    } catch {
      expectedAnswer = answerRawExpr;
    }
  } else {
    try {
      const evaluated = evaluate(answerRawExpr, vars);
      expectedAnswer = formatComputedValue(evaluated);
    } catch {
      try {
        expectedAnswer = simplify(answerRawExpr).toString();
      } catch {
        expectedAnswer = answerRawExpr;
      }
    }
  }

  if (template.answerUnit && !expectedAnswer.includes(template.answerUnit)) {
    expectedAnswer = `${expectedAnswer} ${template.answerUnit}`;
  }

  const steps = template.stepsTemplates.map((s) => interpolateTemplate(s, vars));
  const difficulty: ExerciseDifficulty =
    overrideDifficulty ?? (template.difficulty === 1 ? 'facil' : template.difficulty === 2 ? 'medio' : 'examen');

  const stepHints = [
    template.hint || 'Identificá los datos del enunciado y elegí la ley o fórmula correspondiente.',
    steps[0] ? `Planteo sugerido: ${steps[0]}` : 'Aplicá la fórmula reemplazando con cuidado signos y unidades.',
    'Verificá el resultado final (orden de magnitud, signo y unidad si corresponde).'
  ];

  const expectedSteps = [
    steps[0] || `Datos: ${Object.entries(vars).map(([k, v]) => `${k}=${v}`).join(', ')}`,
    steps[1] || `Resultado intermedio hacia ${expectedAnswer}`,
    expectedAnswer
  ];

  const mappedTopicKey =
    template.kind === 'complex'
      ? 'wave3d'
      : template.kind === 'matrix_det' || template.kind === 'vector_dot'
        ? 'planes3d'
        : template.kind === 'physics_unit'
          ? 'righttriangle3d'
          : 'parabola3d';

  return {
    exercise: {
      id: `${template.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      topicKey: mappedTopicKey,
      topicTitle: unitTitle,
      difficulty,
      statement,
      formulaLatex: latex,
      steps: [
        {
          label: 'Paso 1 — Planteo / fórmula a aplicar',
          placeholder: 'Escribí la fórmula o sustitución inicial',
          hint: stepHints[0]
        },
        {
          label: 'Paso 2 — Desarrollo / cálculo intermedio',
          placeholder: 'Mostrá el paso intermedio',
          hint: stepHints[1]
        }
      ],
      finalLabel: 'Respuesta final verificada',
      finalPlaceholder: template.answerUnit ? `Ej: 24 ${template.answerUnit}` : 'Escribí tu resultado final',
      createdBy: 'engine'
    },
    expectedAnswer,
    expectedSteps,
    solutionLatex: `${latex} \\implies ${expectedAnswer}`,
    lessonTakeaway:
      template.takeaway ||
      'Verificá siempre la fórmula, los signos y las unidades antes de cerrar la respuesta.',
    acceptedAnswers: [expectedAnswer],
    stepExplanations: steps
  };
}

/**
 * Auditor universal de respuestas para Pre-Uni y Universidad (álgebra, derivadas, complejos, unidades SI).
 */
export function isUniversityAnswerEquivalent(
  userAnswer: string,
  expectedAnswer: string,
  kind?: ParametricExerciseTemplate['kind']
): boolean {
  if (!userAnswer.trim() || !expectedAnswer.trim()) return false;
  if (kind === 'complex') return verifyComplexAnswer(userAnswer, expectedAnswer);
  if (kind === 'physics_unit') return verifyPhysicalQuantity(userAnswer, expectedAnswer);
  if (kind === 'derivative') {
    // comparar simbólicamente / numéricamente en x o t
    const variable = expectedAnswer.includes('t') && !expectedAnswer.includes('x') ? 't' : 'x';
    const normA = normalizeMathInput(userAnswer);
    const normB = normalizeMathInput(expectedAnswer);
    try {
      const diff = simplify(`(${normA}) - (${normB})`).toString().replace(/\s+/g, '');
      if (diff === '0') return true;
    } catch {
      // sigue con muestreo
    }
    const samples = [0.7, 1.3, 2.2, -0.8];
    let okCount = 0;
    for (const s of samples) {
      try {
        const a = Number(evaluate(normA, { [variable]: s }));
        const b = Number(evaluate(normB, { [variable]: s }));
        if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(b))) {
          okCount += 1;
        }
      } catch {
        return false;
      }
    }
    if (okCount >= 3) return true;
  }
  if (areMathAnswersEquivalent(userAnswer, expectedAnswer)) return true;
  if (verifyComplexAnswer(userAnswer, expectedAnswer)) return true;
  if (verifyPhysicalQuantity(userAnswer, expectedAnswer)) return true;
  return false;
}
