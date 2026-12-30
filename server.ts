import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  TOPIC_EXERCISE_BLUEPRINTS,
  isValidDifficulty,
  isValidTopicKey,
  validateAuditResult,
  validateGeneratedExercise,
  type ExerciseDifficulty
} from './src/lib/aiExercise.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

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

interface TutorRequestBody {
  message?: string;
  simpleMode?: boolean;
  sceneLabel?: string;
  context?: {
    lessonTitle?: string;
    activeFormula?: string;
    buildStepTitle?: string;
    buildStepFormula?: string;
  };
  history?: Array<{ role: 'user' | 'tutor'; text: string }>;
}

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

function sanitizeHistory(raw: TutorRequestBody['history']): string {
  if (!Array.isArray(raw) || raw.length === 0) return '';
  return raw
    .slice(-6)
    .filter((item) => item && typeof item.text === 'string' && (item.role === 'user' || item.role === 'tutor'))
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
Primero RESOLVÉ el ejercicio vos mismo con rigor absoluto. Después AUDITÁ paso a paso lo que escribió el estudiante y su respuesta final.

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
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(getGeminiClient()),
    });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as TutorRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'MISSING_MESSAGE', message: 'Escribí una pregunta matemática.' });
      return;
    }

    if (message.length > 800) {
      res.status(400).json({ error: 'MESSAGE_TOO_LONG', message: 'La pregunta es demasiado larga (máximo 800 caracteres).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'La clave de Gemini no está configurada en el servidor.',
      });
      return;
    }

    const ctxParts: string[] = [];
    if (body.sceneLabel) ctxParts.push(`Escena 3D activa: ${String(body.sceneLabel).slice(0, 120)}`);
    if (body.context?.lessonTitle) ctxParts.push(`Lección actual: ${String(body.context.lessonTitle).slice(0, 140)}`);
    if (body.context?.activeFormula) ctxParts.push(`Fórmula visible: ${String(body.context.activeFormula).slice(0, 200)}`);
    if (body.context?.buildStepTitle) ctxParts.push(`Paso visual actual: ${String(body.context.buildStepTitle).slice(0, 140)}`);
    if (body.context?.buildStepFormula) ctxParts.push(`Fórmula del paso: ${String(body.context.buildStepFormula).slice(0, 200)}`);

    const historyText = sanitizeHistory(body.history);
    const simpleNote = body.simpleMode
      ? 'MODO EN FÁCIL ACTIVO (como para un chico de 12 años): usá palabras cotidianas, traducí cualquier término técnico del ingreso (ej: "no negativo" = "cero o positivo", "módulo" = "distancia sin signo"), oraciones muy cortas (máx. 15 palabras cada una) y un salto de línea \\n entre cada punto.'
      : '';
    const composedPrompt = [
      simpleNote,
      ctxParts.length > 0 ? `Contexto de estudio:\n${ctxParts.join('\n')}` : '',
      historyText ? `Conversación reciente:\n${historyText}` : '',
      `Pregunta del alumno:\n${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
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
    const body = (req.body ?? {}) as {
      topicKey?: unknown;
      difficulty?: unknown;
      avoidStatements?: unknown;
    };

    if (!isValidTopicKey(body.topicKey)) {
      res.status(400).json({ error: 'INVALID_TOPIC', message: 'Tema del cuadernillo inválido.' });
      return;
    }

    const difficulty: ExerciseDifficulty = isValidDifficulty(body.difficulty) ? body.difficulty : 'medio';
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'La clave de Gemini no está configurada en el servidor.',
      });
      return;
    }

    const bp = TOPIC_EXERCISE_BLUEPRINTS[body.topicKey];
    const avoid = Array.isArray(body.avoidStatements)
      ? body.avoidStatements
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(-5)
          .map((s) => `- ${s.slice(0, 140)}`)
      : [];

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
        model: 'gemini-3.5-flash-lite',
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
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'La IA devolvió un ejercicio vacío. Intentá de nuevo.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as unknown;
      const exercise = validateGeneratedExercise(parsed, body.topicKey, difficulty);
      if (!exercise) {
        res.status(502).json({
          error: 'INVALID_EXERCISE_FORMAT',
          message: 'La IA devolvió un formato incompleto. Probá generar otro.',
        });
        return;
      }

      res.json({ exercise });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Error al generar ejercicio con Gemini.';
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: detail,
      });
    }
  });

  app.post('/api/exercise/audit', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      topicKey?: unknown;
      exercise?: {
        statement?: unknown;
        formulaLatex?: unknown;
        steps?: Array<{ label?: unknown }>;
      };
      userSteps?: unknown;
      finalAnswer?: unknown;
    };

    if (!isValidTopicKey(body.topicKey)) {
      res.status(400).json({ error: 'INVALID_TOPIC', message: 'Tema inválido.' });
      return;
    }

    const statement = typeof body.exercise?.statement === 'string' ? body.exercise.statement.trim() : '';
    const formulaLatex = typeof body.exercise?.formulaLatex === 'string' ? body.exercise.formulaLatex.trim() : '';
    const stepLabels = Array.isArray(body.exercise?.steps)
      ? body.exercise!.steps.slice(0, 4).map((s, idx) => (typeof s?.label === 'string' && s.label.trim() ? s.label.trim().slice(0, 120) : `Paso ${idx + 1}`))
      : [];
    const userSteps = Array.isArray(body.userSteps)
      ? body.userSteps.slice(0, 4).map((v) => (typeof v === 'string' ? v.trim().slice(0, 200) : ''))
      : [];
    const finalAnswer = typeof body.finalAnswer === 'string' ? body.finalAnswer.trim().slice(0, 240) : '';

    if (!statement || stepLabels.length === 0) {
      res.status(400).json({ error: 'MISSING_EXERCISE', message: 'Falta el ejercicio a auditar.' });
      return;
    }

    if (!finalAnswer && userSteps.every((s) => !s)) {
      res.status(400).json({ error: 'EMPTY_ANSWER', message: 'Escribí al menos un paso o tu respuesta final antes de auditar.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'La clave de Gemini no está configurada en el servidor.',
      });
      return;
    }

    const bp = TOPIC_EXERCISE_BLUEPRINTS[body.topicKey];
    const workLines = stepLabels.map((label, idx) => `Paso ${idx} — ${label}: "${userSteps[idx] || '(vacío)'}"`);

    const prompt = [
      `Tema: ${bp.label} (${bp.pages})`,
      `Enunciado: ${statement}`,
      formulaLatex ? `Fórmula (LaTeX): ${formulaLatex}` : '',
      `Trabajo del estudiante:\n${workLines.join('\n')}`,
      `Respuesta final del estudiante: "${finalAnswer || '(vacía)'}"`,
      'Resolvé el ejercicio primero, verificá cada cuenta y auditá lo que hizo el estudiante.'
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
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

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'El auditor de IA devolvió una respuesta vacía.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as unknown;
      const audit = validateAuditResult(parsed, stepLabels.length);
      if (!audit) {
        res.status(502).json({
          error: 'INVALID_AUDIT_FORMAT',
          message: 'No pudimos interpretar la auditoría. Intentá de nuevo.',
        });
        return;
      }

      res.json({ audit });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Error al auditar con Gemini.';
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: detail,
      });
    }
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
    console.log(`RatioPrima server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RatioPrima server:', err);
  process.exit(1);
});
