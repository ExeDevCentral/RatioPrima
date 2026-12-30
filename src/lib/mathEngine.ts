import { evaluate, simplify } from 'mathjs';
import type { Scene3DKind } from '../components/labs/scene3dConfig.ts';
import {
  TOPIC_EXERCISE_BLUEPRINTS,
  type ExerciseAuditResult,
  type ExerciseDifficulty,
  type GeneratedExercise,
  type StepAuditFeedback
} from './aiExercise.ts';

export interface VerifiedExerciseRecord {
  exercise: GeneratedExercise;
  expectedAnswer: string;
  expectedSteps: string[];
  solutionLatex: string;
  lessonTakeaway: string;
  acceptedAnswers?: string[];
  stepExplanations?: string[];
  nextChallengeTip?: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function signedTerm(coeff: number, variable = ''): string {
  if (coeff === 0) return '';
  if (coeff > 0) return ` + ${coeff === 1 && variable ? '' : coeff}${variable}`;
  return ` - ${Math.abs(coeff) === 1 && variable ? '' : Math.abs(coeff)}${variable}`;
}

function formatLinear(a: number, b: number, variable = 'x'): string {
  const lead = a === 1 ? variable : a === -1 ? `-${variable}` : `${a}${variable}`;
  return `${lead}${signedTerm(b)}`;
}

/**
 * Normaliza entradas matemáticas escritas por estudiantes argentinos:
 * - coma decimal -> punto (preservando separadores de intervalos/pares)
 * - símbolos unicode (√, π, −, ·, ×, ², ³, ≤, ≥, ≠, ∞)
 * - funciones en español (sen -> sin, tg -> tan)
 * - prefijos simples como "x = 3" -> "3" (sin romper ecuaciones multi-término)
 */
export function normalizeMathInput(raw: string): string {
  if (typeof raw !== 'string') return '';
  let s = raw.trim();
  if (!s) return '';

  // Normalizar signos y símbolos unicode
  s = s
    .replace(/[−–—]/g, '-')
    .replace(/[·×⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/∞/g, 'Infinity')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁻¹/g, '^-1')
    .replace(/⁻²/g, '^-2')
    .replace(/\bsen\b/gi, 'sin')
    .replace(/\btg\b/gi, 'tan');

  // Reemplazar √(expr), √12.5, √x por sqrt(...)
  s = s
    .replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√\s*(\d+(?:[.,]\d+)?)/g, 'sqrt($1)')
    .replace(/√\s*([a-zA-Z])/g, 'sqrt($1)');

  // Quitar prefijo simple "x = ..." o "S = ..." o "x ∈ ..." cuando no es una ecuación ni desigualdad
  const assignMatch = s.match(/^[a-zA-Zα-ωΑ-Ω]\s*(?:=|∈|in)\s*(.+)$/);
  if (assignMatch) {
    const rhs = assignMatch[1].trim();
    if (rhs && !/[<>]=?|=(?!=)/.test(rhs)) {
      s = rhs;
    }
  }

  // Detectar si es intervalo / par ordenado / conjunto
  const isContainer =
    (/^[\[(].*[\])]$/.test(s) && (s.includes(';') || s.includes(','))) ||
    (/^\{.*\}$/.test(s) && (s.includes(';') || s.includes(',')));

  if (isContainer) {
    // Si usa ';', las comas entre dígitos son decimales
    if (s.includes(';')) {
      s = s.replace(/(\d),(\d)/g, '$1.$2');
    } else {
      // Si no usa ';', distinguir coma separadora de coma decimal:
      // ej. "(2, -1)" o "[-1, 5]" -> convertir coma separadora a ';'
      const inner = s.slice(1, -1);
      const parts = inner.split(',');
      if (parts.length === 2) {
        s = `${s[0]}${parts[0].trim()}; ${parts[1].trim()}${s[s.length - 1]}`;
      }
    }
  } else {
    // Fuera de contenedores, coma entre dígitos es decimal (0,5 -> 0.5)
    s = s.replace(/(\d),(\d)/g, '$1.$2');
  }

  // Quitar símbolo de grados al final si es un número en grados (ej. "60°" -> "60")
  s = s.replace(/(\d)\s*°\b/g, '$1').replace(/(\d)\s*°$/g, '$1');

  // Colapsar espacios múltiples
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function toMathJsExpr(expr: string): string {
  let e = expr.trim();
  // Multiplicación implícita antes de sqrt, pi, sin, cos, tan, paréntesis
  e = e
    .replace(/(\d)\s*(sqrt|pi|sin|cos|tan)\b/gi, '$1*$2')
    .replace(/(\))\s*(sqrt|pi|sin|cos|tan|\()/gi, '$1*$2')
    .replace(/(\d)\s*([a-zA-Z])\b/g, '$1*$2')
    .replace(/(\d)\s*\(/g, '$1*(')
    .replace(/\)\s*(\d|[a-zA-Z])/g, ')*$1')
    .replace(/\bpi\s*([a-zA-Z])/g, 'pi*$1');
  return e;
}

function isInfinityToken(s: string): number | null {
  const clean = s.replace(/\s+/g, '').toLowerCase();
  if (clean === 'infinity' || clean === '+infinity' || clean === '+inf' || clean === 'inf') return 1;
  if (clean === '-infinity' || clean === '-inf') return -1;
  return null;
}

function tryEvalNumeric(expr: string): number | null {
  const inf = isInfinityToken(expr);
  if (inf !== null) return inf * Infinity;
  try {
    const val = evaluate(toMathJsExpr(expr));
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (val && typeof val === 'object' && 're' in val && 'im' in val) {
      const c = val as { re: number; im: number };
      if (Math.abs(c.im) < 1e-9 && Number.isFinite(c.re)) return c.re;
    }
    return null;
  } catch {
    return null;
  }
}

function areAlgebraicExpressionsEquivalent(a: string, b: string): boolean {
  const exprA = toMathJsExpr(a);
  const exprB = toMathJsExpr(b);

  // 1. Evaluación numérica directa
  const numA = tryEvalNumeric(a);
  const numB = tryEvalNumeric(b);
  if (numA !== null && numB !== null) {
    if (!Number.isFinite(numA) || !Number.isFinite(numB)) {
      return numA === numB;
    }
    return Math.abs(numA - numB) <= 1e-6 * Math.max(1, Math.abs(numA), Math.abs(numB));
  }

  // 2. Simplificación simbólica con mathjs
  try {
    const diff = simplify(`(${exprA}) - (${exprB})`).toString().replace(/\s+/g, '');
    if (diff === '0' || diff === '-0') return true;
  } catch {
    // Continuar con evaluación en puntos de prueba
  }

  // 3. Verificación numérica en puntos de prueba (para polinomios factorizados vs desarrollados)
  const vars = Array.from(new Set([...exprA.matchAll(/\b([a-zA-Z])\b/g), ...exprB.matchAll(/\b([a-zA-Z])\b/g)].map((m) => m[1])))
    .filter((v) => !['e', 'i'].includes(v));

  if (vars.length > 0 && vars.length <= 3) {
    const testSets = [
      [1.7, 2.3, -1.1],
      [-2.4, 0.9, 3.1],
      [4.2, -1.5, 2.7]
    ];
    let matchedAll = true;
    for (const point of testSets) {
      const scope: Record<string, number> = {};
      vars.forEach((v, idx) => {
        scope[v] = point[idx];
      });
      try {
        const va = evaluate(exprA, scope);
        const vb = evaluate(exprB, scope);
        if (typeof va !== 'number' || typeof vb !== 'number' || !Number.isFinite(va) || !Number.isFinite(vb)) {
          matchedAll = false;
          break;
        }
        if (Math.abs(va - vb) > 1e-5 * Math.max(1, Math.abs(va), Math.abs(vb))) {
          matchedAll = false;
          break;
        }
      } catch {
        matchedAll = false;
        break;
      }
    }
    if (matchedAll) return true;
  }

  return false;
}

function parseBracketPair(s: string): { left: string; right: string; parts: string[] } | null {
  const m = s.match(/^([\[(])(.*)([\])])$/);
  if (!m) return null;
  const [, left, inner, right] = m;
  const sep = inner.includes(';') ? ';' : ',';
  if (!inner.includes(sep)) return null;
  const parts = inner.split(sep).map((p) => p.trim());
  if (parts.length < 2 || parts.some((p) => !p)) return null;
  return { left, right, parts };
}

function parseSetElements(s: string): string[] | null {
  const trimmed = s.trim();
  if (/^\{.*\}$/.test(trimmed)) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    const sep = inner.includes(';') ? ';' : ',';
    return inner.split(sep).map((p) => p.trim()).filter(Boolean);
  }
  // También aceptar "r1; r2" o "r1 y r2" sin llaves cuando se compara con un conjunto
  if (trimmed.includes(';') && !/^[\[(]/.test(trimmed)) {
    return trimmed.split(';').map((p) => p.trim()).filter(Boolean);
  }
  if (/\s+y\s+/i.test(trimmed)) {
    return trimmed.split(/\s+y\s+/i).map((p) => p.trim()).filter(Boolean);
  }
  return null;
}

function parseSimpleInequality(s: string): { variable: string; op: '<' | '<=' | '>' | '>='; value: string } | null {
  const m1 = s.match(/^([a-zA-Z])\s*(<=|>=|<|>)\s*(.+)$/);
  if (m1) {
    return { variable: m1[1], op: m1[2] as '<' | '<=' | '>' | '>=', value: m1[3].trim() };
  }
  const m2 = s.match(/^(.+?)\s*(<=|>=|<|>)\s*([a-zA-Z])$/);
  if (m2) {
    const flip: Record<string, '<' | '<=' | '>' | '>='> = { '<': '>', '<=': '>=', '>': '<', '>=': '<=' };
    return { variable: m2[3], op: flip[m2[2]], value: m2[1].trim() };
  }
  return null;
}

function parseCompoundInequality(s: string): { left: string; op1: string; mid: string; op2: string; right: string } | null {
  const m = s.match(/^(.+?)\s*(<=|<)\s*(.+?)\s*(<=|<)\s*(.+)$/);
  if (!m) return null;
  return { left: m[1].trim(), op1: m[2], mid: m[3].trim(), op2: m[4], right: m[5].trim() };
}

function normalizeSymbolicLabel(s: string): string {
  return s
    .replace(/ℕ₀/g, 'N0')
    .replace(/ℕ/g, 'N')
    .replace(/ℤ/g, 'Z')
    .replace(/ℚ/g, 'Q')
    .replace(/𝕀/g, 'I')
    .replace(/ℝ/g, 'R')
    .replace(/∅/g, 'vacio')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

/**
 * Compara dos respuestas matemáticas aceptando equivalencias de formato,
 * decimales/fracciones, raíces, intervalos, pares ordenados, conjuntos,
 * desigualdades y ecuaciones algebraicas.
 */
export function areMathAnswersEquivalent(userInput: string, expected: string): boolean {
  const u = normalizeMathInput(userInput);
  const e = normalizeMathInput(expected);
  if (!u || !e) return false;

  // 1. Coincidencia textual normalizada directa
  if (normalizeSymbolicLabel(u) === normalizeSymbolicLabel(e)) return true;

  // 2. Unión de intervalos (ej. "(-∞; -2] ∪ [2; +∞)")
  if (u.includes('∪') || e.includes('∪')) {
    const uParts = u.split(/∪|\s+U\s+/).map((p) => p.trim()).filter(Boolean);
    const eParts = e.split(/∪|\s+U\s+/).map((p) => p.trim()).filter(Boolean);
    if (uParts.length === eParts.length && uParts.length >= 2) {
      return uParts.every((up, i) => areMathAnswersEquivalent(up, eParts[i]));
    }
  }

  // 3. Intervalos y pares ordenados: "[a; b]", "(a; b)", "[a; b)", etc.
  const uPair = parseBracketPair(u);
  const ePair = parseBracketPair(e);
  if (uPair && ePair) {
    if (uPair.left !== ePair.left || uPair.right !== ePair.right) return false;
    if (uPair.parts.length !== ePair.parts.length) return false;
    return uPair.parts.every((part, idx) => areMathAnswersEquivalent(part, ePair.parts[idx]));
  }

  // 4. Conjuntos de soluciones (orden independiente): "{-2; 5}" == "{5, -2}" == "5; -2"
  const eSet = parseSetElements(e);
  if (eSet && /^\{.*\}$/.test(e)) {
    const uSet = parseSetElements(u);
    if (uSet && uSet.length === eSet.length) {
      const used = new Set<number>();
      for (const item of eSet) {
        const matchIdx = uSet.findIndex((candidate, idx) => !used.has(idx) && areMathAnswersEquivalent(candidate, item));
        if (matchIdx === -1) return false;
        used.add(matchIdx);
      }
      return true;
    }
  }

  // 5. Doble desigualdad: "-3 <= x - 2 <= 3"
  const uComp = parseCompoundInequality(u);
  const eComp = parseCompoundInequality(e);
  if (uComp && eComp) {
    return (
      uComp.op1 === eComp.op1 &&
      uComp.op2 === eComp.op2 &&
      areMathAnswersEquivalent(uComp.left, eComp.left) &&
      areMathAnswersEquivalent(uComp.mid, eComp.mid) &&
      areMathAnswersEquivalent(uComp.right, eComp.right)
    );
  }

  // 6. Desigualdad simple: "x <= 4" == "4 >= x"
  const uIneq = parseSimpleInequality(u);
  const eIneq = parseSimpleInequality(e);
  if (uIneq && eIneq) {
    return (
      uIneq.variable.toLowerCase() === eIneq.variable.toLowerCase() &&
      uIneq.op === eIneq.op &&
      areMathAnswersEquivalent(uIneq.value, eIneq.value)
    );
  }

  // 7. Ecuaciones completas: "2x + 4 = 10" == "2*x = 6" (misma ecuación equivalente o ambos lados iguales)
  if (u.includes('=') && e.includes('=')) {
    const [uL, uR] = u.split('=').map((p) => p.trim());
    const [eL, eR] = e.split('=').map((p) => p.trim());
    if (uL && uR && eL && eR) {
      if (
        (areAlgebraicExpressionsEquivalent(uL, eL) && areAlgebraicExpressionsEquivalent(uR, eR)) ||
        (areAlgebraicExpressionsEquivalent(uL, eR) && areAlgebraicExpressionsEquivalent(uR, eL))
      ) {
        return true;
      }
      // También aceptar si (uL - uR) == (eL - eR) o -(eL - eR)
      if (
        areAlgebraicExpressionsEquivalent(`(${uL}) - (${uR})`, `(${eL}) - (${eR})`) ||
        areAlgebraicExpressionsEquivalent(`(${uL}) - (${uR})`, `(${eR}) - (${eL})`)
      ) {
        return true;
      }
    }
    return false;
  }

  // 8. Expresiones numéricas o algebraicas con mathjs
  return areAlgebraicExpressionsEquivalent(u, e);
}

// ---------------------------------------------------------------------------
// Generador determinista verificado (9 temas × 3 dificultades = 27 plantillas)
// ---------------------------------------------------------------------------

function makeExercise(
  topicKey: Scene3DKind,
  difficulty: ExerciseDifficulty,
  data: Omit<GeneratedExercise, 'id' | 'topicKey' | 'topicTitle' | 'difficulty' | 'createdBy'>
): GeneratedExercise {
  const bp = TOPIC_EXERCISE_BLUEPRINTS[topicKey];
  return {
    id: `eng-${topicKey}-${difficulty}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    topicKey,
    topicTitle: `${bp.label} (${bp.pages})`,
    difficulty,
    ...data,
    createdBy: 'engine'
  };
}

function buildVerifiedOnce(topicKey: Scene3DKind, difficulty: ExerciseDifficulty): VerifiedExerciseRecord {
  switch (topicKey) {
    case 'sets3d': {
      if (difficulty === 'facil') {
        const a = randInt(-9, -1);
        const b = randInt(2, 11);
        const diff = a - b;
        const dist = Math.abs(diff);
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Calculá la distancia en la recta real entre los puntos ${a} y ${b}.`,
            formulaLatex: `d(${a}, ${b}) = |${a} - ${b}|`,
            steps: [
              {
                label: '1. Calculá la resta adentro de las barras usando los dos números',
                placeholder: 'un número entero con su signo',
                hint: `Si estás en ${a} y restás ${b}, te movés ${b} lugares hacia la izquierda.`
              },
              {
                label: '2. Aplicá el valor absoluto (quitá el signo negativo)',
                placeholder: 'un número positivo',
                hint: 'La distancia siempre es cero o positiva.'
              }
            ],
            finalLabel: 'Distancia final',
            finalPlaceholder: 'ej: un número positivo'
          }),
          expectedSteps: [String(diff), String(dist)],
          expectedAnswer: String(dist),
          solutionLatex: `|${a} - ${b}| = |${diff}| = ${dist}`,
          lessonTakeaway: 'La distancia entre dos números reales es |a - b| y siempre resulta positiva o cero.',
          stepExplanations: [
            `Restamos los dos números del enunciado: ${a} - ${b} = ${diff}.`,
            `El valor absoluto convierte ${diff} en positivo: |${diff}| = ${dist}.`
          ],
          nextChallengeTip: 'Probá ahora en dificultad Medio para pasar decimales exactos a fracción irreducible.'
        };
      }
      if (difficulty === 'medio') {
        const candidates = [
          { dec: '0,75', num: 75, den: 100 },
          { dec: '1,25', num: 125, den: 100 },
          { dec: '0,4', num: 4, den: 10 },
          { dec: '1,6', num: 16, den: 10 },
          { dec: '0,35', num: 35, den: 100 },
          { dec: '2,5', num: 25, den: 10 },
          { dec: '0,85', num: 85, den: 100 }
        ];
        const chosen = pick(candidates);
        const g = gcd(chosen.num, chosen.den);
        const p = chosen.num / g;
        const q = chosen.den / g;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Expresá el número decimal exacto ${chosen.dec} como una fracción irreducible.`,
            formulaLatex: `${chosen.dec.replace(',', '{,}')} = \\frac{?}{?}`,
            steps: [
              {
                label: '1. Escribí primero la fracción decimal con denominador 10 o 100',
                placeholder: 'numerador/denominador',
                hint: `Contá cuántos lugares hay después de la coma en ${chosen.dec}.`
              },
              {
                label: '2. Simplificá dividiendo arriba y abajo por el máximo común divisor',
                placeholder: 'fracción simplificada',
                hint: `Tanto ${chosen.num} como ${chosen.den} se pueden dividir por ${g}.`
              }
            ],
            finalLabel: 'Fracción irreducible',
            finalPlaceholder: 'ej: numerador/denominador'
          }),
          expectedSteps: [`${chosen.num}/${chosen.den}`, `${p}/${q}`],
          expectedAnswer: `${p}/${q}`,
          solutionLatex: `${chosen.dec.replace(',', '{,}')} = \\frac{${chosen.num}}{${chosen.den}} = \\frac{${p}}{${q}}`,
          lessonTakeaway: 'Todo decimal exacto se escribe sobre una potencia de 10 y luego se simplifica por el MCD.',
          stepExplanations: [
            `Pasamos ${chosen.dec} a fracción decimal: ${chosen.num}/${chosen.den}.`,
            `Dividimos numerador y denominador por ${g} y obtenemos ${p}/${q}.`
          ],
          nextChallengeTip: 'Subí a Examen para practicar inecuaciones con valor absoluto e intervalos.'
        };
      }
      // examen
      const c = pick([-4, -3, -2, 1, 2, 3, 4]);
      const r = randInt(2, 6);
      const lo = c - r;
      const hi = c + r;
      const inside = c >= 0 ? `x - ${c}` : `x + ${Math.abs(c)}`;
      const opWord = c >= 0 ? `sumando ${c}` : `restando ${Math.abs(c)}`;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Hallá el intervalo solución de la desigualdad con módulo |${inside}| ≤ ${r}.`,
          formulaLatex: `|${inside}| \\le ${r}`,
          steps: [
            {
              label: '1. Desarmá el módulo escribiendo la doble desigualdad',
              placeholder: 'límite <= expresión <= límite',
              hint: `Un módulo menor o igual a ${r} encierra lo de adentro entre -${r} y ${r}.`
            },
            {
              label: `2. Despejá x ${opWord} en los tres lados`,
              placeholder: 'número <= x <= número',
              hint: `Hacé la misma cuenta (${opWord}) a la izquierda, al medio y a la derecha.`
            }
          ],
          finalLabel: 'Intervalo solución',
          finalPlaceholder: '[desde; hasta]'
        }),
        expectedSteps: [`-${r} <= ${inside} <= ${r}`, `${lo} <= x <= ${hi}`],
        expectedAnswer: `[${lo}; ${hi}]`,
        solutionLatex: `-${r} \\le ${inside} \\le ${r} \\implies ${lo} \\le x \\le ${hi} \\implies x \\in [${lo}; ${hi}]`,
        lessonTakeaway: 'La desigualdad |u| ≤ r equivale a -r ≤ u ≤ r y produce un intervalo cerrado con corchetes.',
        stepExplanations: [
          `Al quitar las barras queda -${r} <= ${inside} <= ${r}.`,
          `Despejamos x ${opWord} en los tres lados: ${lo} <= x <= ${hi}, es decir [${lo}; ${hi}].`
        ],
        nextChallengeTip: 'Recordá que con < o > estricto van paréntesis en lugar de corchetes.'
      };
    }

    case 'powers3d': {
      if (difficulty === 'facil') {
        const base = pick([2, 3, 5]);
        const m = randInt(3, 5);
        const n = randInt(2, 4);
        const targetExp = base === 5 ? randInt(2, 3) : randInt(2, 4);
        const k = m + n - targetExp;
        const result = Math.pow(base, targetExp);
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Aplicá propiedades de potencias de igual base para calcular (${base}^${m} · ${base}^${n}) / ${base}^${k}.`,
            formulaLatex: `\\frac{${base}^{${m}} \\cdot ${base}^{${n}}}{${base}^{${k}}}`,
            steps: [
              {
                label: '1. Calculá el exponente final sumando y restando exponentes',
                placeholder: 'número del exponente',
                hint: `En el producto se suman (${m} + ${n}) y en el cociente se resta ${k}.`
              },
              {
                label: `2. Escribí el valor numérico de ${base} elevado a ese exponente`,
                placeholder: 'resultado entero',
                hint: `Multiplicá ${base} por sí mismo ${targetExp} veces.`
              }
            ],
            finalLabel: 'Resultado final',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [String(targetExp), String(result)],
          expectedAnswer: String(result),
          solutionLatex: `${base}^{${m}+${n}-${k}} = ${base}^{${targetExp}} = ${result}`,
          lessonTakeaway: 'Con igual base, multiplicar suma exponentes y dividir los resta.',
          stepExplanations: [
            `Combinamos los exponentes: ${m} + ${n} - ${k} = ${targetExp}.`,
            `Calculamos la potencia final: ${base}^${targetExp} = ${result}.`
          ],
          nextChallengeTip: 'Probá Medio para sumar radicales extrayendo factores.'
        };
      }
      if (difficulty === 'medio') {
        const p = pick([2, 3, 5]);
        const a = randInt(2, 4);
        const b = randInt(2, 5);
        const rad1 = a * a * p;
        const rad2 = b * b * p;
        const sum = a + b;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Simplificá y sumá los radicales √${rad1} + √${rad2} extrayendo factores.`,
            formulaLatex: `\\sqrt{${rad1}} + \\sqrt{${rad2}}`,
            steps: [
              {
                label: `1. Extraé factores de √${rad1}`,
                placeholder: 'ej: coeficiente*√radicando',
                hint: `Escribí ${rad1} como ${a * a} · ${p} y sacá √${a * a} afuera.`
              },
              {
                label: `2. Extraé factores de √${rad2}`,
                placeholder: 'ej: coeficiente*√radicando',
                hint: `Escribí ${rad2} como ${b * b} · ${p} y sacá √${b * b} afuera.`
              }
            ],
            finalLabel: 'Suma simplificada',
            finalPlaceholder: 'ej: número*√número'
          }),
          expectedSteps: [`${a}*sqrt(${p})`, `${b}*sqrt(${p})`],
          expectedAnswer: `${sum}*sqrt(${p})`,
          solutionLatex: `\\sqrt{${a * a}\\cdot ${p}} + \\sqrt{${b * b}\\cdot ${p}} = ${a}\\sqrt{${p}} + ${b}\\sqrt{${p}} = ${sum}\\sqrt{${p}}`,
          lessonTakeaway: 'Solo se pueden sumar radicales semejantes (mismo índice y mismo radicando) sumando sus coeficientes.',
          stepExplanations: [
            `Factorizamos ${rad1} = ${a * a}·${p}, entonces √${rad1} = ${a}√${p}.`,
            `Factorizamos ${rad2} = ${b * b}·${p}, entonces √${rad2} = ${b}√${p}. Al sumar queda ${sum}√${p}.`
          ],
          nextChallengeTip: 'En Examen vas a practicar racionalización de denominadores.'
        };
      }
      // examen: racionalización k / √p
      const p = pick([2, 3, 5, 7]);
      const mult = randInt(2, 5);
      const k = p * mult;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Racionalizá el denominador y simplificá la expresión ${k} / √${p}.`,
          formulaLatex: `\\frac{${k}}{\\sqrt{${p}}}`,
          steps: [
            {
              label: `1. Multiplicá numerador y denominador por √${p}`,
              placeholder: 'fracción con raíz arriba',
              hint: `En el denominador queda √${p} · √${p} = ${p}.`
            },
            {
              label: `2. Simplificá el cociente numérico ${k} / ${p}`,
              placeholder: 'número entero',
              hint: `Dividí ${k} por ${p}.`
            }
          ],
          finalLabel: 'Expresión racionalizada',
          finalPlaceholder: 'ej: número*√número'
        }),
        expectedSteps: [`${k}*sqrt(${p})/${p}`, String(mult)],
        expectedAnswer: `${mult}*sqrt(${p})`,
        solutionLatex: `\\frac{${k}}{\\sqrt{${p}}} \\cdot \\frac{\\sqrt{${p}}}{\\sqrt{${p}}} = \\frac{${k}\\sqrt{${p}}}{${p}} = ${mult}\\sqrt{${p}}`,
        lessonTakeaway: 'Para racionalizar una raíz cuadrada en el denominador se multiplica arriba y abajo por esa misma raíz.',
        stepExplanations: [
          `Multiplicamos arriba y abajo por √${p} y obtenemos (${k}√${p})/${p}.`,
          `Simplificamos ${k}/${p} = ${mult}, quedando ${mult}√${p}.`
        ],
        nextChallengeTip: 'Verificá siempre si la fracción numérica final se puede simplificar.'
      };
    }

    case 'righttriangle3d': {
      if (difficulty === 'facil') {
        const triples = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [9, 12, 15],
          [8, 15, 17]
        ];
        const [a, b, c] = pick(triples);
        const sqSum = a * a + b * b;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Un triángulo rectángulo tiene catetos de ${a} cm y ${b} cm. Calculá la longitud de la hipotenusa.`,
            formulaLatex: `h = \\sqrt{${a}^2 + ${b}^2}`,
            steps: [
              {
                label: '1. Sumá los cuadrados de ambos catetos',
                placeholder: 'resultado de a² + b²',
                hint: `Calculá ${a}² = ${a * a} y ${b}² = ${b * b}, luego sumalos.`
              },
              {
                label: '2. Aplicá la raíz cuadrada a esa suma',
                placeholder: 'longitud de la hipotenusa',
                hint: `Buscá qué número al cuadrado da ${sqSum}.`
              }
            ],
            finalLabel: 'Hipotenusa (en cm)',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [String(sqSum), String(c)],
          expectedAnswer: String(c),
          solutionLatex: `h = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${sqSum}} = ${c}`,
          lessonTakeaway: 'En todo triángulo rectángulo, el cuadrado de la hipotenusa iguala la suma de los cuadrados de los catetos.',
          stepExplanations: [
            `Elevamos y sumamos: ${a}² + ${b}² = ${a * a} + ${b * b} = ${sqSum}.`,
            `Sacamos la raíz cuadrada: √${sqSum} = ${c}.`
          ],
          nextChallengeTip: 'En Medio vas a usar razones trigonométricas con ángulos notables.'
        };
      }
      if (difficulty === 'medio') {
        const hyp = pick([6, 8, 10, 12, 14, 16, 20]);
        const useSin30 = Math.random() < 0.5;
        const side = hyp / 2;
        const ratioName = useSin30 ? 'sen(30°)' : 'cos(60°)';
        const sideName = useSin30 ? 'cateto opuesto al ángulo de 30°' : 'cateto adyacente al ángulo de 60°';
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `En un triángulo rectángulo de hipotenusa ${hyp}, calculá el ${sideName} usando ${ratioName} = 1/2.`,
            formulaLatex: useSin30
              ? `\\operatorname{sen}(30^\\circ) = \\frac{x}{${hyp}}`
              : `\\cos(60^\\circ) = \\frac{x}{${hyp}}`,
            steps: [
              {
                label: '1. Escribí el despeje multiplicando la hipotenusa por 1/2',
                placeholder: 'cuenta para hallar x',
                hint: `Como ${ratioName} = 1/2, pasá ${hyp} multiplicando.`
              },
              {
                label: '2. Calculá el resultado final del cateto',
                placeholder: 'valor numérico',
                hint: `Dividí ${hyp} por 2.`
              }
            ],
            finalLabel: 'Longitud del cateto',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [`${hyp}*1/2`, String(side)],
          expectedAnswer: String(side),
          solutionLatex: `x = ${hyp} \\cdot \\frac{1}{2} = ${side}`,
          lessonTakeaway: 'Tanto sen(30°) como cos(60°) valen exactamente 1/2.',
          stepExplanations: [
            `Despejamos multiplicando: x = ${hyp} · (1/2).`,
            `La mitad de ${hyp} es ${side}.`
          ],
          nextChallengeTip: 'En Examen combinamos Pitágoras con fracciones trigonométricas.'
        };
      }
      // examen
      const triples = [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17]
      ];
      const [a, b, c] = pick(triples);
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `En un triángulo rectángulo, la hipotenusa mide ${c} y el cateto adyacente al ángulo α mide ${b}. Calculá el cateto opuesto y luego sen(α) como fracción.`,
          formulaLatex: `\\operatorname{sen}(\\alpha) = \\frac{\\text{opuesto}}{${c}}`,
          steps: [
            {
              label: '1. Calculá el cateto opuesto despejando de Pitágoras',
              placeholder: 'longitud del cateto opuesto',
              hint: `Calculá √(${c}² - ${b}²).`
            },
            {
              label: '2. Escribí la razón sen(α) = opuesto / hipotenusa',
              placeholder: 'fracción a/c',
              hint: `Dividí el cateto opuesto por la hipotenusa ${c}.`
            }
          ],
          finalLabel: 'Valor de sen(α)',
          finalPlaceholder: 'fracción irreducible'
        }),
        expectedSteps: [String(a), `${a}/${c}`],
        expectedAnswer: `${a}/${c}`,
        solutionLatex: `\\text{op} = \\sqrt{${c}^2 - ${b}^2} = ${a} \\implies \\operatorname{sen}(\\alpha) = \\frac{${a}}{${c}}`,
        lessonTakeaway: 'Cuando falta un cateto, Pitágoras resta cuadrados (h² - c²), y luego sen(α) = opuesto / hipotenusa.',
        stepExplanations: [
          `Usamos Pitágoras: √(${c}² - ${b}²) = √(${c * c - b * b}) = ${a}.`,
          `Armamos el seno: sen(α) = ${a}/${c}.`
        ],
        nextChallengeTip: 'Probá verificar que sen²(α) + cos²(α) = 1.'
      };
    }

    case 'helix3d': {
      if (difficulty === 'facil') {
        const angles = [
          { deg: 30, p: 1, q: 6 },
          { deg: 45, p: 1, q: 4 },
          { deg: 60, p: 1, q: 3 },
          { deg: 90, p: 1, q: 2 },
          { deg: 120, p: 2, q: 3 },
          { deg: 135, p: 3, q: 4 },
          { deg: 150, p: 5, q: 6 }
        ];
        const ang = pick(angles);
        const radStr = ang.p === 1 ? `pi/${ang.q}` : `${ang.p}*pi/${ang.q}`;
        const radLatex = ang.p === 1 ? `\\frac{\\pi}{${ang.q}}` : `\\frac{${ang.p}\\pi}{${ang.q}}`;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Convertí el ángulo de ${ang.deg}° a radianes expresando el resultado en función de π.`,
            formulaLatex: `${ang.deg}^\\circ \\cdot \\frac{\\pi}{180^\\circ}`,
            steps: [
              {
                label: `1. Simplificá la fracción ${ang.deg}/180`,
                placeholder: 'fracción simplificada',
                hint: `Dividí ${ang.deg} y 180 por su máximo común divisor (${gcd(ang.deg, 180)}).`
              },
              {
                label: '2. Multiplicá esa fracción por π',
                placeholder: 'ej: pi/3 o 2*pi/3',
                hint: 'Agregá π en el numerador.'
              }
            ],
            finalLabel: 'Ángulo en radianes',
            finalPlaceholder: 'ej: pi/4'
          }),
          expectedSteps: [`${ang.p}/${ang.q}`, radStr],
          expectedAnswer: radStr,
          solutionLatex: `${ang.deg}^\\circ = \\frac{${ang.deg}}{180}\\pi = ${radLatex}`,
          lessonTakeaway: 'Para pasar de grados a radianes multiplicamos por π/180° y simplificamos la fracción.',
          stepExplanations: [
            `Simplificamos ${ang.deg}/180 dividiendo por ${gcd(ang.deg, 180)}: queda ${ang.p}/${ang.q}.`,
            `Multiplicamos por π y resulta ${radStr.replace('*', '')}.`
          ],
          nextChallengeTip: 'Ahora intentá el camino inverso en Medio (radianes a grados).'
        };
      }
      if (difficulty === 'medio') {
        const angles = [
          { deg: 30, p: 1, q: 6 },
          { deg: 45, p: 1, q: 4 },
          { deg: 60, p: 1, q: 3 },
          { deg: 120, p: 2, q: 3 },
          { deg: 135, p: 3, q: 4 },
          { deg: 150, p: 5, q: 6 },
          { deg: 240, p: 4, q: 3 }
        ];
        const ang = pick(angles);
        const radLatex = ang.p === 1 ? `\\frac{\\pi}{${ang.q}}` : `\\frac{${ang.p}\\pi}{${ang.q}}`;
        const radText = ang.p === 1 ? `π/${ang.q}` : `${ang.p}π/${ang.q}`;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Convertí el ángulo de ${radText} radianes al sistema sexagesimal (en grados).`,
            formulaLatex: `${radLatex} \\cdot \\frac{180^\\circ}{\\pi}`,
            steps: [
              {
                label: '1. Reemplazá π por 180° y escribí la cuenta',
                placeholder: 'multiplicación y división con 180',
                hint: `Al cancelar π queda ${ang.p} · 180 / ${ang.q}.`
              },
              {
                label: '2. Calculá el resultado en grados',
                placeholder: 'número en grados',
                hint: `Primero podés hacer 180 / ${ang.q} = ${180 / ang.q} y luego multiplicar por ${ang.p}.`
              }
            ],
            finalLabel: 'Ángulo en grados',
            finalPlaceholder: 'ej: 120'
          }),
          expectedSteps: [`${ang.p}*180/${ang.q}`, String(ang.deg)],
          expectedAnswer: String(ang.deg),
          solutionLatex: `${radLatex} = \\frac{${ang.p} \\cdot 180^\\circ}{${ang.q}} = ${ang.deg}^\\circ`,
          lessonTakeaway: 'Como π radianes equivalen a 180°, reemplazar π por 180° convierte directo a grados.',
          stepExplanations: [
            `Sustituimos π por 180°: (${ang.p} · 180) / ${ang.q}.`,
            `Calculamos: ${ang.p} · ${180 / ang.q} = ${ang.deg}°. `
          ],
          nextChallengeTip: 'En Examen aplicamos la identidad pitagórica sen²α + cos²α = 1.'
        };
      }
      // examen
      const triples = [
        [3, 4, 5],
        [4, 3, 5],
        [5, 12, 13],
        [12, 5, 13]
      ];
      const [sNum, cNum, den] = pick(triples);
      const cosSqNum = den * den - sNum * sNum;
      const denSq = den * den;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Sabiendo que α está en el Primer Cuadrante y que sen(α) = ${sNum}/${den}, hallá el valor exacto de cos(α) usando la identidad pitagórica.`,
          formulaLatex: `\\operatorname{sen}^2(\\alpha) + \\cos^2(\\alpha) = 1`,
          steps: [
            {
              label: '1. Calculá cos²(α) = 1 - sen²(α)',
              placeholder: 'fracción para cos²(α)',
              hint: `Calculá 1 - (${sNum}/${den})² = 1 - ${sNum * sNum}/${denSq}.`
            },
            {
              label: '2. Aplicá la raíz cuadrada positiva (Primer Cuadrante)',
              placeholder: 'fracción irreducible',
              hint: `Sacá raíz de ${cosSqNum} arriba y de ${denSq} abajo.`
            }
          ],
          finalLabel: 'Valor exacto de cos(α)',
          finalPlaceholder: 'fracción'
        }),
        expectedSteps: [`${cosSqNum}/${denSq}`, `${cNum}/${den}`],
        expectedAnswer: `${cNum}/${den}`,
        solutionLatex: `\\cos^2(\\alpha) = 1 - \\frac{${sNum * sNum}}{${denSq}} = \\frac{${cosSqNum}}{${denSq}} \\implies \\cos(\\alpha) = \\frac{${cNum}}{${den}}`,
        lessonTakeaway: 'De sen²α + cos²α = 1 despejamos cos(α) = ±√(1 - sen²α), eligiendo el signo según el cuadrante.',
        stepExplanations: [
          `Restamos: 1 - ${sNum * sNum}/${denSq} = ${cosSqNum}/${denSq}.`,
          `Como α está en el Primer Cuadrante, cos(α) > 0, así que cos(α) = √(${cosSqNum}/${denSq}) = ${cNum}/${den}.`
        ],
        nextChallengeTip: 'Recordá que en el Segundo Cuadrante cos(α) sería negativo.'
      };
    }

    case 'cube3d': {
      if (difficulty === 'facil') {
        const a = randInt(2, 4);
        const b = pick([-3, -2, 2, 3, 4]);
        const c = randInt(-5, 6);
        const v = pick([-2, 2, 3]);
        const quadTerm = a * v * v;
        const total = quadTerm + b * v + c;
        const exprText = `${a}x²${signedTerm(b, 'x')}${signedTerm(c)}`;
        const exprLatex = `${a}x^2${signedTerm(b, 'x')}${signedTerm(c)}`;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Calculá el valor numérico de la expresión P(x) = ${exprText} cuando x = ${v}.`,
            formulaLatex: `P(${v}) = ${exprLatex}`,
            steps: [
              {
                label: `1. Calculá primero el término cuadrático ${a}·(${v})²`,
                placeholder: 'número entero',
                hint: `Primero elevá (${v})² = ${v * v} y después multiplicá por ${a}.`
              },
              {
                label: '2. Sumá el resto de los términos para obtener P(x)',
                placeholder: 'valor numérico final',
                hint: `Hacé ${quadTerm} + (${b * v}) + (${c}).`
              }
            ],
            finalLabel: `Valor de P(${v})`,
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [String(quadTerm), String(total)],
          expectedAnswer: String(total),
          solutionLatex: `P(${v}) = ${a}(${v})^2${signedTerm(b, `(${v})`)}${signedTerm(c)} = ${total}`,
          lessonTakeaway: 'Al evaluar un polinomio, las potencias se resuelven antes que los productos y las sumas.',
          stepExplanations: [
            `Elevamos primero: (${v})² = ${v * v}, y luego ${a} · ${v * v} = ${quadTerm}.`,
            `Completamos la suma: ${quadTerm} + (${b * v}) + (${c}) = ${total}.`
          ],
          nextChallengeTip: 'En Medio practicamos el desarrollo del cuadrado de un binomio.'
        };
      }
      if (difficulty === 'medio') {
        const a = randInt(2, 6);
        const isPlus = Math.random() < 0.5;
        const sign = isPlus ? '+' : '-';
        const mid = isPlus ? 2 * a : -2 * a;
        const sq = a * a;
        const expanded = `x^2 ${isPlus ? '+' : '-'} ${2 * a}*x + ${sq}`;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Desarrollá el cuadrado del binomio (x ${sign} ${a})².`,
            formulaLatex: `(x ${sign} ${a})^2`,
            steps: [
              {
                label: '1. Calculá el doble producto 2 · x · segundo término',
                placeholder: 'término con x',
                hint: `No te olvides el factor 2: 2 · x · (${isPlus ? a : -a}).`
              },
              {
                label: '2. Calculá el cuadrado del segundo término',
                placeholder: 'número positivo',
                hint: `Elevá (${isPlus ? a : -a}) al cuadrado.`
              }
            ],
            finalLabel: 'Polinomio desarrollado',
            finalPlaceholder: 'ej: x^2 + ... + ...'
          }),
          expectedSteps: [`${mid}*x`, String(sq)],
          expectedAnswer: expanded,
          solutionLatex: `(x ${sign} ${a})^2 = x^2 ${sign} ${2 * a}x + ${sq}`,
          lessonTakeaway: 'El cuadrado de un binomio siempre tiene tres términos: x² ± 2ax + a² (nunca olvides el doble producto).',
          stepExplanations: [
            `El doble producto es 2 · x · (${isPlus ? a : -a}) = ${mid}x.`,
            `El cuadrado del segundo término es (${isPlus ? a : -a})² = ${sq}. Juntando todo: x² ${sign} ${2 * a}x + ${sq}.`
          ],
          nextChallengeTip: 'Subí a Examen para factorizar con factor común y diferencia de cuadrados.'
        };
      }
      // examen: factor común + diferencia de cuadrados k*x^2 - k*a^2
      const k = pick([2, 3, 4, 5]);
      const a = randInt(2, 5);
      const constant = k * a * a;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Factorizá por completo la expresión ${k}x² - ${constant}.`,
          formulaLatex: `${k}x^2 - ${constant}`,
          steps: [
            {
              label: `1. Sacá factor común ${k}`,
              placeholder: 'ej: k*(x^2 - número)',
              hint: `Dividí ambos términos por ${k}.`
            },
            {
              label: `2. Aplicá diferencia de cuadrados a x² - ${a * a}`,
              placeholder: '(x - número)(x + número)',
              hint: `Como ${a * a} = ${a}², usá (x - ${a})(x + ${a}).`
            }
          ],
          finalLabel: 'Expresión factorizada completa',
          finalPlaceholder: 'producto de factores'
        }),
        expectedSteps: [`${k}*(x^2 - ${a * a})`, `(x - ${a})*(x + ${a})`],
        expectedAnswer: `${k}*(x - ${a})*(x + ${a})`,
        solutionLatex: `${k}x^2 - ${constant} = ${k}(x^2 - ${a * a}) = ${k}(x - ${a})(x + ${a})`,
        lessonTakeaway: 'Siempre buscá primero factor común y luego revisá si quedó una diferencia de cuadrados a² - b² = (a - b)(a + b).',
        stepExplanations: [
          `Sacamos ${k} de factor común: ${k}(x² - ${a * a}).`,
          `Factorizamos x² - ${a * a} como (x - ${a})(x + ${a}), quedando ${k}(x - ${a})(x + ${a}).`
        ],
        nextChallengeTip: 'Comprobá desarrollando mentalmente tu factorización para ver si volvés al original.'
      };
    }

    case 'parabola3d': {
      if (difficulty === 'facil') {
        const a = randInt(2, 6);
        const sol = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const b = pick([-9, -7, -5, -3, 3, 4, 6, 8]);
        const c = a * sol + b;
        const rhs1 = c - b;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la ecuación lineal ${formatLinear(a, b)} = ${c}.`,
            formulaLatex: `${formatLinear(a, b)} = ${c}`,
            steps: [
              {
                label: '1. Pasá el término independiente al segundo miembro',
                placeholder: 'ej: ax = número',
                hint: `Hacé ${c} ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`} del lado derecho.`
              },
              {
                label: `2. Dividí por ${a} para despejar x`,
                placeholder: 'valor de x',
                hint: `Calculá ${rhs1} / ${a}.`
              }
            ],
            finalLabel: 'Valor de x',
            finalPlaceholder: 'ej: x = número'
          }),
          expectedSteps: [`${a}*x = ${rhs1}`, String(sol)],
          expectedAnswer: String(sol),
          solutionLatex: `${a}x = ${rhs1} \\implies x = \\frac{${rhs1}}{${a}} = ${sol}`,
          lessonTakeaway: 'Para despejar x, primero aislamos el término con x y al final dividimos por su coeficiente.',
          stepExplanations: [
            `Pasamos el término independiente: ${a}x = ${c} ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`} = ${rhs1}.`,
            `Dividimos por ${a}: x = ${rhs1} / ${a} = ${sol}.`
          ],
          nextChallengeTip: 'En Medio vas a resolver ecuaciones con paréntesis y distributiva.'
        };
      }
      if (difficulty === 'medio') {
        const a = randInt(3, 5);
        const b = randInt(1, a - 1);
        const p = pick([-3, -2, 2, 3, 4]);
        const sol = pick([-4, -3, -2, 2, 3, 4, 5]);
        const c = a * (sol + p) - b * sol;
        const coefDiff = a - b;
        const rhs = c - a * p;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la ecuación con paréntesis ${a}(x${signedTerm(p)}) = ${formatLinear(b, c)}.`,
            formulaLatex: `${a}(x${signedTerm(p)}) = ${formatLinear(b, c)}`,
            steps: [
              {
                label: `1. Aplicá propiedad distributiva en ${a}(x${signedTerm(p)})`,
                placeholder: 'expresión sin paréntesis',
                hint: `Multiplicá ${a} por x y también ${a} por (${p}).`
              },
              {
                label: '2. Agrupá las x a la izquierda y los números a la derecha',
                placeholder: 'ej: kx = número',
                hint: `Restá ${b}x a la izquierda y pasá ${a * p} a la derecha.`
              }
            ],
            finalLabel: 'Valor de x',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [`${a}*x + ${a * p}`, `${coefDiff}*x = ${rhs}`],
          expectedAnswer: String(sol),
          solutionLatex: `${formatLinear(a, a * p)} = ${formatLinear(b, c)} \\implies ${coefDiff}x = ${rhs} \\implies x = ${sol}`,
          lessonTakeaway: 'Primero eliminá paréntesis aplicando distributiva en todos los términos, luego agrupá las incógnitas.',
          stepExplanations: [
            `Distribuimos: ${a}·x + ${a}·(${p}) = ${formatLinear(a, a * p)}.`,
            `Agrupamos: (${a} - ${b})x = ${c} - (${a * p}) => ${coefDiff}x = ${rhs}, entonces x = ${sol}.`
          ],
          nextChallengeTip: 'Probá Examen para resolver ecuaciones cuadráticas con discriminante.'
        };
      }
      // examen: cuadrática con raíces enteras distintas
      const r1 = pick([-4, -3, -2, -1, 1, 2]);
      const r2 = r1 + pick([2, 3, 4, 5]);
      const b = -(r1 + r2);
      const c = r1 * r2;
      const delta = b * b - 4 * c;
      const quadLatex = `x^2${signedTerm(b, 'x')}${signedTerm(c)} = 0`;
      const quadText = `x²${signedTerm(b, 'x')}${signedTerm(c)} = 0`;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Hallá las dos soluciones reales de la ecuación cuadrática ${quadText}.`,
          formulaLatex: quadLatex,
          steps: [
            {
              label: '1. Calculá el discriminante Δ = b² - 4ac',
              placeholder: 'valor de Δ',
              hint: `Con a = 1, b = ${b} y c = ${c}, calculá (${b})² - 4·1·(${c}).`
            },
            {
              label: '2. Calculá la raíz cuadrada del discriminante √Δ',
              placeholder: 'número positivo',
              hint: `Buscá √${delta}.`
            }
          ],
          finalLabel: 'Conjunto solución {x₁; x₂}',
          finalPlaceholder: '{r1; r2}'
        }),
        expectedSteps: [String(delta), String(Math.round(Math.sqrt(delta)))],
        expectedAnswer: `{${r1}; ${r2}}`,
        solutionLatex: `\\Delta = (${b})^2 - 4(1)(${c}) = ${delta} \\implies x = \\frac{${-b} \\pm ${Math.round(Math.sqrt(delta))}}{2} \\implies S = \\{${r1}; ${r2}\\}`,
        lessonTakeaway: 'Si Δ = b² - 4ac > 0, la cuadrática tiene dos raíces reales dadas por (-b ± √Δ) / (2a).',
        stepExplanations: [
          `El discriminante es Δ = (${b})² - 4·1·(${c}) = ${b * b} - (${4 * c}) = ${delta}.`,
          `Como √${delta} = ${Math.round(Math.sqrt(delta))}, las soluciones son (${-b} - ${Math.round(Math.sqrt(delta))})/2 = ${r1} y (${-b} + ${Math.round(Math.sqrt(delta))})/2 = ${r2}.`
        ],
        nextChallengeTip: 'Verificá que la suma de raíces sea -b y el producto sea c.'
      };
    }

    case 'rational3d': {
      if (difficulty === 'facil') {
        const a = randInt(2, 5);
        const k = randInt(-3, 6);
        const b = pick([-8, -5, -3, 3, 4, 7]);
        const c = a * k + b;
        const rhs = c - b;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la inecuación lineal ${formatLinear(a, b)} ≤ ${c} y escribí el intervalo solución.`,
            formulaLatex: `${formatLinear(a, b)} \\le ${c}`,
            steps: [
              {
                label: '1. Pasá el término independiente al lado derecho',
                placeholder: 'ej: ax <= número',
                hint: `Hacé ${c} ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`}.`
              },
              {
                label: `2. Dividí por ${a} manteniendo el sentido de la desigualdad`,
                placeholder: 'x <= número',
                hint: `Como ${a} es positivo, el signo ≤ no cambia.`
              }
            ],
            finalLabel: 'Intervalo solución',
            finalPlaceholder: '(-∞; número]'
          }),
          expectedSteps: [`${a}*x <= ${rhs}`, `x <= ${k}`],
          expectedAnswer: `(-Infinity; ${k}]`,
          acceptedAnswers: [`x <= ${k}`, `(-∞; ${k}]`],
          solutionLatex: `${a}x \\le ${rhs} \\implies x \\le ${k} \\implies S = (-\\infty; ${k}]`,
          lessonTakeaway: 'Al dividir una inecuación por un número positivo el sentido de la desigualdad se mantiene.',
          stepExplanations: [
            `Aislamos el término con x: ${a}x <= ${rhs}.`,
            `Dividimos por ${a}: x <= ${k}, que en forma de intervalo es (-∞; ${k}].`
          ],
          nextChallengeTip: 'En Medio aparece el clásico truco de dividir por un número negativo.'
        };
      }
      if (difficulty === 'medio') {
        const a = randInt(2, 5);
        const k = randInt(-4, 5);
        const b = pick([-6, -4, 3, 5, 7]);
        const c = -a * k + b;
        const rhs = c - b;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la inecuación ${formatLinear(-a, b)} < ${c} (atención al coeficiente negativo).`,
            formulaLatex: `${formatLinear(-a, b)} < ${c}`,
            steps: [
              {
                label: '1. Pasá el término independiente al segundo miembro',
                placeholder: 'ej: -ax < número',
                hint: `Calculá ${c} ${b >= 0 ? `- ${b}` : `+ ${Math.abs(b)}`}.`
              },
              {
                label: `2. Dividí por -${a} e INVERTÍ el signo de la desigualdad`,
                placeholder: 'x > número',
                hint: `Al dividir por un negativo (-${a}), el signo < pasa a ser >.`
              }
            ],
            finalLabel: 'Intervalo solución',
            finalPlaceholder: '(número; +∞)'
          }),
          expectedSteps: [`-${a}*x < ${rhs}`, `x > ${k}`],
          expectedAnswer: `(${k}; +Infinity)`,
          acceptedAnswers: [`x > ${k}`, `(${k}; Infinity)`, `(${k}; +∞)`],
          solutionLatex: `-${a}x < ${rhs} \\implies x > \\frac{${rhs}}{-${a}} = ${k} \\implies S = (${k}; +\\infty)`,
          lessonTakeaway: 'Regla de oro: al multiplicar o dividir una inecuación por un número negativo, siempre se invierte el sentido.',
          stepExplanations: [
            `Restamos/sumamos el término independiente: -${a}x < ${rhs}.`,
            `Dividimos por -${a} e invertimos el signo: x > ${k}, es decir (${k}; +∞).`
          ],
          nextChallengeTip: 'Subí a Examen para practicar inecuaciones compuestas con dos extremos.'
        };
      }
      // examen: inecuación compuesta L <= a*x + b < R
      const a = pick([2, 3]);
      const x1 = randInt(-3, 2);
      const x2 = x1 + randInt(3, 6);
      const b = pick([-5, -3, -1, 1, 3, 5]);
      const L = a * x1 + b;
      const R = a * x2 + b;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Hallá el intervalo solución de la inecuación compuesta ${L} ≤ ${formatLinear(a, b)} < ${R}.`,
          formulaLatex: `${L} \\le ${formatLinear(a, b)} < ${R}`,
          steps: [
            {
              label: `1. Eliminá el término ${b >= 0 ? `+${b}` : b} operando en los tres lados`,
              placeholder: 'izq <= ax < der',
              hint: `Hacé la operación inversa (${b >= 0 ? `restá ${b}` : `sumá ${Math.abs(b)}`}) en los tres miembros.`
            },
            {
              label: `2. Dividí los tres miembros por ${a}`,
              placeholder: 'x1 <= x < x2',
              hint: `Dividí ${L - b} y ${R - b} por ${a}.`
            }
          ],
          finalLabel: 'Intervalo semiabierto',
          finalPlaceholder: '[desde; hasta)'
        }),
        expectedSteps: [`${L - b} <= ${a}*x < ${R - b}`, `${x1} <= x < ${x2}`],
        expectedAnswer: `[${x1}; ${x2})`,
        solutionLatex: `${L - b} \\le ${a}x < ${R - b} \\implies ${x1} \\le x < ${x2} \\implies S = [${x1}; ${x2})`,
        lessonTakeaway: 'En una inecuación compuesta toda operación se aplica simultáneamente a los tres miembros; ≤ lleva corchete y < paréntesis.',
        stepExplanations: [
          `Operamos en los tres lados: ${L - b} <= ${a}x < ${R - b}.`,
          `Dividimos por ${a}: ${x1} <= x < ${x2}, que corresponde al intervalo [${x1}; ${x2}).`
        ],
        nextChallengeTip: 'Fijate siempre qué extremo incluye al igual (corchete) y cuál es estricto (paréntesis).'
      };
    }

    case 'planes3d': {
      if (difficulty === 'facil') {
        const xVal = randInt(2, 7);
        const yVal = randInt(-3, 5);
        const s = xVal + yVal;
        const d = xVal - yVal;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé el sistema lineal 2×2: x + y = ${s}  y  x - y = ${d}.`,
            formulaLatex: `\\begin{cases} x + y = ${s} \\\\ x - y = ${d} \\end{cases}`,
            steps: [
              {
                label: '1. Sumá ambas ecuaciones para eliminar y, y despejá x',
                placeholder: 'valor de x',
                hint: `Al sumar queda 2x = ${s} + (${d}) = ${s + d}.`
              },
              {
                label: '2. Reemplazá x en la primera ecuación para calcular y',
                placeholder: 'valor de y',
                hint: `Despejá y de ${xVal} + y = ${s}.`
              }
            ],
            finalLabel: 'Par ordenado (x; y)',
            finalPlaceholder: '(x; y)'
          }),
          expectedSteps: [String(xVal), String(yVal)],
          expectedAnswer: `(${xVal}; ${yVal})`,
          solutionLatex: `2x = ${s + d} \\implies x = ${xVal},\\quad y = ${s} - ${xVal} = ${yVal} \\implies S = \\{(${xVal}; ${yVal})\\}`,
          lessonTakeaway: 'Cuando una incógnita tiene coeficientes opuestos (+y y -y), sumar las ecuaciones la elimina al instante.',
          stepExplanations: [
            `Sumamos: 2x = ${s + d}, por lo tanto x = ${xVal}.`,
            `Reemplazamos en x + y = ${s}: ${xVal} + y = ${s}, entonces y = ${yVal}.`
          ],
          nextChallengeTip: 'En Medio practicamos el método de sustitución directa.'
        };
      }
      if (difficulty === 'medio') {
        const xVal = randInt(-2, 5);
        const m = pick([2, 3]);
        const b = pick([-4, -2, 1, 3]);
        const yVal = m * xVal + b;
        const p = pick([1, 2]);
        const c = p * xVal + yVal;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé por sustitución el sistema: y = ${formatLinear(m, b)}  y  ${formatLinear(p, 0)} + y = ${c}.`,
            formulaLatex: `\\begin{cases} y = ${formatLinear(m, b)} \\\\ ${p === 1 ? 'x' : `${p}x`} + y = ${c} \\end{cases}`,
            steps: [
              {
                label: '1. Sustituí y en la segunda ecuación y hallá x',
                placeholder: 'valor de x',
                hint: `Queda ${p}x + (${formatLinear(m, b)}) = ${c}, es decir ${p + m}x = ${c - b}.`
              },
              {
                label: '2. Reemplazá x en la primera ecuación para hallar y',
                placeholder: 'valor de y',
                hint: `Calculá y = ${m}·(${xVal}) + (${b}).`
              }
            ],
            finalLabel: 'Par ordenado (x; y)',
            finalPlaceholder: '(x; y)'
          }),
          expectedSteps: [String(xVal), String(yVal)],
          expectedAnswer: `(${xVal}; ${yVal})`,
          solutionLatex: `${p + m}x = ${c - b} \\implies x = ${xVal},\\quad y = ${m}(${xVal})${signedTerm(b)} = ${yVal}`,
          lessonTakeaway: 'Si una incógnita ya está despejada, el método de sustitución reduce el sistema a una sola ecuación lineal.',
          stepExplanations: [
            `Sustituimos y: (${p} + ${m})x + (${b}) = ${c} => ${p + m}x = ${c - b} => x = ${xVal}.`,
            `Calculamos y = ${m}·(${xVal}) + (${b}) = ${yVal}. Solución: (${xVal}; ${yVal}).`
          ],
          nextChallengeTip: 'Subí a Examen para resolver sistemas generales por reducción.'
        };
      }
      // examen: sistema general 2x2 con determinante != 0
      const xVal = randInt(-3, 4);
      const yVal = randInt(-3, 4);
      const a1 = 2;
      const b1 = 3;
      const a2 = 3;
      const b2 = -1;
      const c1 = a1 * xVal + b1 * yVal;
      const c2 = a2 * xVal + b2 * yVal;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Resolvé el sistema lineal 2×2: ${a1}x + ${b1}y = ${c1}  y  ${a2}x - y = ${c2}.`,
          formulaLatex: `\\begin{cases} ${a1}x + ${b1}y = ${c1} \\\\ ${a2}x - y = ${c2} \\end{cases}`,
          steps: [
            {
              label: '1. Multiplicá la segunda ecuación por 3, sumala con la primera y hallá x',
              placeholder: 'valor de x',
              hint: `Queda (${a1} + ${3 * a2})x = ${c1} + ${3 * c2} = ${c1 + 3 * c2}.`
            },
            {
              label: '2. Reemplazá x en la segunda ecuación para hallar y',
              placeholder: 'valor de y',
              hint: `Usá y = ${a2}·(${xVal}) - (${c2}).`
            }
          ],
          finalLabel: 'Solución (x; y)',
          finalPlaceholder: '(x; y)'
        }),
        expectedSteps: [String(xVal), String(yVal)],
        expectedAnswer: `(${xVal}; ${yVal})`,
        solutionLatex: `11x = ${c1 + 3 * c2} \\implies x = ${xVal},\\quad y = ${a2}(${xVal}) - (${c2}) = ${yVal}`,
        lessonTakeaway: 'Multiplicar una ecuación por una constante para igualar coeficientes permite eliminar una variable limpiamente.',
        stepExplanations: [
          `Multiplicamos la 2ª por 3 (9x - 3y = ${3 * c2}) y sumamos con la 1ª: 11x = ${c1 + 3 * c2} => x = ${xVal}.`,
          `Despejamos y = 3(${xVal}) - (${c2}) = ${yVal}. El par solución es (${xVal}; ${yVal}).`
        ],
        nextChallengeTip: 'Siempre comprobá el par (x; y) en ambas ecuaciones originales.'
      };
    }

    case 'wave3d': {
      if (difficulty === 'facil') {
        const b = pick([2, 3, 4, 5]);
        const a = randInt(1, b - 1) || 1;
        const mult = randInt(2, 5);
        const c = b * mult;
        const d = randInt(2, 6);
        const fracProd = a * mult;
        const sq = d * d;
        const total = fracProd + sq;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la operación combinada (${a}/${b}) · ${c} + ${d}² respetando la jerarquía de operaciones.`,
            formulaLatex: `\\frac{${a}}{${b}} \\cdot ${c} + ${d}^2`,
            steps: [
              {
                label: `1. Calculá el producto (${a}/${b}) · ${c}`,
                placeholder: 'número entero',
                hint: `Primero podés simplificar ${c} / ${b} = ${mult} y luego multiplicar por ${a}.`
              },
              {
                label: `2. Calculá la potencia ${d}²`,
                placeholder: 'número entero',
                hint: `Multiplicá ${d} · ${d}.`
              }
            ],
            finalLabel: 'Resultado total',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [String(fracProd), String(sq)],
          expectedAnswer: String(total),
          solutionLatex: `\\frac{${a}}{${b}} \\cdot ${c} + ${d}^2 = ${fracProd} + ${sq} = ${total}`,
          lessonTakeaway: 'Separar en términos evita errores: primero se resuelven potencias y productos, y al final sumas y restas.',
          stepExplanations: [
            `Resolvemos el primer término: (${a}/${b}) · ${c} = ${fracProd}.`,
            `Resolvemos la potencia: ${d}² = ${sq}. Sumando ambos: ${fracProd} + ${sq} = ${total}.`
          ],
          nextChallengeTip: 'En Medio resolvemos ecuaciones con raíces estilo Autoevaluación UNR.'
        };
      }
      if (difficulty === 'medio') {
        const a = pick([2, 3, 4]);
        const k = pick([3, 4, 5, 6]);
        const sol = randInt(1, 7);
        const b = k * k - a * sol;
        const kSq = k * k;
        return {
          exercise: makeExercise(topicKey, difficulty, {
            statement: `Resolvé la ecuación con raíz cuadrada √(${formatLinear(a, b)}) = ${k}.`,
            formulaLatex: `\\sqrt{${formatLinear(a, b)}} = ${k}`,
            steps: [
              {
                label: '1. Elevá ambos miembros al cuadrado para eliminar la raíz',
                placeholder: 'ecuación sin raíz',
                hint: `El cuadrado de ${k} es ${kSq}.`
              },
              {
                label: '2. Despejá x de la ecuación lineal resultante',
                placeholder: 'valor de x',
                hint: `Pasá ${b} al otro lado y dividí por ${a}.`
              }
            ],
            finalLabel: 'Valor de x',
            finalPlaceholder: 'número entero'
          }),
          expectedSteps: [`${a}*x + ${b} = ${kSq}`, String(sol)],
          expectedAnswer: String(sol),
          solutionLatex: `${formatLinear(a, b)} = ${kSq} \\implies ${a}x = ${kSq - b} \\implies x = ${sol}`,
          lessonTakeaway: 'Para despejar una incógnita dentro de una raíz cuadrada se elevan ambos miembros al cuadrado y luego se verifica.',
          stepExplanations: [
            `Elevamos al cuadrado ambos lados: ${formatLinear(a, b)} = ${k}² = ${kSq}.`,
            `Despejamos x: ${a}x = ${kSq - b}, entonces x = ${sol}.`
          ],
          nextChallengeTip: 'En Examen combinamos valor absoluto con ecuaciones lineales.'
        };
      }
      // examen: |2x - c| = r con dos soluciones enteras
      const parity = pick([0, 1]);
      const c = randInt(1, 4) * 2 + parity;
      const r = randInt(2, 5) * 2 + parity;
      const x1 = (c - r) / 2;
      const x2 = (c + r) / 2;
      return {
        exercise: makeExercise(topicKey, difficulty, {
          statement: `Hallá todas las soluciones reales de la ecuación con módulo |2x - ${c}| = ${r}.`,
          formulaLatex: `|2x - ${c}| = ${r}`,
          steps: [
            {
              label: `1. Resolvé el caso positivo: 2x - ${c} = ${r}`,
              placeholder: 'primera solución x',
              hint: `Sumá ${c} a ${r} y dividí por 2.`
            },
            {
              label: `2. Resolvé el caso negativo: 2x - ${c} = -${r}`,
              placeholder: 'segunda solución x',
              hint: `Sumá ${c} a -${r} y dividí por 2.`
            }
          ],
          finalLabel: 'Conjunto solución {x₁; x₂}',
          finalPlaceholder: '{x1; x2}'
        }),
        expectedSteps: [String(x2), String(x1)],
        expectedAnswer: `{${x1}; ${x2}}`,
        solutionLatex: `2x - ${c} = \\pm ${r} \\implies x_1 = ${x1},\\quad x_2 = ${x2} \\implies S = \\{${x1}; ${x2}\\}`,
        lessonTakeaway: 'Una ecuación |u| = r (con r > 0) siempre se desdobla en dos ecuaciones: u = r y u = -r.',
        stepExplanations: [
          `Caso positivo: 2x = ${r} + ${c} = ${r + c} => x = ${x2}.`,
          `Caso negativo: 2x = -${r} + ${c} = ${c - r} => x = ${x1}. Solución: {${x1}; ${x2}}.`
        ],
        nextChallengeTip: 'Recordá que si r < 0, una ecuación con módulo no tiene solución (S = ∅).'
      };
    }
  }
}

export function generateVerifiedExercise(
  topicKey: Scene3DKind,
  difficulty: ExerciseDifficulty,
  avoidStatements: string[] = []
): VerifiedExerciseRecord {
  const avoidSet = new Set(avoidStatements.map((s) => s.trim().toLowerCase()));
  let candidate = buildVerifiedOnce(topicKey, difficulty);
  for (let attempt = 0; attempt < 12; attempt++) {
    if (!avoidSet.has(candidate.exercise.statement.trim().toLowerCase())) {
      return candidate;
    }
    candidate = buildVerifiedOnce(topicKey, difficulty);
  }
  return candidate;
}

// ---------------------------------------------------------------------------
// Auditor local determinista con detección de "no sé", placeholders y signos
// ---------------------------------------------------------------------------

const DONT_KNOW_PATTERNS = [
  /^no\s*s[eé](?:$|\s|[.,!?])/i,
  /^ni\s*idea(?:$|\s|[.,!?])/i,
  /^no\s*entiendo(?:$|\s|[.,!?])/i,
  /^ayuda(?:$|\s|[.,!?])/i,
  /^\?+$/,
  /^nada$/i,
  /^paso$/i
];

function isDontKnowInput(raw: string): boolean {
  const t = raw.trim();
  if (!t) return false;
  return DONT_KNOW_PATTERNS.some((re) => re.test(t));
}

function isGenericPlaceholder(raw: string, expected: string): boolean {
  const t = raw.trim();
  if (!t) return false;
  if (/^\.{2,}$/.test(t) || /^placeholder$/i.test(t) || /^ejemplo\b/i.test(t) || /^f[oó]rmula\b/i.test(t)) {
    return true;
  }
  // Fórmulas genéricas típicas cuando el esperado NO usa esas letras
  const genericPatterns = [
    /^[a-c]\s*[+\-*/]\s*[a-c]$/i,
    /^a\s*\*?\s*x\s*[+-]\s*b\s*=\s*c$/i,
    /^[a-z]\s*\^\s*2\s*[+-]\s*[a-z]\s*\^\s*2$/i,
    /^\[\s*a\s*[;,]\s*b\s*\]$/i,
    /^\(\s*a\s*[;,]\s*b\s*\)$/i,
    /^numerador\s*\/\s*denominador$/i
  ];
  if (genericPatterns.some((re) => re.test(t))) {
    // Verificar si el esperado realmente contiene las letras a/b/c
    const expectedHasGenericVars = /\b[abc]\b/i.test(expected);
    if (!expectedHasGenericVars) return true;
  }
  return false;
}

function isSignFlipped(userInput: string, expected: string): boolean {
  const numU = tryEvalNumeric(normalizeMathInput(userInput));
  const numE = tryEvalNumeric(normalizeMathInput(expected));
  if (numU !== null && numE !== null && Number.isFinite(numU) && Number.isFinite(numE) && Math.abs(numE) > 1e-6) {
    return Math.abs(numU + numE) <= 1e-6 * Math.max(1, Math.abs(numE));
  }
  return false;
}

export function auditExerciseLocally(
  verified: VerifiedExerciseRecord,
  userSteps: string[],
  finalAnswer: string
): ExerciseAuditResult {
  const totalSteps = verified.exercise.steps.length;
  const trimmedFinal = (finalAnswer ?? '').trim();
  const acceptedFinals = [verified.expectedAnswer, ...(verified.acceptedAnswers ?? [])];

  const finalIsDontKnow = isDontKnowInput(trimmedFinal);
  const finalIsPlaceholder = isGenericPlaceholder(trimmedFinal, verified.expectedAnswer);
  const finalOk =
    Boolean(trimmedFinal) &&
    !finalIsDontKnow &&
    !finalIsPlaceholder &&
    acceptedFinals.some((acc) => areMathAnswersEquivalent(trimmedFinal, acc));
  const finalSignError =
    Boolean(trimmedFinal) &&
    !finalOk &&
    !finalIsDontKnow &&
    !finalIsPlaceholder &&
    acceptedFinals.some((acc) => isSignFlipped(trimmedFinal, acc));

  const stepFeedback: StepAuditFeedback[] = [];
  let firstMistakeStep: number | null = null;
  let okStepsCount = 0;
  let placeholderCount = finalIsPlaceholder ? 1 : 0;
  let dontKnowCount = finalIsDontKnow ? 1 : 0;
  let emptyStepsCount = 0;

  for (let i = 0; i < totalSteps; i++) {
    const rawStep = (userSteps[i] ?? '').trim();
    const expectedStep = verified.expectedSteps[i] ?? '';
    const explanation =
      verified.stepExplanations?.[i] ??
      `En este paso el resultado esperado era ${expectedStep}.`;

    if (!rawStep) {
      emptyStepsCount++;
      if (finalOk) {
        okStepsCount++;
        stepFeedback.push({
          stepIndex: i,
          ok: true,
          comment: 'Lo dejaste vacío, pero llegaste bien al final. La próxima anotalo para afianzar el método.'
        });
      } else {
        if (firstMistakeStep === null) firstMistakeStep = i;
        stepFeedback.push({
          stepIndex: i,
          ok: false,
          comment: `Tranqui, está perfecto no saberlo todavía: ${explanation}`
        });
      }
      continue;
    }

    if (isDontKnowInput(rawStep)) {
      dontKnowCount++;
      if (firstMistakeStep === null) firstMistakeStep = i;
      stepFeedback.push({
        stepIndex: i,
        ok: false,
        comment: `Tranqui, está perfecto no saberlo todavía: ${explanation}`
      });
      continue;
    }

    if (isGenericPlaceholder(rawStep, expectedStep)) {
      placeholderCount++;
      if (firstMistakeStep === null) firstMistakeStep = i;
      stepFeedback.push({
        stepIndex: i,
        ok: false,
        comment: 'Usá los números reales del problema, no letras genéricas.'
      });
      continue;
    }

    const matchesExpected =
      (expectedStep && areMathAnswersEquivalent(rawStep, expectedStep)) ||
      (i === totalSteps - 1 && acceptedFinals.some((acc) => areMathAnswersEquivalent(rawStep, acc)));

    if (matchesExpected) {
      okStepsCount++;
      stepFeedback.push({
        stepIndex: i,
        ok: true,
        comment: '¡Muy bien! Este paso es matemáticamente correcto.'
      });
    } else if (expectedStep && isSignFlipped(rawStep, expectedStep)) {
      if (firstMistakeStep === null) firstMistakeStep = i;
      stepFeedback.push({
        stepIndex: i,
        ok: false,
        comment: `Muy cerca, pero revisá el signo en este paso. ${explanation}`
      });
    } else {
      if (firstMistakeStep === null) firstMistakeStep = i;
      stepFeedback.push({
        stepIndex: i,
        ok: false,
        comment: `Revisá esta cuenta: ${explanation}`
      });
    }
  }

  let verdict: ExerciseAuditResult['verdict'];
  let score: number;
  let headline: string;

  if (finalOk) {
    verdict = 'correcto';
    if (okStepsCount === totalSteps && emptyStepsCount === 0) {
      score = 100;
      headline = '¡Excelente! Planteo y resultado final 100% correctos.';
    } else if (okStepsCount === totalSteps) {
      score = 92;
      headline = '¡Muy bien! Llegaste al resultado correcto.';
    } else {
      score = 88;
      headline = '¡Bien! Tu resultado final es correcto; revisá el detalle del paso marcado.';
    }
  } else if (finalIsDontKnow || (dontKnowCount > 0 && okStepsCount === 0)) {
    verdict = 'revisar';
    score = 15;
    headline = 'Tranqui, está perfecto no saberlo todavía: mirá cómo se hace paso a paso con los números reales.';
  } else if (placeholderCount > 0 && okStepsCount === 0) {
    verdict = 'revisar';
    score = 20;
    headline = 'Usá los números reales del problema, no letras genéricas ni placeholders.';
  } else if (finalSignError) {
    verdict = 'casi';
    score = 72;
    headline = '¡Muy cerca! Tu resultado tiene el signo invertido.';
  } else if (okStepsCount >= Math.ceil(totalSteps / 2) && totalSteps > 0) {
    verdict = 'casi';
    score = 65;
    headline = 'Buen planteo inicial, pero hay un error antes de llegar al resultado final.';
  } else {
    verdict = 'revisar';
    score = okStepsCount > 0 ? 40 : 25;
    headline = 'Revisá el procedimiento paso a paso y comparalo con la resolución.';
  }

  return {
    verdict,
    score,
    headline,
    firstMistakeStep: finalOk && okStepsCount === totalSteps ? null : firstMistakeStep,
    stepFeedback,
    lessonTakeaway: verified.lessonTakeaway,
    solutionLatex: verified.solutionLatex,
    nextChallengeTip:
      verified.nextChallengeTip ?? 'Probá generar otro ejercicio del mismo tema sin mirar las pistas.',
    auditedBy: 'engine'
  };
}
