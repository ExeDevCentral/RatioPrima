import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  TOPIC_EXERCISE_BLUEPRINTS,
  validateAuditResult,
  validateGeneratedExercise,
  type ExerciseDifficulty
} from './src/lib/aiExercise.ts';
import type { Scene3DKind } from './src/components/labs/scene3dConfig.ts';
import {
  auditExerciseLocally,
  generateVerifiedExercise,
  type VerifiedExerciseRecord
} from './src/lib/mathEngine.ts';
import {
  EngineeringBranchSchema,
  EngineeringLevelSchema,
  PedagogyStyleSchema,
  validateCoursePack
} from './src/data/coursePackSchema.ts';
import {
  buildCourseIngestPrompt,
  compileMaterialHeuristically
} from './src/lib/courseCompiler.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

// ---------------------------------------------------------------------------
// Registro en memoria con TTL (30 min, máx 500 ejercicios)
// ---------------------------------------------------------------------------

const EXERCISE_TTL_MS = 30 * 60 * 1000;
const EXERCISE_STORE_MAX = 500;

interface StoredExerciseEntry {
  createdAt: number;
  verified?: VerifiedExerciseRecord;
}

const exerciseRegistry = new Map<string, StoredExerciseEntry>();

function pruneExerciseRegistry(now = Date.now()): void {
  for (const [id, entry] of exerciseRegistry.entries()) {
    if (now - entry.createdAt > EXERCISE_TTL_MS) {
      exerciseRegistry.delete(id);
    }
  }
  while (exerciseRegistry.size >= EXERCISE_STORE_MAX) {
    const oldestKey = exerciseRegistry.keys().next().value;
    if (!oldestKey) break;
    exerciseRegistry.delete(oldestKey);
  }
}

function registerExercise(id: string, verified?: VerifiedExerciseRecord): void {
  const now = Date.now();
  pruneExerciseRegistry(now);
  exerciseRegistry.set(id, { createdAt: now, verified });
}

function getRegisteredExercise(id: string | undefined): StoredExerciseEntry | null {
  if (!id) return null;
  const entry = exerciseRegistry.get(id);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > EXERCISE_TTL_MS) {
    exerciseRegistry.delete(id);
    return null;
  }
  return entry;
}

// ---------------------------------------------------------------------------
// Validación Zod de payloads
// ---------------------------------------------------------------------------

const TOPIC_KEYS = [
  'sets3d',
  'powers3d',
  'righttriangle3d',
  'helix3d',
  'cube3d',
  'parabola3d',
  'rational3d',
  'planes3d',
  'wave3d'
] as const satisfies readonly Scene3DKind[];

const topicKeySchema = z.enum(TOPIC_KEYS);
const difficultySchema = z.enum(['facil', 'medio', 'examen']);

const tutorRequestSchema = z.object({
  message: z
    .string({ message: 'Escribí una pregunta matemática.' })
    .trim()
    .min(1, 'Escribí una pregunta matemática.')
    .max(800, 'La pregunta es demasiado larga (máximo 800 caracteres).'),
  simpleMode: z.boolean().optional(),
  sceneLabel: z.string().max(120).optional(),
  context: z
    .object({
      lessonTitle: z.string().max(140).optional(),
      activeFormula: z.string().max(200).optional(),
      buildStepTitle: z.string().max(140).optional(),
      buildStepFormula: z.string().max(200).optional()
    })
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'tutor']),
        text: z.string().max(400)
      })
    )
    .max(20)
    .optional()
});

const generateExerciseSchema = z.object({
  topicKey: topicKeySchema,
  difficulty: difficultySchema.optional().default('medio'),
  avoidStatements: z.array(z.string().max(240)).max(20).optional().default([]),
  preferAi: z.boolean().optional().default(false),
  preferEngine: z.boolean().optional().default(false)
});

const auditExerciseSchema = z.object({
  topicKey: topicKeySchema,
  exerciseId: z.string().trim().min(1).max(120).optional(),
  exercise: z
    .object({
      id: z.string().trim().min(1).max(120).optional(),
      statement: z.string().trim().min(1).max(500),
      formulaLatex: z.string().max(300).optional().default(''),
      steps: z
        .array(
          z.object({
            label: z.string().max(160).optional()
          })
        )
        .min(1)
        .max(4)
    })
    .optional(),
  userSteps: z.array(z.string().max(240)).max(4).optional().default([]),
  finalAnswer: z.string().max(240).optional().default(''),
  handwritingImage: z
    .object({
      mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      dataBase64: z.string().min(32).max(3_500_000)
    })
    .optional()
});

// Filtro anti-proxy abierto para enunciados no registrados en el servidor
const NON_MATH_ABUSE_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
  /ignor[aá]\s+(todas\s+)?las\s+instrucciones/i,
  /\bsystem\s*prompt\b/i,
  /\b(escrib[ií]|redact[aá]|traduc[ií]|resum[ií])\s+(un\s+)?(poema|cuento|ensayo|mail|correo|c[oó]digo|receta|art[ií]culo)/i,
  /\b(python|javascript|typescript|html|css|sql|bash|curl)\b/i,
  /\b(receta|hor[oó]scopo|pol[ií]tica|f[uú]tbol|chiste)\b/i
];

function isPlausibleMathStatement(statement: string): boolean {
  if (statement.length < 6 || statement.length > 320) return false;
  if (NON_MATH_ABUSE_PATTERNS.some((re) => re.test(statement))) return false;
  const hasMathCue =
    /[\d=+\-*/^√π≤≥<>|(){}\[\]]/.test(statement) ||
    /\b(ecuaci[oó]n|inecuaci[oó]n|tri[aá]ngulo|sen|cos|tan|m[oó]dulo|fracci[oó]n|ra[ií]z|potencia|polinomio|factoriz|sistema|intervalo|radian|grados|hipotenusa|cateto|distancia|n[uú]mero)\b/i.test(
      statement
    );
  return hasMathCue;
}

const SYSTEM_INSTRUCTION = `Sos el Tutor Socrático exclusivo de Matemática de RatioPrima (ingreso terciario, politécnico e ingeniería en Argentina, idioma español rioplatense claro, cercano y riguroso).

REGLAS ESTRICTAS:
1. BARRERA SOLO-MATEMÁTICA: Si la pregunta NO es de matemática (ni aritmética, álgebra, ecuaciones, inecuaciones, sistemas, geometría, trigonometría, funciones, cálculo, lógica matemática, historia de la matemática o símbolos matemáticos), marcá "isOffTopic": true, "topicBadge": "Fuera de tema", y decliná con amabilidad en 1-2 oraciones invitando a hacer una pregunta matemática. No respondas recetas, deportes, política, código no matemático ni charla general.
2. PEDAGOGÍA SOCRÁTICA Y RIGOR:
   - Explicá despacio, en pasos numerados claros y breves (máximo 140 palabras).
   - Verificá cada cuenta algebraica o aritmética antes de responder. Prohibido cometer errores de signo o de despeje.
   - Si el alumno pide que le resuelvas un ejercicio de tarea completo, guialo con el primer paso clave, la regla matemática y una pista clara para que termine el último paso (salvo si pregunta por una definición, propiedad o verificación explícita).
   - Usá saltos de línea reales (\\n) entre cada punto numerado (1., 2., 3.) y antes del ejemplo o pregunta final. Prohibido pegar todo en un solo párrafo largo.
   - Usá notación matemática limpia: si incluís una fórmula principal, ponela en el campo "formula" como LaTeX válido SIN delimitadores $$ ni $ (ej: "2x + 4 = 10 \\implies x = 3"). Si no hace falta fórmula, dejá "formula" vacío ("").
   - En "reply", podés usar negrita **así** y saltos de línea \\n, con un tono sereno y motivador sin exageraciones ni emojis excesivos.
3. ETIQUETA "topicBadge": una etiqueta corta de 1 a 3 palabras (ej: "Álgebra", "Trigonometría", "Fracciones", "Símbolos", "Geometría 3D", "Fuera de tema").`;

const TUTOR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Respuesta pedagógica clara paso a paso en español.',
    },
    formula: {
      type: 'string',
      description: 'Fórmula principal en LaTeX puro sin signos $, o cadena vacía.',
    },
    isOffTopic: {
      type: 'boolean',
      description: 'true si la pregunta está fuera del ámbito matemático.',
    },
    topicBadge: {
      type: 'string',
      description: 'Tema matemático breve (ej: Álgebra, Trigonometría, Fuera de tema).',
    },
  },
  required: ['reply', 'formula', 'isOffTopic', 'topicBadge'],
} as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeHistory(raw: Array<{ role: 'user' | 'tutor'; text: string }> | undefined): string {
  if (!Array.isArray(raw) || raw.length === 0) return '';
  return raw
    .slice(-6)
    .map((item) => `${item.role === 'user' ? 'Alumno' : 'Tutor'}: ${item.text.slice(0, 400).replace(/\s+/g, ' ')}`)
    .join('\n');
}

const EXERCISE_GENERATE_SYSTEM = `Sos un profesor de matemática del cuadernillo "Matemática · Ingreso Terciario 2027" (Instituto Politécnico Superior, UNR, Argentina).
Tu tarea es INVENTAR un ejercicio original, claro y 100% correcto matemáticamente para el tema y dificultad indicados.

REGLAS:
1. Usá español rioplatense sencillo, apto para estudiantes que están arrancando desde cero o preparando el ingreso.
2. El ejercicio debe tener números limpios (enteros, fracciones simples o ángulos notables 30°/45°/60°/3-4-5) para que se pueda resolver con teclado rápido.
3. Generá entre 2 y 3 pasos cortos ("steps") que guíen el razonamiento en orden. Cada paso tiene:
   - "label": instrucción clara en español cotidiano explicando EXACTAMENTE qué tiene que escribir el alumno (ej: "1. Escribí la resta usando los dos números del enunciado", "2. Calculá esa cuenta adentro de las barras").
   - "placeholder": pista corta del tipo de respuesta en palabras simples SIN usar letras genéricas confusas como "a - b" ni regalar la respuesta real (ej: "escribí la resta con los números", "un número entero", "[desde; hasta]").
   - "hint": una pista muy fácil (como para un chico de 12 años) que destrabe el paso sin regalar el resultado final.
4. PROHIBIDO revelar la respuesta correcta en "statement", "label", "placeholder" o "hint".
5. "formulaLatex": expresión principal en LaTeX puro SIN signos $ (o "" si no aplica).
6. Verificá mentalmente TODAS tus cuentas antes de devolver el JSON.`;

const EXERCISE_GENERATE_SCHEMA = {
  type: 'object',
  properties: {
    statement: { type: 'string', description: 'Consigna clara en español sin revelar la solución.' },
    formulaLatex: { type: 'string', description: 'Expresión matemática principal en LaTeX sin signos $, o cadena vacía.' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          placeholder: { type: 'string' },
          hint: { type: 'string' }
        },
        required: ['label', 'placeholder', 'hint']
      }
    },
    finalLabel: { type: 'string', description: 'Etiqueta corta del campo de resultado final.' },
    finalPlaceholder: { type: 'string', description: 'Formato esperado SIN regalar la respuesta.' }
  },
  required: ['statement', 'formulaLatex', 'steps', 'finalLabel', 'finalPlaceholder']
} as const;

const EXERCISE_AUDIT_SYSTEM = `Sos un auditor pedagógico de matemática para el cuadernillo "Matemática · Ingreso Terciario 2027" (UNR, Argentina).
Primero RESOLVÉ el ejercicio vos mismo con rigor absoluto (o usá la SOLUCIÓN VERIFICADA si el sistema te la provee como referencia autoritativa). Después AUDITÁ paso a paso lo que escribió el estudiante y su respuesta final.

REGLAS:
1. Aceptá equivalencias matemáticas válidas (coma o punto decimal, fracciones equivalentes como 1/2 = 0.5 = 0,5, espacios distintos, "x=3" o "3", raíces escritas como sqrt(2) o √2, potencias como x^2 o x², intervalos con ; o ,).
2. PROHIBIDO marcar como correcto (ok: true) un placeholder o fórmula genérica con letras (ej: "a - b", "ax + b = c", "x", "...") cuando el ejercicio pide usar los números concretos. En ese caso marcá ok: false y decí amablemente: "Usá los números reales del problema, no letras genéricas".
3. RESPUESTAS "no sé", "no se", "ni idea", "?", "ayuda" o paso vacío: NUNCA retes ni digas solo "no pudiste". Al contrario: respondé con calidez ("Tranqui, está perfecto no saberlo todavía:") y EXPLICÁ paso por paso cómo se hace ese cálculo con los números reales del ejercicio en palabras simples (ej: "Si debés 3 y debés 5 más, en total debés 8, así que da -8").
4. Si un paso intermedio está vacío pero la respuesta final es correcta, felicitá por el resultado y sugerí escribir el paso la próxima vez.
5. Si hay un error, señalá exactamente en qué paso apareció primero ("firstMistakeStep", índice 0-based, o null si no hubo error de paso).
6. "verdict":
   - "correcto" (score 85–100): respuesta final correcta y planteo válido.
   - "casi" (score 50–84): buen planteo pero un pequeño error de signo, cálculo o formato.
   - "revisar" (score 0–49): escribió "no sé", falta el concepto clave o la respuesta está equivocada.
7. "stepFeedback": un objeto por cada paso del ejercicio (stepIndex 0..N-1), con "ok" booleano y "comment" claro y amable (máx. 28 palabras; si dijo "no sé", incluí el porqué y cómo resolver ese paso).
8. "lessonTakeaway": 1–2 oraciones cortas en español fácil (sin palabras difíciles sin traducir) explicando la regla clave y cómo pensarla.
9. "solutionLatex": resolución limpia en LaTeX puro SIN signos $ (máx. 1 línea o \\implies).
10. "nextChallengeTip": 1 consejo breve y motivador para el próximo ejercicio.
11. Hablá siempre en español rioplatense claro, cercano y respetuoso.`;

const EXERCISE_AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['correcto', 'casi', 'revisar'] },
    score: { type: 'integer', description: 'Puntaje de 0 a 100 (85-100 correcto, 50-84 casi, 0-49 revisar).' },
    headline: { type: 'string' },
    firstMistakeStep: { type: ['integer', 'null'] },
    stepFeedback: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stepIndex: { type: 'integer' },
          ok: { type: 'boolean' },
          comment: { type: 'string' }
        },
        required: ['stepIndex', 'ok', 'comment']
      }
    },
    lessonTakeaway: { type: 'string' },
    solutionLatex: { type: 'string' },
    nextChallengeTip: { type: 'string' }
  },
  required: [
    'verdict',
    'score',
    'headline',
    'firstMistakeStep',
    'stepFeedback',
    'lessonTakeaway',
    'solutionLatex',
    'nextChallengeTip'
  ]
} as const;

async function startServer() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use('/api/courses/ingest', express.json({ limit: '12mb' }));
  app.use(express.json({ limit: '4mb' }));

  const tutorLimiter = rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'RATE_LIMITED',
      message: 'Hiciste demasiadas consultas al tutor en un minuto. Esperá unos segundos y volvé a intentar.'
    }
  });

  const exerciseLimiter = rateLimit({
    windowMs: 60_000,
    limit: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'RATE_LIMITED',
      message: 'Alcanzaste el límite de ejercicios por minuto (25). Esperá unos segundos antes de continuar.'
    }
  });

  app.use('/api/tutor', tutorLimiter);
  app.use('/api/exercise', exerciseLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      engineReady: true,
      geminiConfigured: Boolean(getGeminiClient()),
      model: GEMINI_MODEL
    });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    const parsedBody = tutorRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: firstIssue?.message || 'Solicitud inválida para el tutor.'
      });
      return;
    }

    const body = parsedBody.data;
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'La clave de Gemini no está configurada en el servidor.',
      });
      return;
    }

    const ctxParts: string[] = [];
    if (body.sceneLabel) ctxParts.push(`Escena 3D activa: ${body.sceneLabel}`);
    if (body.context?.lessonTitle) ctxParts.push(`Lección actual: ${body.context.lessonTitle}`);
    if (body.context?.activeFormula) ctxParts.push(`Fórmula visible: ${body.context.activeFormula}`);
    if (body.context?.buildStepTitle) ctxParts.push(`Paso visual actual: ${body.context.buildStepTitle}`);
    if (body.context?.buildStepFormula) ctxParts.push(`Fórmula del paso: ${body.context.buildStepFormula}`);

    const historyText = sanitizeHistory(body.history);
    const simpleNote = body.simpleMode
      ? 'MODO EN FÁCIL ACTIVO (como para un chico de 12 años): usá palabras cotidianas, traducí cualquier término técnico del ingreso (ej: "no negativo" = "cero o positivo", "módulo" = "distancia sin signo"), oraciones muy cortas (máx. 15 palabras cada una) y un salto de línea \\n entre cada punto.'
      : '';
    const composedPrompt = [
      simpleNote,
      ctxParts.length > 0 ? `Contexto de estudio:\n${ctxParts.join('\n')}` : '',
      historyText ? `Conversación reciente:\n${historyText}` : '',
      `Pregunta del alumno:\n${body.message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: composedPrompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: TUTOR_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'El tutor de IA devolvió una respuesta vacía.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply?: unknown;
        formula?: unknown;
        isOffTopic?: unknown;
        topicBadge?: unknown;
      };

      const reply = typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Revisemos este problema paso a paso. ¿Qué dato te da el enunciado y qué incógnita buscás?';
      const formula = typeof parsed.formula === 'string' && parsed.formula.trim()
        ? parsed.formula.trim()
        : undefined;
      const isOffTopic = Boolean(parsed.isOffTopic);
      const topicBadge = typeof parsed.topicBadge === 'string' && parsed.topicBadge.trim()
        ? parsed.topicBadge.trim().slice(0, 32)
        : isOffTopic
          ? 'Fuera de tema'
          : 'Matemática';

      res.json({
        reply,
        formula,
        isOffTopic,
        topicBadge,
        source: 'gemini',
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Error desconocido al consultar Gemini';
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: detail,
      });
    }
  });

  app.post('/api/exercise/generate', async (req: Request, res: Response) => {
    const parsedBody = generateExerciseSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Tema o parámetros del ejercicio inválidos.'
      });
      return;
    }

    const { topicKey, difficulty, avoidStatements, preferAi, preferEngine } = parsedBody.data;
    const ai = getGeminiClient();

    // Estrategia híbrida inteligente:
    // - Sin API key, con preferEngine=true, o en facil/medio sin preferAi=true -> motor determinista (0 ms, 100% exactitud)
    // - Con API key en examen o preferAi=true -> Gemini con fallback automático al motor determinista
    const shouldUseEngineFirst = !ai || preferEngine || (difficulty !== 'examen' && !preferAi);

    if (shouldUseEngineFirst) {
      const verified = generateVerifiedExercise(topicKey, difficulty as ExerciseDifficulty, avoidStatements);
      registerExercise(verified.exercise.id, verified);
      res.json({ exercise: verified.exercise });
      return;
    }

    const bp = TOPIC_EXERCISE_BLUEPRINTS[topicKey];
    const avoid = avoidStatements
      .filter((s) => s.trim().length > 0)
      .slice(-5)
      .map((s) => `- ${s.slice(0, 140)}`);

    const diffDesc =
      difficulty === 'facil'
        ? 'Fácil (1–2 pasos cortos, ideal para ganar confianza desde cero).'
        : difficulty === 'examen'
          ? 'Nivel Examen (tipo Autoevaluación / Ingreso UNR, con un detalle o trampa clásica).'
          : 'Medio (nivel práctica regular del cuadernillo, 2–3 pasos).';

    const varietySeed = Math.floor(Math.random() * 10000);
    const prompt = [
      `Tema del cuadernillo: ${bp.label} (${bp.pages})`,
      `Contenidos del tema: ${bp.focusExamples}`,
      `Dificultad: ${diffDesc}`,
      `Variante sugerida #${varietySeed}: elegí números y tipo de consigna distintos a los ejemplos típicos.`,
      avoid.length > 0 ? `Evitá repetir estos enunciados recientes:\n${avoid.join('\n')}` : '',
      'Generá un único ejercicio nuevo y verificable.'
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction: EXERCISE_GENERATE_SYSTEM,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: EXERCISE_GENERATE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      if (rawText) {
        const parsed = JSON.parse(rawText) as unknown;
        const exercise = validateGeneratedExercise(parsed, topicKey, difficulty, 'gemini');
        if (exercise) {
          registerExercise(exercise.id);
          res.json({ exercise });
          return;
        }
      }
    } catch {
      // Fallback automático al motor determinista verificado
    }

    const fallback = generateVerifiedExercise(topicKey, difficulty as ExerciseDifficulty, avoidStatements);
    registerExercise(fallback.exercise.id, fallback);
    res.json({ exercise: fallback.exercise });
  });

  app.post('/api/exercise/audit', async (req: Request, res: Response) => {
    const parsedBody = auditExerciseSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Faltan datos válidos del ejercicio a auditar.'
      });
      return;
    }

    const { topicKey, exercise, userSteps, finalAnswer, handwritingImage } = parsedBody.data;
    const exerciseId = parsedBody.data.exerciseId || exercise?.id;
    const cleanSteps = userSteps.map((v) => v.trim());
    const cleanFinal = finalAnswer.trim();
    const hasTextAnswer = Boolean(cleanFinal) || cleanSteps.some((s) => Boolean(s));

    if (!hasTextAnswer && !handwritingImage) {
      res.status(400).json({
        error: 'EMPTY_ANSWER',
        message: 'Escribí al menos un paso, tu respuesta final o subí una foto de tu cuaderno antes de auditar.'
      });
      return;
    }

    const registered = getRegisteredExercise(exerciseId);
    const verified = registered?.verified;

    // Si no está registrado en el servidor, requerimos exercise válido y aplicamos filtro anti-proxy abierto
    if (!registered) {
      if (!exercise || !exercise.statement || exercise.steps.length === 0) {
        res.status(400).json({ error: 'MISSING_EXERCISE', message: 'Falta el ejercicio a auditar.' });
        return;
      }
      if (!isPlausibleMathStatement(exercise.statement)) {
        res.status(400).json({
          error: 'INVALID_MATH_STATEMENT',
          message: 'El enunciado enviado no corresponde a un ejercicio matemático válido.'
        });
        return;
      }
    }

    const ai = getGeminiClient();

    // Foto de cuaderno sin Gemini configurado -> mensaje amable indicando fallback por teclado
    if (handwritingImage && !ai) {
      res.status(503).json({
        error: 'HANDWRITING_REQUIRES_GEMINI',
        message:
          'La lectura de foto de cuaderno manuscrita requiere configurar GEMINI_API_KEY en el servidor. Podés transcribir tu resultado en los campos de texto para auditarlo gratis con el motor matemático local.'
      });
      return;
    }

    // Caso 1: Ejercicio verificado en registro y sin Gemini -> auditoría local instantánea (200)
    if (verified && !ai) {
      const audit = auditExerciseLocally(verified, cleanSteps, cleanFinal);
      res.json({ audit });
      return;
    }

    // Caso 2: Sin registro verificado y sin Gemini
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'Generá un ejercicio nuevo para auditarlo automáticamente con el motor matemático local.'
      });
      return;
    }

    const statement = verified?.exercise.statement ?? exercise?.statement ?? '';
    const formulaLatex = verified?.exercise.formulaLatex ?? exercise?.formulaLatex ?? '';
    const stepLabels = verified
      ? verified.exercise.steps.map((s) => s.label)
      : (exercise?.steps ?? []).map((s, idx) => (s.label?.trim() ? s.label.trim().slice(0, 120) : `Paso ${idx + 1}`));

    const bp = TOPIC_EXERCISE_BLUEPRINTS[topicKey];
    const workLines = stepLabels.map((label, idx) => `Paso ${idx} — ${label}: "${cleanSteps[idx] || '(vacío)'}"`);

    const referenceBlock = verified
      ? [
          'SOLUCIÓN VERIFICADA AUTORITATIVA (usala como verdad matemática absoluta; no contradigas estos resultados):',
          `- Pasos esperados: ${verified.expectedSteps.map((st, idx) => `Paso ${idx}: ${st}`).join(' | ')}`,
          `- Respuesta final esperada: ${verified.expectedAnswer}`,
          `- Resolución LaTeX: ${verified.solutionLatex}`
        ].join('\n')
      : '';

    const prompt = [
      `Tema: ${bp.label} (${bp.pages})`,
      `Enunciado: ${statement}`,
      formulaLatex ? `Fórmula (LaTeX): ${formulaLatex}` : '',
      referenceBlock,
      handwritingImage
        ? 'ADJUNTO MULTIMODAL: El estudiante subió una FOTO DE SU CUADERNO manuscrito. Leé cuidadosamente los pasos y el resultado final escritos en la foto para auditarlos (los campos de texto pueden estar vacíos o ser un complemento).'
        : '',
      `Trabajo del estudiante (teclado):\n${workLines.join('\n')}`,
      `Respuesta final del estudiante (teclado): "${cleanFinal || '(vacía)'}"`,
      verified
        ? 'Auditá el trabajo del estudiante comparando contra la solución verificada autoritativa.'
        : 'Resolvé el ejercicio primero, verificá cada cuenta y auditá lo que hizo el estudiante.'
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      let rawText = '';
      if (handwritingImage) {
        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: handwritingImage.mimeType,
                    data: handwritingImage.dataBase64
                  }
                }
              ]
            }
          ],
          config: {
            systemInstruction: EXERCISE_AUDIT_SYSTEM,
            responseMimeType: 'application/json',
            responseJsonSchema: EXERCISE_AUDIT_SCHEMA
          }
        });
        rawText = response.text?.trim() ?? '';
      } else {
        const interaction = await ai.interactions.create({
          model: GEMINI_MODEL,
          input: prompt,
          system_instruction: EXERCISE_AUDIT_SYSTEM,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EXERCISE_AUDIT_SCHEMA,
          },
          store: false,
        });
        rawText = interaction.output_text?.trim() ?? '';
      }

      if (rawText) {
        const parsed = JSON.parse(rawText) as unknown;
        const audit = validateAuditResult(parsed, stepLabels.length, verified ? 'hybrid' : 'gemini');
        if (audit) {
          res.json({ audit });
          return;
        }
      }

      if (verified && hasTextAnswer) {
        res.json({ audit: auditExerciseLocally(verified, cleanSteps, cleanFinal) });
        return;
      }

      res.status(502).json({
        error: 'INVALID_AUDIT_FORMAT',
        message: 'No pudimos interpretar la auditoría. Intentá de nuevo.',
      });
    } catch (err) {
      if (verified && hasTextAnswer) {
        res.json({ audit: auditExerciseLocally(verified, cleanSteps, cleanFinal) });
        return;
      }
      const detail = err instanceof Error ? err.message : 'Error al auditar con Gemini.';
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: detail,
      });
    }
  });

  const CourseIngestRequestSchema = z.object({
    title: z.string().trim().max(120).optional(),
    institution: z.string().trim().max(120).optional(),
    career: z.string().trim().max(120).optional(),
    branch: EngineeringBranchSchema.optional(),
    level: EngineeringLevelSchema.optional(),
    pedagogyStyle: PedagogyStyleSchema.optional(),
    sourceLabel: z.string().trim().max(120).optional(),
    rawText: z.string().max(120000).optional(),
    file: z
      .object({
        name: z.string().trim().max(160),
        mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/markdown']),
        dataBase64: z.string().min(10).max(11_000_000)
      })
      .optional()
  });

  app.post('/api/courses/ingest', async (req: Request, res: Response) => {
    const parsedBody = CourseIngestRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: 'INVALID_INGEST_PAYLOAD',
        message: 'Revisá los datos del material enviado (título, texto o archivo PDF/imagen).'
      });
      return;
    }

    const payload = parsedBody.data;
    const rawText = (payload.rawText ?? '').trim();
    const file = payload.file;

    if (!rawText && !file) {
      res.status(400).json({
        error: 'EMPTY_MATERIAL',
        message: 'Pegá el programa/apunte o subí un archivo PDF/imagen para compilar el curso.'
      });
      return;
    }

    // Si el archivo es texto/markdown, decodificarlo para que funcione incluso sin Gemini
    let decodedText = rawText;
    if (file && (file.mimeType === 'text/plain' || file.mimeType === 'text/markdown')) {
      try {
        const textFromFile = Buffer.from(file.dataBase64, 'base64').toString('utf8');
        decodedText = [rawText, textFromFile].filter(Boolean).join('\n\n').trim();
      } catch {
        // ignore decode issue
      }
    }

    const ai = getGeminiClient();

    // Si hay Gemini configurado, usar compilación multimodal completa (PDF/imágenes/texto)
    if (ai) {
      try {
        const prompt = buildCourseIngestPrompt({
          title: payload.title || file?.name.replace(/\.[^.]+$/, ''),
          institution: payload.institution,
          career: payload.career,
          branch: payload.branch,
          level: payload.level,
          pedagogyStyle: payload.pedagogyStyle,
          sourceLabel: payload.sourceLabel || file?.name || payload.title
        });

        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
          { text: decodedText ? `${prompt}\n\nMATERIAL DE ESTUDIO:\n${decodedText.slice(0, 60000)}` : prompt }
        ];
        if (file && (file.mimeType === 'application/pdf' || file.mimeType.startsWith('image/'))) {
          parts.push({
            inlineData: {
              mimeType: file.mimeType,
              data: file.dataBase64
            }
          });
        }

        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json'
          }
        });

        const textOut = response.text?.trim() ?? '';
        if (textOut) {
          const parsedJson = JSON.parse(textOut) as unknown;
          const validated = validateCoursePack(parsedJson);
          if (validated.ok) {
            res.json({ pack: { ...validated.pack, builtIn: false }, mode: 'gemini' });
            return;
          }
        }
      } catch {
        // Fallback determinístico si hay texto disponible
      }
    }

    if (decodedText) {
      const pack = compileMaterialHeuristically({
        title: payload.title || file?.name.replace(/\.[^.]+$/, '') || 'Curso desde material',
        institution: payload.institution,
        career: payload.career,
        branch: payload.branch,
        level: payload.level,
        pedagogyStyle: payload.pedagogyStyle,
        sourceLabel: payload.sourceLabel || file?.name || payload.title,
        rawText: decodedText
      });
      res.json({ pack, mode: 'local-heuristic' });
      return;
    }

    res.status(503).json({
      error: 'PDF_REQUIRES_GEMINI',
      message:
        'Para analizar archivos PDF o fotos de pizarrón automáticamente configurá GEMINI_API_KEY en el servidor. También podés pegar el índice o texto del apunte para compilarlo gratis al instante.'
    });
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RatioPrima server listening on http://localhost:${PORT} (model: ${GEMINI_MODEL})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RatioPrima server:', err);
  process.exit(1);
});
