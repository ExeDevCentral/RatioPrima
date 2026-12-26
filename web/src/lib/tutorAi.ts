import type { Scene3DKind } from '../components/labs/scene3dConfig.ts';
import { searchDictionary } from '../data/mathDictionary.ts';
import { searchSymbols } from '../data/symbols.ts';

export interface TutorMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  formula?: string;
  timestamp: string;
  isOffTopic?: boolean;
  topicBadge?: string;
}

export interface TutorContext {
  lessonTitle?: string;
  activeFormula?: string;
  buildStepTitle?: string;
  buildStepFormula?: string;
}

export interface TutorReply {
  reply: string;
  formula?: string;
  isOffTopic?: boolean;
  topicBadge?: string;
}

/**
 * Evaluador matemático seguro (recursive-descent) para la calculadora del Tutor.
 * Soporta +, -, *, /, ^, paréntesis, pi, sqrt, abs, sin/sen, cos, tan (en grados).
 */
export function evaluateMathExpression(expr: string): number | null {
  const cleaned = expr
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/π/g, 'pi')
    .replace(/sen\(/g, 'sin(')
    .replace(/\s+/g, '');

  if (!cleaned || /[^0-9a-z.+\-*/^()]/.test(cleaned)) return null;

  let pos = 0;

  const peek = () => cleaned[pos] ?? '';
  const consume = () => cleaned[pos++] ?? '';

  const parseNumberOrIdent = (): number | null => {
    const start = pos;
    if (/[a-z]/.test(peek())) {
      while (/[a-z]/.test(peek())) consume();
      const ident = cleaned.slice(start, pos);
      if (ident === 'pi') return Math.PI;
      if (ident === 'e') return Math.E;
      if (peek() === '(') {
        consume(); // '('
        const arg = parseExpr();
        if (arg === null || consume() !== ')') return null;
        switch (ident) {
          case 'sqrt':
            return arg < 0 ? null : Math.sqrt(arg);
          case 'abs':
            return Math.abs(arg);
          case 'sin':
            return Math.sin((arg * Math.PI) / 180);
          case 'cos':
            return Math.cos((arg * Math.PI) / 180);
          case 'tan':
            return Math.tan((arg * Math.PI) / 180);
          default:
            return null;
        }
      }
      return null;
    }

    let seenDot = false;
    while (/[0-9.]/.test(peek())) {
      if (peek() === '.') {
        if (seenDot) return null;
        seenDot = true;
      }
      consume();
    }
    if (pos === start) return null;
    const num = Number(cleaned.slice(start, pos));
    return Number.isFinite(num) ? num : null;
  };

  const parsePrimary = (): number | null => {
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (val === null || consume() !== ')') return null;
      return val;
    }
    if (peek() === '-') {
      consume();
      const val = parsePrimary();
      return val === null ? null : -val;
    }
    if (peek() === '+') {
      consume();
      return parsePrimary();
    }
    return parseNumberOrIdent();
  };

  const parsePower = (): number | null => {
    const base = parsePrimary();
    if (base === null) return null;
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const res = Math.pow(base, exp);
      return Number.isFinite(res) ? res : null;
    }
    return base;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (right === null) return null;
      if (op === '*') left *= right;
      else {
        if (Math.abs(right) < 1e-12) return null;
        left /= right;
      }
    }
    return left;
  };

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const result = parseExpr();
  if (result === null || pos !== cleaned.length) return null;
  return result;
}

/**
 * Convierte un número decimal racional simple a fracción irreducible (ej. 1.25 -> "5/4").
 * Devuelve `null` para enteros o irracionales sin buena aproximación.
 */
export function toExactFraction(value: number, maxDenom = 1000): string | null {
  if (!Number.isFinite(value) || Number.isInteger(value)) return null;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  let bestNum = 1;
  let bestDen = 1;
  let bestErr = Math.abs(abs - 1);

  for (let d = 2; d <= maxDenom; d++) {
    const n = Math.round(abs * d);
    const err = Math.abs(abs - n / d);
    if (err < bestErr) {
      bestErr = err;
      bestNum = n;
      bestDen = d;
      if (err < 1e-9) break;
    }
  }

  if (bestErr > 1e-6 || bestDen <= 1) return null;

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(bestNum, bestDen);
  return `${sign}${bestNum / g}/${bestDen / g}`;
}

const OFF_TOPIC_PATTERNS =
  /\b(futbol|fútbol|messi|mundial|boca|river|partido|gol|pelicula|película|netflix|serie|actor|actriz|cancion|canción|musica|música|receta|cocinar|asado|milanesa|pizza|politica|política|presidente|elecciones|inflacion|inflación|clima|llueve|horoscopo|horóscopo|chiste|cuento|poema|novia|novio|amor|javascript|typescript|python|react|css|html|linux|windows|docker|sql|chatgpt|programar)\b/i;

const MATH_PROBLEM_OVERRIDE =
  /\b(fracci[oó]n|porcentaje|probabilidad|repartir|proporci[oó]n|ecuaci[oó]n|calcular|cu[aá]nto da|divid|multipl)\b/i;

const MATH_TOPIC_PATTERNS =
  /(matem[aá]t|n[uú]mero|natural(es)?|entero(s)?|racional(es)?|irracional(es)?|reales|cero\b|fracci|denominador|numerador|\bmcm\b|\bmcd\b|potencia|exponente|ra[ií]z|radical|signo|negativ|positiv|[aá]lgebr|polinom|monom|binom|distribut|factor|ruffini|ecuaci|despej|inc[oó]gnit|balanza|cuadr[aá]tic|bhaskara|discriminante|par[aá]bol|v[eé]rtice|inecuaci|desigualdad|intervalo|corchete|m[oó]dulo|absoluto|sistema|sustituci|igualaci|plano|recta|pendiente|ordenada|funci[oó]n|dominio|imagen|trigonom|hipotenusa|cateto|seno|coseno|tangente|sohcahtoa|radi[aá]n|c[ií]rculo|pit[aá]goras|tri[aá]ngulo|[aá]rea|per[ií]metro|volumen|cubo|cuadrado|l[oó]gic|conjunto|venn|verdad|implicaci|s[ií]mbolo|f[oó]rmula|teorema|demostr|logaritm|derivad|integral|l[ií]mite|porcentaje|regla de tres|media|promedio|juarismi|euler|gauss|peano|descartes|pitag)/i;

const MATH_STUDY_INTENT =
  /(dame la respuesta|resolvelo|haceme|hace por mi|respuesta directa|explicame|no entiendo|no entend[ií]|por qu[eé]|como se hace|c[oó]mo se hace|paso a paso|pista|ejemplo|3d|escena|l[aá]ser|costado|f[oó]rmula en pantalla|este paso|calcula|calcul[aá]|cu[aá]nto es|resolver|evaluar)/i;

const MATH_GREETING = /^(hola|buenas|buen d[ií]a|buenas tardes|buenas noches|ayuda|hey)[!.? ]*$/i;

const MATH_SYMBOLS_RE = /[+\-*/^=<>≤≥≠√π∈∀∃∄⊂⊄∪∩∅∧∨⇒⇔∴Δαβθ]/;

/**
 * Barrera estricta "Solo Matemática":
 * Rechaza preguntas fuera de matemática y acepta dudas de cálculo, álgebra, 3D, símbolos o tutoría.
 */
export function isMathRelatedQuery(rawMessage: string): boolean {
  const msg = rawMessage.trim();
  if (!msg) return false;
  if (MATH_GREETING.test(msg)) return true;

  const hasMathEquation = /\d/.test(msg) && (MATH_SYMBOLS_RE.test(msg) || /[a-z]\s*[=+\-*/^]/i.test(msg));
  const hasMathOverride = MATH_PROBLEM_OVERRIDE.test(msg) || hasMathEquation;

  if (OFF_TOPIC_PATTERNS.test(msg) && !hasMathOverride) {
    return false;
  }

  if (hasMathEquation) return true;
  if (MATH_SYMBOLS_RE.test(msg)) return true;
  if (MATH_TOPIC_PATTERNS.test(msg)) return true;
  if (MATH_STUDY_INTENT.test(msg)) return true;

  return false;
}

const SCENE_TUTOR_HINTS: Record<Scene3DKind, { topic: string; cue: string; question: string }> = {
  righttriangle3d: {
    topic: 'Triángulo Rectángulo y Razones',
    cue: 'Arrastrá el punto dorado: H es el radio del círculo, CO es el cateto rosa (frente a α) y CA el cian (tocando α).',
    question: 'Si acercás α a 90°, ¿qué le pasa a tan α y por qué el cateto adyacente se achica?'
  },
  helix3d: {
    topic: 'Trigonometría en 3D',
    cue: 'Mirá el triángulo dentro del círculo unitario en el plano XY y cómo se estira formando la hélice en Z. Tocá "De Costado" para ver la onda seno.',
    question: '¿Qué lado representa la proyección vertical (rosa) cuando cambiás el ángulo α?'
  },
  cube3d: {
    topic: 'Cubo Binomial (a+b)³',
    cue: 'Separando los 8 bloques con el slider podés contar: 1 bloque a³, 3 bloques a²b, 3 bloques ab² y 1 bloque b³.',
    question: '¿Por qué (a+b)³ NO puede ser igual a a³ + b³ mirando el volumen 3D?'
  },
  parabola3d: {
    topic: 'Ecuaciones Cuadráticas y Raíces',
    cue: 'Las raíces reales son exactamente los puntos verdes donde la curva amarilla corta el plano horizontal y = 0.',
    question: 'Si subís el término c hasta que la parábola no toque el piso, ¿qué pasa con el discriminante Δ?'
  },
  sets3d: {
    topic: 'Conjuntos Numéricos y Valor Absoluto',
    cue: 'El cono en V muestra la distancia |x - c|. El segmento verde marca todos los x que quedan dentro del radio r.',
    question: '¿Qué pasa con el intervalo solución si duplicás el radio r?'
  },
  powers3d: {
    topic: 'Potencias y Radicales',
    cue: 'Compará la barra a¹ (longitud), la placa a² (área) y el cubo a³ (volumen).',
    question: 'Si un cubo tiene volumen 27, ¿cuánto mide su arista (raíz cúbica)?'
  },
  rational3d: {
    topic: 'Inecuaciones y Signos',
    cue: 'El muro rojo vertical marca el valor donde el denominador se hace cero: ahí la función explota y nunca se incluye.',
    question: '¿Por qué un valor que anula el denominador jamás puede entrar en el conjunto solución?'
  },
  planes3d: {
    topic: 'Sistemas de Ecuaciones',
    cue: 'Cuando dos planos se cruzan forman una línea brillante amarilla (solución única en 2D). Si los ponés paralelos, nunca se tocan.',
    question: '¿Cómo deben ser las pendientes m₁ y m₂ para que el sistema sea incompatible?'
  },
  wave3d: {
    topic: 'Modelado Paramétrico 3D',
    cue: 'La amplitud A estira la altura vertical y la frecuencia f comprime las crestas radiales.',
    question: '¿Qué parámetro modificarías para duplicar la altura máxima de la onda?'
  }
};

function fmtPlain(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4)));
}

function tryLinearEquationGuide(msg: string): TutorReply | null {
  const normalized = msg.replace(/,/g, '.').replace(/−/g, '-');
  const match = normalized.match(/([+-]?\s*\d*(?:\.\d+)?)\s*x\s*([+-]\s*\d+(?:\.\d+)?)?\s*=\s*([+-]?\s*\d+(?:\.\d+)?)/i);
  if (!match) return null;

  const rawA = match[1].replace(/\s+/g, '');
  const coefA = rawA === '' || rawA === '+' ? 1 : rawA === '-' ? -1 : Number(rawA);
  const rawB = match[2] ? match[2].replace(/\s+/g, '') : '0';
  const termB = Number(rawB);
  const termC = Number(match[3].replace(/\s+/g, ''));

  if (!Number.isFinite(coefA) || !Number.isFinite(termB) || !Number.isFinite(termC)) return null;
  if (Math.abs(coefA) < 1e-12) return null;

  const rhsAfterMove = termC - termB;
  const solution = rhsAfterMove / coefA;
  const frac = toExactFraction(solution);
  const solStr = frac ? `${fmtPlain(solution)} = \\frac{${frac.split('/')[0]}}{${frac.split('/')[1]}}` : fmtPlain(solution);

  const bStepText =
    termB === 0
      ? `1. No hay número sumando o restando suelto, así que vamos directo a despejar $x$.`
      : termB > 0
        ? `1. **Pasá el $+${fmtPlain(termB)}$ restando** al otro lado (restamos ${fmtPlain(termB)} en ambos platillos): $${fmtPlain(coefA)}x = ${fmtPlain(termC)} - ${fmtPlain(termB)} = ${fmtPlain(rhsAfterMove)}$.`
        : `1. **Pasá el ${fmtPlain(termB)} sumando** al otro lado (sumamos ${fmtPlain(Math.abs(termB))} en ambos platillos): $${fmtPlain(coefA)}x = ${fmtPlain(termC)} + ${fmtPlain(Math.abs(termB))} = ${fmtPlain(rhsAfterMove)}$.`;

  const aStepText =
    coefA === 1
      ? `2. Como $x$ ya está sola, obtenés el resultado directo.`
      : `2. **Dividí ambos lados por ${fmtPlain(coefA)}** (el número que multiplica a $x$): $x = ${fmtPlain(rhsAfterMove)} / ${fmtPlain(coefA)}$.`;

  const eqLabel = `${coefA === 1 ? '' : coefA === -1 ? '-' : fmtPlain(coefA)}x${termB === 0 ? '' : termB > 0 ? ` + ${fmtPlain(termB)}` : ` - ${fmtPlain(Math.abs(termB))}`} = ${fmtPlain(termC)}`;

  return {
    topicBadge: 'Ecuación lineal paso a paso',
    reply: `Miremos la ecuación como una **balanza equilibrada**:\n${bStepText}\n${aStepText}\n3. **Comprobación rápida:** reemplazá $x$ en la ecuación original para confirmar que ambos lados dan **${fmtPlain(termC)}**.`,
    formula: `${eqLabel} \\implies ${fmtPlain(coefA)}x = ${fmtPlain(rhsAfterMove)} \\implies x = ${solStr}`
  };
}

export function askTutorAI(
  rawMessage: string,
  activeScene: Scene3DKind = 'righttriangle3d',
  context?: TutorContext
): TutorReply {
  const msg = rawMessage.trim();
  const lower = msg.toLowerCase();
  const sceneInfo = SCENE_TUTOR_HINTS[activeScene];

  // 0. Guardrail estricto Solo-Matemática
  if (!isMathRelatedQuery(msg)) {
    return {
      isOffTopic: true,
      topicBadge: 'Solo Matemática',
      reply:
        'Este chat es **exclusivo de Matemática**. No respondo sobre otros temas para cuidar tu foco de estudio.\n\nPreguntame con confianza cualquier duda de:\n- **Cuentas desde cero:** fracciones, regla de signos, potencias y raíces.\n- **Álgebra y despejes:** distributiva, $(a+b)^2$, $(a+b)^3$, ecuaciones e inecuaciones.\n- **Geometría y Láser 3D:** Pitágoras, seno/coseno/tangente, parábolas y sistemas.\n\n*Ejemplo:* escribí `¿Cómo sumo 1/2 + 3/4?` o `Explicame fácil cómo despejar 2x + 4 = 10`.'
    };
  }

  // 1. Saludo inicial corto
  if (MATH_GREETING.test(msg)) {
    const scope = context?.lessonTitle ? `la lección **${context.lessonTitle}**` : `la escena **${sceneInfo.topic}**`;
    return {
      topicBadge: 'Tutor Matemático',
      reply: `¡Hola! Estoy listo para estudiar **solo Matemática** con vos, despacio y fácil de entender. Ahora mismo estás viendo ${scope}.\n\nPodés:\n- Tirarme una cuenta para verificar (ej: \`3/4 + 1/2\`).\n- Pedirme un despeje paso a paso (ej: \`2x + 4 = 10\`).\n- Preguntar cualquier **¿por qué?** o símbolo como \`∀\` o \`∈\`.`
    };
  }

  // 2. Modo TUTOR (nunca autor): si pide "haceme la tarea" o "dame la respuesta"
  if (/(dame la respuesta|resolvelo vos|haceme|hace por mi|respuesta directa)/i.test(lower)) {
    return {
      topicBadge: 'Guía Socrática',
      reply: `Acá soy tu **Tutor**, nunca tu autor: si te doy la respuesta hecha no entrenás el músculo matemático. Probemos juntos: contame qué **primer paso** se te ocurre en *${sceneInfo.topic}* y lo validamos al instante.`
    };
  }

  // 3. Evaluar una expresión matemática directa (decimal + fracción exacta)
  const calcCandidate = msg
    .replace(/^(calcula|calculá|cuanto es|cuánto es|resolver|eval|evaluar|=)\s*/i, '')
    .replace(/\?+$/, '')
    .trim();

  if (/[0-9]/.test(calcCandidate) && /[+\-*/^()]|sqrt|sin|sen|cos|tan/i.test(calcCandidate) && !/x/i.test(calcCandidate)) {
    const val = evaluateMathExpression(calcCandidate);
    if (val !== null) {
      const formatted = fmtPlain(val);
      const frac = toExactFraction(val);
      const fracNote = frac ? ` (en fracción exacta: $\\mathbf{${frac}}$)` : '';
      return {
        topicBadge: 'Verificador exacto',
        reply: `Como herramienta de cálculo, \`${calcCandidate}\` da **${formatted}**${fracNote}. Ahora te toca a vos como tutoría: ¿qué representa ese resultado dentro del problema que estás resolviendo?`,
        formula: frac ? `${calcCandidate} = \\frac{${frac.split('/')[0]}}{${frac.split('/')[1]}} = ${formatted}` : `${calcCandidate} = ${formatted}`
      };
    }
  }

  // 4. Despeje guiado de ecuación lineal ax + b = c
  const linearGuide = tryLinearEquationGuide(msg);
  if (linearGuide) return linearGuide;

  // 5. Explicación de la escena Láser 3D actual / fórmula de costado
  if (/(3d|escena|grafico|gráfico|modelo|que veo|qué veo|explicame (la |esta )?(escena|figura|fórmula)|laser|láser|costado|fórmula en pantalla|este paso)/i.test(lower)) {
    const activeNote = context?.buildStepTitle
      ? `\n\nAhora el láser está dibujando: **${context.buildStepTitle}**.`
      : '';
    return {
      topicBadge: sceneInfo.topic,
      reply: `En esta creación 3D (**${sceneInfo.topic}**): ${sceneInfo.cue}${activeNote}\n\nPara comprobarlo: **${sceneInfo.question}**`,
      formula: context?.buildStepFormula ?? context?.activeFormula
    };
  }

  // 6. Fracciones y MCM
  if (/(fracci|denominador|numerador|\bmcm\b|sumar fracciones|restar fracciones)/i.test(lower)) {
    return {
      topicBadge: 'Fracciones fáciles',
      reply: `La regla de oro de las fracciones: **no podés sumar pedazos de distinto tamaño**. Primero igualás los de abajo (denominadores) buscando un múltiplo común, y recién ahí sumás los de arriba.\n\nProbá pensar: para sumar $\\tfrac{1}{2} + \\tfrac{1}{4}$, ¿en cuántos cuartos se transforma $\\tfrac{1}{2}$?`,
      formula: '\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}'
    };
  }

  // 7. Regla de signos y negativos
  if (/(regla de signos|menos por menos|por qu[eé] existen los negativos|negativ)/i.test(lower)) {
    return {
      topicBadge: 'Signos y negativos',
      reply: `Los negativos existen para medir deudas, temperaturas bajo cero y restas como $3 - 5 = -2$.\n- **Sumando/restando:** mismo signo se suma; distinto signo se resta y gana el que tiene mayor tamaño.\n- **Multiplicando/dividiendo:** signos iguales dan $+$ y signos distintos dan $-$.`,
      formula: '(-)(-) = + \\quad;\\quad (+)(-) = - \\quad;\\quad -5 + 8 = +3'
    };
  }

  // 8. Potencias y raíces
  if (/(potencia|exponente|ra[ií]z|radical|dividir por cero|dividir por 0)/i.test(lower)) {
    if (/dividir por (cero|0)/i.test(lower)) {
      return {
        topicBadge: 'Regla fundamental',
        reply: `Si existiera un número $k = a/0$, entonces $k \\cdot 0 = a$. Pero cualquier número multiplicado por $0$ da $0$, nunca un $a \\ne 0$. Por eso dividir por cero rompe el álgebra.`,
        formula: 'a \\div 0 \\text{ no existe en } \\mathbb{R}'
      };
    }
    return {
      topicBadge: 'Potencias y raíces',
      reply: `Una **potencia** repite multiplicaciones ($2^3 = 2\\cdot 2\\cdot 2 = 8$, **nunca** $2\\cdot 3$). La **raíz** es el viaje inverso: te pregunta qué lado arma un cuadrado (en $\\sqrt{9}$) o un cubo (en $\\sqrt[3]{27}$).`,
      formula: 'a^3 = a \\cdot a \\cdot a \\iff \\sqrt[3]{a^3} = a'
    };
  }

  // 9. Dudas de trigonometría
  if (/(hipotenusa|cateto|seno|coseno|tangente|angulo|ángulo|triangulo|triángulo|sohcahtoa|radian|radián)/i.test(lower)) {
    return {
      topicBadge: 'Trigonometría',
      reply: `Buena pregunta. Antes de elegir fórmula, identificá siempre 3 piezas en orden:\n1. La **hipotenusa** es el lado frente al ángulo de $90^\\circ$.\n2. El **cateto opuesto** está frente al ángulo $\\alpha$ que elegiste.\n3. El **cateto adyacente** toca a $\\alpha$.\n\nSi en un triángulo conocés el opuesto y la hipotenusa, ¿qué razón trigonométrica los conecta?`,
      formula: '\\operatorname{sen}\\alpha = \\frac{CO}{H},\\quad \\cos\\alpha = \\frac{CA}{H},\\quad \\tan\\alpha = \\frac{CO}{CA}'
    };
  }

  // 10. Cuadráticas, Bhaskara y parábolas
  if (/(cuadratic|cuadrátic|bhaskara|discriminante|parabol|parábol|vertice|vértice)/i.test(lower)) {
    return {
      topicBadge: 'Ecuaciones cuadráticas',
      reply: `En $ax^2 + bx + c = 0$, el número clave es el **discriminante** $\\Delta = b^2 - 4ac$:\n- Si $\\Delta > 0$: la parábola cruza **2 veces** el eje $x$ (2 raíces reales).\n- Si $\\Delta = 0$: toca el eje en **1 punto** (raíz doble).\n- Si $\\Delta < 0$: no corta el piso (**sin raíces reales**).`,
      formula: 'x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'
    };
  }

  // 11. Álgebra, distributiva, binomios y factoreo
  if (/(distribut|factor|binom|polinom|ruffini|\(a\+b\)|algebr|álgebr)/i.test(lower)) {
    return {
      topicBadge: 'Álgebra visual',
      reply: `Pensalo como áreas y volúmenes:\n- **Distributiva:** el de afuera multiplica a **todos** los términos de adentro.\n- **Cuadrado del binomio:** $(a+b)^2$ tiene 4 piezas (no te olvides del $2ab$).\n- **Cubo del binomio:** $(a+b)^3$ tiene 8 piezas: ¡miralo en la escena **Cubo (a+b)³**!`,
      formula: '(a+b)^2 = a^2 + 2ab + b^2 \\quad;\\quad (a+b)^3 = a^3 + 3a^2b + 3ab^2 + b^3'
    };
  }

  // 12. Sistemas de ecuaciones
  if (/(sistema|sustituci|igualaci|dos incognitas|dos incógnitas)/i.test(lower)) {
    return {
      topicBadge: 'Sistemas 2×2',
      reply: `Resolver un sistema de 2 ecuaciones es encontrar el **único punto $(x, y)$** donde las dos rectas se cruzan. Por **igualación**, despejás $y$ en ambas y las igualás; por **sustitución**, despejás una letra y la metés dentro de la otra ecuación.`,
      formula: 'E_1 = E_2 \\implies \\text{punto de cruce } (x^*, y^*)'
    };
  }

  // 13. Ecuaciones / despeje general
  if (/(ecuacion|ecuación|despej|x\s*=|balanza)/i.test(lower)) {
    return {
      topicBadge: 'Despeje paso a paso',
      reply: `Pensá la ecuación como una **balanza**: todo lo que sumás, restás, multiplicás o dividís de un lado, tenés que hacerlo exactamente igual del otro.\n\nDecime: en tu ecuación (o escribime una como \`2x + 4 = 10\`), ¿qué operación está más "lejos" de la $x$ para deshacerla primero?`,
      formula: 'ax + b = c \\implies ax = c - b \\implies x = \\frac{c - b}{a}'
    };
  }

  // 14. Inecuaciones / desigualdades / módulo
  if (/(inecuacion|inecuación|desigualdad|intervalo|mayor|menor|modulo|módulo|absoluto)/i.test(lower)) {
    return {
      topicBadge: 'Inecuaciones',
      reply: `Clave de oro en desigualdades: sumar o restar **mantiene** el sentido, pero multiplicar o dividir por un **negativo** invierte la flecha.\n\nProbá con un ejemplo mental: sabemos que $2 < 5$. Si multiplicás ambos por $-1$, ¿qué relación queda entre $-2$ y $-5$?`,
      formula: 'a < b \\text{ y } c < 0 \\implies ac > bc'
    };
  }

  // 15. Lógica y conjuntos
  if (/(logica|lógica|conjunto|venn|implicacion|implicación|tabla|verdad)/i.test(lower)) {
    return {
      topicBadge: 'Lógica y conjuntos',
      reply: `En lógica proposicional:\n- $P \\land Q$ exige que **ambas** sean verdaderas.\n- $P \\lor Q$ pide **al menos una** verdadera.\n- $P \\implies Q$ solo falla si $P$ es Verdadera y $Q$ es Falsa.\n\n¿Qué pasa con $P \\implies Q$ cuando $P$ es Falsa y $Q$ es Verdadera?`,
      formula: 'P \\implies Q \\equiv \\neg P \\lor Q'
    };
  }

  // 16. Búsqueda directa en símbolos matemáticos (∈, ∀, ∃, ⊂, etc.)
  const symbolMatches = searchSymbols(msg).concat(
    Array.from(msg)
      .filter((ch) => /[∈∉⊂⊄∩∪∅∀∃∄⇒⇔∧∨∴≠<≤>≥]/.test(ch))
      .flatMap((ch) => searchSymbols(ch))
  );
  if (symbolMatches.length > 0) {
    const sym = symbolMatches[0];
    return {
      topicBadge: `Símbolo ${sym.symbol}`,
      reply: `El símbolo **\`${sym.symbol}\`** se lee **«${sym.reads}»**.\n\nEjemplo fácil: ${sym.example}`
    };
  }

  // 17. Búsqueda en el Diccionario Académico (¿Por qué existe? + Historia)
  const dictTerm = lower
    .replace(/[¿?¡!.,]/g, ' ')
    .split(/\s+/)
    .find((word) => word.length >= 4 && !['como', 'cual', 'para', 'sobre', 'quiero', 'decime', 'existe', 'existen', 'significa', 'explica', 'explicame', 'hola', 'buenas', 'paso', 'fácil', 'facil'].includes(word));
  if (dictTerm) {
    const hits = searchDictionary(dictTerm);
    if (hits.length > 0) {
      const entry = hits[0];
      return {
        topicBadge: entry.term,
        reply: `**${entry.term} (${entry.symbol})**\n- **¿Por qué existe?** ${entry.whyItExists}\n- **En simple:** ${entry.definition}\n- **Historia breve:** ${entry.creator}. ${entry.history}`
      };
    }
  }

  // 18. Respuesta Socrática matemática por defecto
  return {
    topicBadge: sceneInfo.topic,
    reply: `Excelente punto matemático para analizar en **${sceneInfo.topic}**. ${sceneInfo.cue}\n\nTambién podés escribirme una cuenta (ej: \`3/4 + 1/2\`), una ecuación (\`2x + 4 = 10\`) o un símbolo (\`∀\`) mientras pensás: **${sceneInfo.question}**`
  };
}
