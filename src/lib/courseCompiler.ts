import {
  CoursePackSchema,
  type CoursePack,
  type CourseUnit,
  type EngineeringBranch,
  type EngineeringLevel,
  type ParametricExerciseTemplate,
  type PedagogyStyle,
  type VisualBinding
} from '../data/coursePackSchema.ts';

export interface MaterialIngestInput {
  title?: string;
  institution?: string;
  career?: string;
  branch?: EngineeringBranch;
  level?: EngineeringLevel;
  pedagogyStyle?: PedagogyStyle;
  sourceLabel?: string;
  rawText: string;
}

const UNIT_COLORS = [
  { color: '#22d3ee', accent: '#0891b2', icon: 'orbit' as const },
  { color: '#f59e0b', accent: '#d97706', icon: 'flame' as const },
  { color: '#34d399', accent: '#059669', icon: 'compass' as const },
  { color: '#a78bfa', accent: '#7c3aed', icon: 'cube' as const },
  { color: '#fb7185', accent: '#e11d48', icon: 'scale' as const },
  { color: '#38bdf8', accent: '#0284c7', icon: 'frontier' as const },
  { color: '#facc15', accent: '#ca8a04', icon: 'nexus' as const },
  { color: '#4ade80', accent: '#16a34a', icon: 'trophy' as const }
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'unidad';
}

function inferVisualBinding(title: string, body: string, formulas: string[]): VisualBinding {
  const text = `${title} ${body} ${formulas.join(' ')}`.toLowerCase();

  if (/(derivad|l[ií]mite|integral|funci[oó]n|recta tangente|curva|par[aá]bola|polinom)/.test(text)) {
    const isDeriv = /derivad|tangente/.test(text);
    const isInt = /integral|[aá]rea/.test(text);
    return {
      primitive: 'plot2d',
      title: `Gráfico interactivo — ${title}`,
      subtitle: isDeriv
        ? 'Mové a, b y x₀ para ver cómo cambia la curva y su recta tangente'
        : isInt
          ? 'Ajustá los parámetros y observá el área bajo la curva'
          : 'Explorá la función en tiempo real',
      expression: 'a * x^2 + b * x + c',
      showDerivative: isDeriv,
      showIntegral: isInt,
      sliders: [
        { key: 'a', label: 'Coeficiente a', min: -3, max: 3, step: 0.5, defaultValue: 1 },
        { key: 'b', label: 'Pendiente b', min: -4, max: 4, step: 0.5, defaultValue: 0 },
        { key: 'c', label: 'Desplazamiento c', min: -4, max: 4, step: 0.5, defaultValue: 0 }
      ]
    };
  }

  if (/(fasor|onda|senoid|frecuencia|arm[oó]nic|trigon|circuito|impedancia|corriente alterna)/.test(text)) {
    return {
      primitive: 'phasor_wave',
      title: `Fasor y Onda — ${title}`,
      subtitle: 'Cambiá amplitud A, frecuencia angular ω y fase φ para ver la señal viva',
      expression: 'A * sin(w * t + phi)',
      sliders: [
        { key: 'A', label: 'Amplitud A', min: 0.5, max: 3, step: 0.25, defaultValue: 1.5 },
        { key: 'w', label: 'Frecuencia ω', min: 0.5, max: 4, step: 0.25, defaultValue: 1.5, unit: 'rad/s' },
        { key: 'phi', label: 'Fase φ', min: -3.14, max: 3.14, step: 0.26, defaultValue: 0, unit: 'rad' }
      ]
    };
  }

  if (/(vector|matriz|determinante|espacio|plano|r3|autovalor|producto cruz|gradiente|superficie)/.test(text)) {
    return {
      primitive: 'space3d',
      title: `Espacio Vectorial 3D — ${title}`,
      subtitle: 'Rotá y ajustá los vectores para entender direcciones y proyecciones en el espacio',
      vectors3d: [
        { label: 'u', coords: [2, 1, 1], color: '#22d3ee' },
        { label: 'v', coords: [-1, 2, 1], color: '#f59e0b' }
      ],
      sliders: [
        { key: 'ux', label: 'u_x', min: -3, max: 3, step: 0.5, defaultValue: 2 },
        { key: 'uy', label: 'u_y', min: -3, max: 3, step: 0.5, defaultValue: 1 },
        { key: 'uz', label: 'u_z', min: -3, max: 3, step: 0.5, defaultValue: 1 }
      ]
    };
  }

  if (/(newton|fuerza|energ[ií]a|trabajo|cinem[aá]tica|termodin|balance|masa|flujo|kirchhoff|ohm)/.test(text)) {
    return {
      primitive: 'story_diagram',
      title: `Mapa de Causa y Efecto — ${title}`,
      subtitle: 'Tocá cada bloque para seguir la historia física paso a paso',
      diagramNodes: [
        { id: 'n1', label: '1. Datos y Sistema', formula: formulas[0] || 'Estado inicial', meaning: 'Identificá el sistema, ejes de referencia y unidades SI.' },
        { id: 'n2', label: '2. Ley Física', formula: formulas[1] || 'Ley de conservación', meaning: 'Aplicá la ecuación que conecta las magnitudes del problema.' },
        { id: 'n3', label: '3. Despeje y Control', formula: 'Resultado + Unidad SI', meaning: 'Despejá la incógnita y verificá el signo y las unidades.' }
      ],
      sliders: []
    };
  }

  return {
    primitive: 'symbolic_steps',
    title: `Laboratorio Simbólico — ${title}`,
    subtitle: 'Desarmá cada fórmula del apunte y probá valores numéricos al instante',
    expression: formulas[0] || 'a * x + b',
    sliders: [
      { key: 'a', label: 'a', min: -5, max: 5, step: 1, defaultValue: 2 },
      { key: 'b', label: 'b', min: -5, max: 5, step: 1, defaultValue: 3 }
    ]
  };
}

function extractFormulasFromText(text: string): string[] {
  const found = new Set<string>();
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Detecta bloques $...$ o líneas con '=' y operadores matemáticos
    const latexMatches = trimmed.matchAll(/\$([^$]{2,80})\$/g);
    for (const m of latexMatches) {
      if (m[1]) found.add(m[1].trim());
    }
    if (
      trimmed.length <= 72 &&
      /[=≈≤≥]/.test(trimmed) &&
      /[+\-*/^√∫∑∂α-ωπ]|\b(sin|cos|tan|lim|det)\b/i.test(trimmed) &&
      !trimmed.endsWith('.')
    ) {
      found.add(trimmed.replace(/^[-*•\d.)\s]+/, '').trim());
    }
  }
  return Array.from(found).slice(0, 6);
}

function buildDefaultTemplateForUnit(
  unitId: string,
  title: string,
  body: string
): ParametricExerciseTemplate {
  const text = `${title} ${body}`.toLowerCase();
  if (/derivad/.test(text)) {
    return {
      id: `${unitId}-tpl-deriv`,
      unitId,
      title: `Derivada polinómica (${title})`,
      difficulty: 1 as const,
      kind: 'derivative' as const,
      variables: {
        a: { min: 1, max: 6, step: 1, nonZero: true },
        b: { min: -5, max: 5, step: 1 }
      },
      promptTemplate: 'Calculá la derivada f\'(x) de f(x) = {{a}}x^2 + {{b}}x + 4',
      latexTemplate: 'f(x) = {{a}}x^2 + {{b}}x + 4',
      answerExpr: 'd/dx({{a}}*x^2 + {{b}}*x + 4)',
      stepsTemplates: [
        'Aplicá regla de la potencia en {{a}}x^2 → 2·{{a}}x',
        'La derivada de {{b}}x es {{b}} y la de la constante 4 es 0'
      ],
      hint: 'Recordá que d/dx(x^n) = n·x^(n-1).',
      takeaway: 'La derivada mide la pendiente instantánea término a término.'
    };
  }
  if (/matriz|determinante/.test(text)) {
    return {
      id: `${unitId}-tpl-det`,
      unitId,
      title: `Determinante 2×2 (${title})`,
      difficulty: 1 as const,
      kind: 'matrix_det' as const,
      variables: {
        a: { min: 1, max: 6, step: 1 },
        b: { min: -4, max: 4, step: 1 },
        c: { min: -4, max: 4, step: 1 },
        d: { min: 1, max: 6, step: 1 }
      },
      promptTemplate: 'Calculá el determinante de la matriz [[{{a}}, {{b}}], [{{c}}, {{d}}]]',
      latexTemplate: '\\det \\begin{pmatrix} {{a}} & {{b}} \\\\ {{c}} & {{d}} \\end{pmatrix}',
      answerExpr: '({{a}})*({{d}}) - ({{b}})*({{c}})',
      stepsTemplates: [
        'Producto diagonal principal: ({{a}})·({{d}})',
        'Restá la diagonal secundaria: - ({{b}})·({{c}})'
      ],
      hint: 'En 2×2 siempre es ad − bc.',
      takeaway: 'Si el determinante es 0, la matriz no es invertible.'
    };
  }
  if (/complej|fasor|impedancia/.test(text)) {
    return {
      id: `${unitId}-tpl-complex`,
      unitId,
      title: `Operación con complejos (${title})`,
      difficulty: 1 as const,
      kind: 'complex' as const,
      variables: {
        a: { min: 1, max: 5, step: 1 },
        b: { min: 1, max: 5, step: 1 },
        c: { min: 1, max: 4, step: 1 },
        d: { min: -4, max: 4, step: 1, nonZero: true }
      },
      promptTemplate: 'Sumá los números complejos z₁ = {{a}} + {{b}}i y z₂ = {{c}} + ({{d}})i',
      latexTemplate: 'z_1 + z_2 = ({{a}} + {{b}}i) + ({{c}} + ({{d}})i)',
      answerExpr: '({{a}} + {{b}}i) + ({{c}} + ({{d}})i)',
      stepsTemplates: [
        'Sumá las partes reales: {{a}} + {{c}}',
        'Sumá las partes imaginarias: ({{b}} + {{d}})i'
      ],
      hint: 'Parte real con real, parte imaginaria con imaginaria.',
      takeaway: 'Los complejos permiten operar fasores y ondas como álgebra simple.'
    };
  }
  if (/fuerza|newton|masa|aceleraci|cinem|energ|ohm|volt|corriente/.test(text)) {
    return {
      id: `${unitId}-tpl-phys`,
      unitId,
      title: `Cálculo con unidades SI (${title})`,
      difficulty: 1 as const,
      kind: 'physics_unit' as const,
      variables: {
        m: { min: 2, max: 12, step: 1 },
        a: { min: 2, max: 8, step: 1 }
      },
      promptTemplate: 'Un bloque de masa m = {{m}} kg acelera a a = {{a}} m/s². Calculá la fuerza neta F = m·a (en N).',
      latexTemplate: 'F = {{m}}\\,\\text{kg} \\cdot {{a}}\\,\\text{m/s}^2',
      answerExpr: '{{m}} * {{a}}',
      answerUnit: 'N',
      stepsTemplates: [
        'Identificá la 2ª Ley de Newton: F = m · a',
        'Reemplazá en unidades SI: {{m}} kg · {{a}} m/s²'
      ],
      hint: '1 N = 1 kg·m/s².',
      takeaway: 'Verificá siempre que masa esté en kg y aceleración en m/s².'
    };
  }
  return {
    id: `${unitId}-tpl-linear`,
    unitId,
    title: `Evaluación rápida (${title})`,
    difficulty: 1 as const,
    kind: 'algebraic' as const,
    variables: {
      a: { min: 2, max: 7, step: 1 },
      b: { min: -6, max: 6, step: 1 },
      x: { min: 1, max: 5, step: 1 }
    },
    promptTemplate: 'Evaluá la expresión P(x) = {{a}}x + ({{b}}) cuando x = {{x}}',
    latexTemplate: 'P({{x}}) = {{a}}({{x}}) + ({{b}})',
    answerExpr: '{{a}} * {{x}} + {{b}}',
    stepsTemplates: [
      'Sustituí x por {{x}}: {{a}}·{{x}} + ({{b}})',
      'Resolvé primero el producto y luego la suma'
    ],
    hint: 'Respetá la prioridad de multiplicación antes de sumar.',
    takeaway: 'Sustituir ordenadamente evita la mayoría de los errores de signo.'
  };
}

/**
 * Compilador determinístico (offline / fallback) que toma texto de un apunte,
 * programa de cátedra o guía de TP y produce un CoursePack válido respetando el orden original.
 */
export function compileMaterialHeuristically(input: MaterialIngestInput): CoursePack {
  const cleanText = input.rawText.replace(/\r\n/g, '\n').trim();
  const title = input.title?.trim() || 'Curso compilado desde material';
  const courseId = `${slugify(title)}-${Date.now().toString(36).slice(-4)}`;
  const level: EngineeringLevel = input.level ?? 'ciclo-basico';
  const pedagogyStyle: PedagogyStyle =
    input.pedagogyStyle ?? (level === 'pre-uni' ? 'cuento-visual' : 'intuitivo-formal');

  // Detectar encabezados de unidades/temas/capítulos manteniendo el orden exacto
  const headingRegex = /^(?:#{1,3}\s+|(?:unidad|tema|cap[ií]tulo|m[oó]dulo|tp|pr[aá]ctica)\s*\d+[:.\-\s]*)(.+)$/i;
  const lines = cleanText.split('\n');
  const rawSections: Array<{ heading: string; pages: string; lines: string[] }> = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const hMatch = trimmed.match(headingRegex);
    if (hMatch) {
      const pageMatch = trimmed.match(/(?:pp?\.?|p[aá]g(?:inas?)?\.?)\s*(\d+\s*[-–a]\s*\d+|\d+)/i);
      const cleanHeading = trimmed
        .replace(/^#{1,3}\s+/, '')
        .replace(/\(?(?:pp?\.?|p[aá]g(?:inas?)?\.?)\s*(\d+\s*[-–a]\s*\d+|\d+)\)?/i, '')
        .trim();
      rawSections.push({
        heading: cleanHeading || `Unidad ${rawSections.length + 1}`,
        pages: pageMatch ? `pp. ${pageMatch[1]}` : '',
        lines: []
      });
    } else {
      if (rawSections.length === 0) {
        rawSections.push({ heading: `Unidad 1 — ${title}`, pages: '', lines: [] });
      }
      rawSections[rawSections.length - 1].lines.push(trimmed);
    }
  }

  if (rawSections.length === 0) {
    rawSections.push({
      heading: `Unidad 1 — ${title}`,
      pages: '',
      lines: ['Contenido importado desde tu material de estudio.']
    });
  }

  const units: CourseUnit[] = rawSections.slice(0, 12).map((sec, index) => {
    const palette = UNIT_COLORS[index % UNIT_COLORS.length];
    const unitId = `${slugify(sec.heading)}-${index + 1}`;
    const bodyText = sec.lines.join('\n');
    const formulas = extractFormulasFromText(bodyText);
    const paragraphs = sec.lines.filter((l) => l.length > 20).slice(0, 4);

    const theory =
      paragraphs.length > 0
        ? paragraphs.map((p, idx) => ({
            heading: idx === 0 ? 'Idea central del apunte' : `Desarrollo ${idx + 1}`,
            body: p
          }))
        : [
            {
              heading: 'Resumen de la unidad',
              body: `Esta unidad corresponde a "${sec.heading}" siguiendo el orden exacto de tu material.`
            }
          ];

    const formulaStories = formulas.slice(0, 3).map((f, fIdx) => ({
      id: `${unitId}-fs-${fIdx + 1}`,
      latex: f,
      title: `Fórmula clave ${fIdx + 1}`,
      spokenReading: `Se lee paso a paso respetando el signo de igualdad en "${f}".`,
      storyAnalogy:
        pedagogyStyle === 'cuento-visual'
          ? 'Pensala como una receta con ingredientes: primero mirá qué entra a la derecha y qué sale a la izquierda.'
          : 'Identificá variables independientes, parámetros constantes y dominio de validez antes de despejar.',
      commonTrap: 'Revisá signos negativos, paréntesis y unidades antes de operar.',
      symbols: []
    }));

    const template = buildDefaultTemplateForUnit(unitId, sec.heading, bodyText);

    return {
      id: unitId,
      order: index + 1,
      title: sec.heading,
      subtitle: sec.pages ? `${input.career || 'Ingeniería'} · ${sec.pages}` : input.career || 'Ingeniería',
      pagesRange: sec.pages,
      description: paragraphs[0]?.slice(0, 160) || `Estudio estructurado de ${sec.heading}.`,
      color: palette.color,
      accent: palette.accent,
      icon: palette.icon,
      concepts: sec.lines
        .filter((l) => /^[-*•]\s+/.test(l))
        .map((l) => l.replace(/^[-*•]\s+/, '').slice(0, 48))
        .slice(0, 5),
      theory,
      formulas,
      formulaStories,
      visualBinding: inferVisualBinding(sec.heading, bodyText, formulas),
      steps: [
        {
          title: '1. Leer qué pide el apunte',
          detail: `Ubicá los conceptos centrales de ${sec.heading} y sus condiciones de validez.`
        },
        {
          title: '2. Desarmar las fórmulas',
          detail: formulas[0] ? `Fórmula principal detectada: ${formulas[0]}` : 'Identificá las relaciones entre magnitudes.'
        }
      ],
      questions: [
        {
          id: `${unitId}-q1`,
          prompt: `Según el orden de tu material, ¿qué unidad estás estudiando en el paso ${index + 1}?`,
          options: [
            sec.heading,
            'Un tema fuera del programa',
            'Solo repaso sin teoría',
            'Ninguna de las anteriores'
          ],
          correct: 0,
          explanation: `El curso respeta exactamente el orden del material subido: Unidad ${index + 1} es "${sec.heading}".`,
          difficulty: 1
        }
      ],
      exerciseTemplates: [template]
    };
  });

  return CoursePackSchema.parse({
    schemaVersion: 1,
    id: courseId,
    title,
    shortTitle: title.slice(0, 26),
    institution: input.institution?.trim() || 'Cátedra personalizada',
    career: input.career?.trim() || 'Ingeniería',
    branch: input.branch ?? 'basicas',
    level,
    pedagogyStyle,
    description: `Curso interactivo compilado automáticamente respetando el orden de ${units.length} unidades del material subido.`,
    sourceLabel: input.sourceLabel?.trim() || title,
    builtIn: false,
    createdAt: new Date().toISOString(),
    units
  });
}

/**
 * Prompt estricto para que Gemini multimodal compile un PDF/foto/apunte en un CoursePack JSON.
 */
export function buildCourseIngestPrompt(input: Omit<MaterialIngestInput, 'rawText'>): string {
  const styleDesc =
    input.pedagogyStyle === 'cuento-visual'
      ? 'Modo Pre-Universitario / Cuento Visual: explicaciones súper claras, analogías cotidianas para estudiantes jóvenes y desglose humano de cada símbolo.'
      : 'Modo Universitario / Ingeniería: mantiene desglose humano de símbolos raros (∇, ∫, ∑, ω) pero conserva rigor formal, hipótesis de teoremas y unidades SI.';

  return [
    'Eres el Compilador de Cátedra de RatioPrima (plataforma interactiva de matemática e ingeniería).',
    'Tu tarea es leer el material de estudio provisto y compilarlo en un objeto JSON estricto que cumpla el esquema CoursePack.',
    'REGLAS INQUEBRANTABLES:',
    '1. Respeta el ORDEN EXACTO de unidades/temas y rangos de páginas del material original. No inventes capítulos fuera del material.',
    `2. Estilo pedagógico: ${styleDesc}`,
    `3. Metadata objetivo: title="${input.title || 'Curso de Ingeniería'}", institution="${input.institution || 'Universidad'}", career="${input.career || 'Ingeniería'}", level="${input.level || 'ciclo-basico'}", branch="${input.branch || 'basicas'}".`,
    '4. Para cada unidad incluye: id (slug), order (1..N), title, subtitle, pagesRange, description, concepts[], theory[{heading, body, note?}], formulas[], formulaStories[{id, latex, title, spokenReading, storyAnalogy, commonTrap, symbols[{symbol, meaning}]}], visualBinding ({primitive: "plot2d"|"space3d"|"phasor_wave"|"story_diagram"|"symbolic_steps", title, subtitle, expression?, showDerivative?, showIntegral?, vectors3d?, diagramNodes?, sliders[]}), questions (mínimo 2 por unidad con 4 opciones reales del tema), y exerciseTemplates (mínimo 1 plantilla parametrizable verificable con mathjs usando {{var}} y kind: "algebraic"|"derivative"|"matrix_det"|"complex"|"vector_dot"|"physics_unit").',
    '5. Devuelve SOLO JSON válido, sin bloques markdown ni texto extra.'
  ].join('\n');
}
