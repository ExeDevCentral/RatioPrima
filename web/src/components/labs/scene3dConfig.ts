import type { Lesson } from '../../data/types.ts';

export type Scene3DKind =
  | 'righttriangle3d'
  | 'sets3d'
  | 'powers3d'
  | 'helix3d'
  | 'cube3d'
  | 'parabola3d'
  | 'rational3d'
  | 'planes3d'
  | 'wave3d';

export interface SceneBuildStep {
  title: string;
  kidText: string;
  formula: string;
  focusBadge: string;
  laserColor: string;
}

/**
 * Guion de construcción "parte por parte" de cada escena.
 * Cada paso sincroniza el trazo láser 3D lento con la sub-fórmula de costado.
 */
export const SCENE_BUILD_STEPS: Partial<Record<Scene3DKind, SceneBuildStep[]>> = {
  righttriangle3d: [
    {
      title: '1. La hipotenusa H (dorado)',
      kidText:
        'Es el lado más largo y siempre está frente al ángulo recto de 90°. Acá además es el radio del círculo: el punto dorado la mantiene tensa.',
      formula: 'H = \\sqrt{\\textcolor{#22d3ee}{CA}^2 + \\textcolor{#fb7185}{CO}^2}',
      focusBadge: 'Hipotenusa',
      laserColor: '#fde047'
    },
    {
      title: '2. Los catetos CO y CA',
      kidText:
        'CO (rosa) está enfrente del ángulo α. CA (cian) es el que toca a α. Juntos forman el ángulo recto: son las sombras de la hipotenusa.',
      formula: '\\textcolor{#22d3ee}{CA} = H\\cos\\alpha,\\quad \\textcolor{#fb7185}{CO} = H\\operatorname{sen}\\alpha',
      focusBadge: 'Catetos',
      laserColor: '#fb7185'
    },
    {
      title: '3. Proyecciones sobre el círculo',
      kidText:
        'Si H = 1, la sombra horizontal mide exactamente cos α y la vertical sen α. Por eso el extremo de H recorre el círculo unitario.',
      formula: '(\\textcolor{#22d3ee}{\\cos\\alpha})^2 + (\\textcolor{#fb7185}{\\operatorname{sen}\\alpha})^2 = 1',
      focusBadge: 'Círculo unitario',
      laserColor: '#a78bfa'
    },
    {
      title: '4. La tangente como longitud real',
      kidText:
        'La tangente no es un cociente abstracto: es el segmento naranja sobre la recta x = H. Mide H·tan α. Cuando α → 90°, explota hacia arriba.',
      formula: '\\textcolor{#fb923c}{\\tan\\alpha} = \\dfrac{\\textcolor{#fb7185}{CO}}{\\textcolor{#22d3ee}{CA}} = \\dfrac{\\operatorname{sen}\\alpha}{\\cos\\alpha}',
      focusBadge: 'Tangente real',
      laserColor: '#fb923c'
    }
  ],
  sets3d: [
    {
      title: 'Anillo 1 (Verde): ℕ Naturales',
      kidText: 'Son los números de contar cosas con los dedos: 1, 2, 3, 4... No hay negativos ni comas.',
      formula: '\\textcolor{#34d399}{\\mathbb{N}} = \\{1, 2, 3, \\dots\\}',
      focusBadge: 'Contar',
      laserColor: '#34d399'
    },
    {
      title: 'Anillo 2 (Cian): ℤ Enteros',
      kidText: 'Metemos al 0 y a los negativos (-1, -2, -3...), como pisos del subsuelo o temperatura bajo cero.',
      formula: '\\mathbb{N} \\subset \\textcolor{#22d3ee}{\\mathbb{Z}} = \\{\\dots, -2, -1, 0, 1, 2, \\dots\\}',
      focusBadge: 'Restas y deudas',
      laserColor: '#22d3ee'
    },
    {
      title: 'Anillo 3 (Violeta): ℚ Racionales',
      kidText: 'Sumamos las fracciones y decimales (1/2, 0,75) para poder partir una pizza en pedazos.',
      formula: '\\mathbb{Z} \\subset \\textcolor{#a78bfa}{\\mathbb{Q}} = \\left\\{\\dfrac{p}{q}\\;\\middle|\\; p,q\\in\\mathbb{Z},\\; q\\neq 0\\right\\}',
      focusBadge: 'Fracciones',
      laserColor: '#a78bfa'
    },
    {
      title: 'Anillo 4 (Dorado): ℝ Reales + Distancia',
      kidText: 'Completamos con números infinitos como π y √2. La V rosa muestra la distancia |x - c|.',
      formula: '\\textcolor{#fb7185}{|x - c|} \\le r \\iff \\textcolor{#34d399}{c - r \\le x \\le c + r}',
      focusBadge: 'Reales y distancia',
      laserColor: '#fde047'
    }
  ],
  powers3d: [
    {
      title: 'Paso 1: a¹ (Una línea)',
      kidText: 'Elevar a la 1 es dejar el número tal cual: es solo una línea de largo "a".',
      formula: '\\textcolor{#22d3ee}{a^{1} = a}\\quad\\text{(1D: longitud)}',
      focusBadge: 'Dimensión 1',
      laserColor: '#22d3ee'
    },
    {
      title: 'Paso 2: a² (Un cuadrado)',
      kidText: 'Elevar al cuadrado (a × a) arma un piso plano cuadrado de ancho "a" y alto "a".',
      formula: '\\textcolor{#a78bfa}{a^{2} = a \\cdot a}\\quad\\text{(2D: área cuadrada)}',
      focusBadge: 'Dimensión 2',
      laserColor: '#a78bfa'
    },
    {
      title: 'Paso 3: a³ (Un cubo 3D)',
      kidText: 'Elevar al cubo (a × a × a) le da profundidad: ¡ahora tenés un dado o caja 3D!',
      formula: '\\textcolor{#fde047}{a^{3} = a \\cdot a \\cdot a} \\iff \\sqrt[3]{a^{3}} = a',
      focusBadge: 'Dimensión 3',
      laserColor: '#fde047'
    }
  ],
  cube3d: [
    {
      title: 'Pieza 1 (Cian): El cubo grande a³',
      kidText: 'Arrancamos con un cubo de lado "a". Pero si el lado mide (a + b), todavía falta mucho volumen.',
      formula: '(a+b)^3 = \\textcolor{#22d3ee}{a^3} + \\dots',
      focusBadge: 'Núcleo a³',
      laserColor: '#22d3ee'
    },
    {
      title: 'Pieza 2 (Verde): 3 placas planas a²b',
      kidText: 'Pegamos 3 placas de grosor "b" en tres caras del cubo grande.',
      formula: '(a+b)^3 = \\textcolor{#22d3ee}{a^3} + \\textcolor{#34d399}{3a^2b} + \\dots',
      focusBadge: '+ 3 placas a²b',
      laserColor: '#34d399'
    },
    {
      title: 'Pieza 3 (Violeta): 3 barras largas ab²',
      kidText: 'Rellenamos los 3 bordes que quedaron huecos con 3 barras alargadas.',
      formula: '(a+b)^3 = \\textcolor{#22d3ee}{a^3} + \\textcolor{#34d399}{3a^2b} + \\textcolor{#a78bfa}{3ab^2} + \\dots',
      focusBadge: '+ 3 barras ab²',
      laserColor: '#a78bfa'
    },
    {
      title: 'Pieza 4 (Dorado): El cubito b³',
      kidText: 'Cerramos la esquina con el cubito b³. Por eso (a+b)³ tiene 8 piezas y NO es solo a³ + b³.',
      formula: '(a+b)^3 = \\textcolor{#22d3ee}{a^3} + \\textcolor{#34d399}{3a^2b} + \\textcolor{#a78bfa}{3ab^2} + \\textcolor{#fde047}{b^3}',
      focusBadge: 'Cubo completo (8 piezas)',
      laserColor: '#fde047'
    }
  ],
  helix3d: [
    {
      title: 'Paso 1: El Círculo Unitario',
      kidText: 'Una rueda perfecta de radio 1 donde gira la aguja del ángulo.',
      formula: 'x^2 + y^2 = \\textcolor{#a78bfa}{1}',
      focusBadge: 'Rueda de radio 1',
      laserColor: '#a78bfa'
    },
    {
      title: 'Paso 2: El Triángulo adentro',
      kidText: 'La altura rosa es el SENO (arriba/abajo) y la base cian es el COSENO (izquierda/derecha).',
      formula: 'P(\\theta) = (\\textcolor{#22d3ee}{\\cos\\theta},\\; \\textcolor{#fb7185}{\\operatorname{sen}\\theta})',
      focusBadge: 'Triángulo interno',
      laserColor: '#fde047'
    },
    {
      title: 'Paso 3: La Hélice en 3D',
      kidText: 'Si la rueda avanza hacia adelante mientras gira, dibuja un resorte dorado en el espacio.',
      formula: '\\vec{r}(\\theta) = (\\textcolor{#22d3ee}{\\cos\\theta},\\; \\textcolor{#fb7185}{\\operatorname{sen}\\theta},\\; \\textcolor{#fde047}{\\theta})',
      focusBadge: 'Resorte 3D',
      laserColor: '#fde047'
    },
    {
      title: 'Paso 4: Ondas Seno y Coseno',
      kidText: 'Mirando el resorte desde el costado ves la onda del Seno; desde abajo ves la del Coseno.',
      formula: '\\text{Costado: } y = \\textcolor{#fb7185}{\\operatorname{sen}\\theta}\\quad\\text{Piso: } x = \\textcolor{#22d3ee}{\\cos\\theta}',
      focusBadge: 'Ondas proyectadas',
      laserColor: '#fb7185'
    }
  ],
  parabola3d: [
    {
      title: 'Paso 1: La curva cuadrática',
      kidText: 'La parábola representa el valor de ax² + bx + c mientras cambia x.',
      formula: 'f(x) = \\textcolor{#fde047}{ax^2 + bx + c}',
      focusBadge: 'Curva cuadrática',
      laserColor: '#fde047'
    },
    {
      title: 'Paso 2: El vértice y el eje',
      kidText: 'El vértice es el punto más alto o más bajo; el eje vertical muestra la simetría.',
      formula: 'x_v = -\\dfrac{b}{2a},\\quad \\Delta = b^2 - 4ac',
      focusBadge: 'Vértice y eje',
      laserColor: '#22d3ee'
    },
    {
      title: 'Paso 3: Las raíces reales',
      kidText: 'Las raíces aparecen donde la parábola cruza el eje x; el discriminante anticipa cuántas hay.',
      formula: '\\textcolor{#34d399}{x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}}',
      focusBadge: 'Raíces en y = 0',
      laserColor: '#34d399'
    }
  ],
  rational3d: [
    {
      title: 'Paso 1: El signo de la expresión',
      kidText: 'La superficie muestra dónde el cociente es positivo (arriba) o negativo (abajo).',
      formula: 'f(x) = \\dfrac{x - r}{x - m}\\quad (\\textcolor{#34d399}{+} \\text{ arriba},\\; \\textcolor{#fb923c}{-} \\text{ abajo})',
      focusBadge: 'Mapa de signos',
      laserColor: '#34d399'
    },
    {
      title: 'Paso 2: El denominador nulo',
      kidText: 'La pared roja marca el valor prohibido: allí la expresión no está definida porque no se divide por cero.',
      formula: '\\text{Denominador } x - m = 0 \\implies \\textcolor{#fb7185}{x \\neq m}',
      focusBadge: 'Muro prohibido',
      laserColor: '#fb7185'
    },
    {
      title: 'Paso 3: Raíz y solución',
      kidText: 'El punto donde el numerador se anula puede pertenecer a la solución si el denominador no se anula.',
      formula: '\\text{Numerador } x - r = 0 \\implies \\textcolor{#34d399}{x = r}',
      focusBadge: 'Cero válido',
      laserColor: '#34d399'
    }
  ],
  planes3d: [
    {
      title: 'Paso 1: Primera ecuación',
      kidText: 'Cada ecuación lineal en dos incógnitas dibuja una recta; en 3D se extiende como un plano.',
      formula: '\\textcolor{#22d3ee}{E_1:\\; y = x + 0{,}5}',
      focusBadge: 'Plano 1',
      laserColor: '#22d3ee'
    },
    {
      title: 'Paso 2: Segunda ecuación',
      kidText: 'La solución debe pertenecer a las dos ecuaciones al mismo tiempo.',
      formula: '\\textcolor{#a78bfa}{E_2:\\; y = m_2 x + b_2}',
      focusBadge: 'Plano 2',
      laserColor: '#a78bfa'
    },
    {
      title: 'Paso 3: Intersección',
      kidText: 'El cruce señala la solución única; planos paralelos no tienen cruce y coincidentes comparten infinitos puntos.',
      formula: '\\textcolor{#fde047}{x + 0{,}5 = m_2 x + b_2 \\implies (x^*, y^*)}',
      focusBadge: 'Recta intersección',
      laserColor: '#fde047'
    }
  ],
  wave3d: [
    {
      title: 'Paso 1: La superficie',
      kidText: 'La altura cambia según la distancia r al centro: cada punto codifica un valor.',
      formula: 'r = \\sqrt{x^2 + z^2}',
      focusBadge: 'Radio desde el origen',
      laserColor: '#22d3ee'
    },
    {
      title: 'Paso 2: La amplitud',
      kidText: 'La amplitud A regula cuánto sube y baja la onda con los haces láser.',
      formula: 'y(r) = \\textcolor{#fde047}{A}\\cdot\\operatorname{sen}(f\\cdot r)\\,e^{-r/6{,}5}',
      focusBadge: 'Amplitud láser',
      laserColor: '#fde047'
    },
    {
      title: 'Paso 3: La frecuencia',
      kidText: 'La frecuencia f regula cuántas crestas aparecen en el mismo espacio.',
      formula: 'y(r) = A\\cdot\\operatorname{sen}(\\textcolor{#a78bfa}{f}\\cdot r)\\,e^{-r/6{,}5}',
      focusBadge: 'Frecuencia radial',
      laserColor: '#a78bfa'
    }
  ]
};

export interface Scene3DMeta {
  title: string;
  shortLabel: string;
  subtitle: string;
  masterFormula: string;
  plainSummary: string;
  legend?: string;
  hint?: string;
  paramALabel: string;
  paramBLabel: string;
  defaultA: number;
  defaultB: number;
  minA: number;
  maxA: number;
  stepA: number;
  minB: number;
  maxB: number;
  stepB: number;
}

export const SCENE_ORDER: Scene3DKind[] = [
  'righttriangle3d',
  'helix3d',
  'cube3d',
  'powers3d',
  'sets3d',
  'parabola3d',
  'rational3d',
  'planes3d',
  'wave3d'
];

export const SCENE_META: Record<Scene3DKind, Scene3DMeta> = {
  righttriangle3d: {
    title: 'Triángulo Rectángulo 3D · Razones en vivo',
    shortLabel: '1. Triángulo y Sen/Cos',
    subtitle:
      'Arrastrá el punto dorado: la hipotenusa, los catetos y las razones se recalculan en tiempo real.',
    masterFormula:
      '\\textcolor{#fb7185}{\\operatorname{sen}\\alpha}=\\dfrac{CO}{H},\\;\\textcolor{#22d3ee}{\\cos\\alpha}=\\dfrac{CA}{H},\\;\\textcolor{#fb923c}{\\tan\\alpha}=\\dfrac{CO}{CA}',
    plainSummary: 'El ángulo α decide qué tan altos o anchos son los catetos dentro del círculo.',
    legend:
      'Dorado = H (hipotenusa/radio) · Rosa = CO (opuesto) · Cian = CA (adyacente) · Naranja = tan α',
    hint:
      'Arrastrá el punto dorado = cambiar α · fondo = rotar · botón "De Costado" = ver de perfil',
    paramALabel: 'ángulo α (°)',
    paramBLabel: 'escala k (H)',
    defaultA: 37,
    defaultB: 1,
    minA: 5,
    maxA: 85,
    stepA: 1,
    minB: 0.7,
    maxB: 1.25,
    stepB: 0.05
  },
  sets3d: {
    title: 'Anillos Numéricos & Módulo 3D',
    shortLabel: '5. Conjuntos ℕ⊂ℤ⊂ℚ⊂ℝ',
    subtitle: 'Inclusión ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ y cono de distancia |x - c| ≤ r',
    masterFormula:
      '\\textcolor{#34d399}{\\mathbb{N}} \\subset \\textcolor{#22d3ee}{\\mathbb{Z}} \\subset \\textcolor{#a78bfa}{\\mathbb{Q}} \\subset \\textcolor{#fde047}{\\mathbb{R}}',
    plainSummary: 'Cada anillo nace porque al anterior le faltaban respuestas a nuevas cuentas.',
    legend:
      'Anillos = ℕ (verde) ⊂ ℤ (cian) ⊂ ℚ (violeta) ⊂ ℝ (dorado) · V rosa = |x - c| · Barra verde = solución',
    paramALabel: 'centro c',
    paramBLabel: 'radio r',
    defaultA: 1.5,
    defaultB: 2.0,
    minA: -3,
    maxA: 3,
    stepA: 0.5,
    minB: 0.5,
    maxB: 3.5,
    stepB: 0.5
  },
  powers3d: {
    title: 'Geometría de Potencias & Raíces',
    shortLabel: '4. Potencias a¹→a³',
    subtitle: 'Del segmento a¹ al área a² y al volumen cúbico a³',
    masterFormula:
      '\\textcolor{#22d3ee}{a^1}\\;\\longrightarrow\\;\\textcolor{#a78bfa}{a^2 = a\\cdot a}\\;\\longrightarrow\\;\\textcolor{#fde047}{a^3 = a\\cdot a\\cdot a}',
    plainSummary: 'El exponente te dice en cuántas dimensiones estás construyendo la figura.',
    paramALabel: 'base a',
    paramBLabel: 'exponente',
    defaultA: 2.2,
    defaultB: 3,
    minA: 1.2,
    maxA: 3.2,
    stepA: 0.2,
    minB: 1,
    maxB: 3,
    stepB: 1
  },
  helix3d: {
    title: 'Hélice Trigonométrica 3D',
    shortLabel: '2. Hélice y Ondas',
    subtitle: 'Proyección espacial (cos θ, sen θ, θ): círculo unitario + ondas ortogonales',
    masterFormula:
      '\\vec{r}(\\theta) = (\\textcolor{#22d3ee}{\\cos\\theta},\\; \\textcolor{#fb7185}{\\operatorname{sen}\\theta},\\; \\textcolor{#fde047}{\\theta})',
    plainSummary: 'Tocá "De Costado": vas a ver el resorte 3D convertirse exactamente en la onda seno.',
    paramALabel: 'ángulo (°)',
    paramBLabel: 'vueltas',
    defaultA: 45,
    defaultB: 2.0,
    minA: 0,
    maxA: 360,
    stepA: 5,
    minB: 1,
    maxB: 3.5,
    stepB: 0.5
  },
  cube3d: {
    title: 'Cubo Binomial (a + b)³ Explotado',
    shortLabel: '3. Cubo (a+b)³',
    subtitle: '8 bloques 3D: a³ + 3a²b + 3ab² + b³ (por qué ≠ a³ + b³)',
    masterFormula:
      '(a+b)^3 = \\textcolor{#22d3ee}{a^3} + \\textcolor{#34d399}{3a^2b} + \\textcolor{#a78bfa}{3ab^2} + \\textcolor{#fde047}{b^3}',
    plainSummary: 'Separando las piezas ves con tus propios ojos por qué faltan 6 bloques si decís a³+b³.',
    paramALabel: 'lado a',
    paramBLabel: 'separación',
    defaultA: 2.2,
    defaultB: 0.85,
    minA: 1.4,
    maxA: 2.8,
    stepA: 0.2,
    minB: 0,
    maxB: 1.8,
    stepB: 0.1
  },
  parabola3d: {
    title: 'Paraboloide & Raíces Reales',
    shortLabel: '6. Parábola y Raíces',
    subtitle: 'Corte con el plano y = 0: Δ > 0 (2 raíces), Δ = 0 (1), Δ < 0 (0)',
    masterFormula:
      'f(x) = \\textcolor{#fde047}{ax^2 + bx + c},\\quad \\textcolor{#22d3ee}{\\Delta = b^2 - 4ac}',
    plainSummary: 'Las soluciones reales son exactamente los puntos verdes donde la curva corta el piso y = 0.',
    paramALabel: 'coeficiente a',
    paramBLabel: 'término c',
    defaultA: 0.45,
    defaultB: -1.8,
    minA: -0.8,
    maxA: 0.9,
    stepA: 0.05,
    minB: -3.0,
    maxB: 2.5,
    stepB: 0.2
  },
  rational3d: {
    title: 'Superficie de Signos & Asíntota',
    shortLabel: '7. Inecuación y Muro',
    subtitle: 'f(x) = (x - r) / (x - m): muro vertical en el denominador nulo',
    masterFormula:
      'f(x) = \\dfrac{x - \\textcolor{#34d399}{r}}{x - \\textcolor{#fb7185}{m}},\\quad \\textcolor{#fb7185}{x \\neq m}',
    plainSummary: 'La pared roja marca el valor prohibido donde dividirías por cero.',
    paramALabel: 'raíz r',
    paramBLabel: 'muro m',
    defaultA: 2.0,
    defaultB: -2.0,
    minA: -3.5,
    maxA: 3.5,
    stepA: 0.5,
    minB: -3.5,
    maxB: 3.5,
    stepB: 0.5
  },
  planes3d: {
    title: 'Planos & Rectas en el Espacio',
    shortLabel: '8. Sistemas de Planos',
    subtitle: 'Sistemas: secantes (1 sol.), paralelos (∅) o coincidentes (∞)',
    masterFormula:
      '\\begin{cases} \\textcolor{#22d3ee}{y = x + 0{,}5} \\\\ \\textcolor{#a78bfa}{y = m_2 x + b_2} \\end{cases}',
    plainSummary: 'Resolver un sistema es encontrar la línea dorada donde se cruzan las dos ecuaciones.',
    paramALabel: 'pendiente m₂',
    paramBLabel: 'desfase b₂',
    defaultA: -1.0,
    defaultB: 1.5,
    minA: -2.0,
    maxA: 2.0,
    stepA: 0.2,
    minB: -2.5,
    maxB: 2.5,
    stepB: 0.5
  },
  wave3d: {
    title: 'Campo de Onda Láser 3D',
    shortLabel: '9. Onda Láser',
    subtitle: 'Superficie paramétrica z = A·sen(f·r)·e^(-r/6.5) con haces tangentes',
    masterFormula:
      'y(r) = \\textcolor{#fde047}{A}\\cdot\\operatorname{sen}(\\textcolor{#a78bfa}{f}\\cdot r)\\,e^{-r/6{,}5}',
    plainSummary: 'Dos parámetros sencillos (A y f) dibujan una superficie ondulada completa en el espacio.',
    paramALabel: 'amplitud A',
    paramBLabel: 'frecuencia f',
    defaultA: 1.3,
    defaultB: 1.1,
    minA: 0.3,
    maxA: 2.4,
    stepA: 0.1,
    minB: 0.4,
    maxB: 2.2,
    stepB: 0.1
  }
};

function fmtComma(value: number, decimals = 2): string {
  const num = Number(value.toFixed(decimals));
  return String(num).replace('.', '{,}');
}

function fmtSignedComma(value: number, decimals = 2): string {
  const num = Number(value.toFixed(decimals));
  if (Math.abs(num) < 1e-9) return '+ 0';
  return num >= 0 ? `+ ${fmtComma(num, decimals)}` : `- ${fmtComma(Math.abs(num), decimals)}`;
}

export interface LiveSceneFormula {
  masterLatex: string;
  stepLatex: string;
  liveLatex: string;
  plainCue: string;
}

/**
 * Calcula la sustitución numérica viva que acompaña al costado a la construcción láser 3D.
 * Función pura y sin DOM: 100% testeable con `node --test`.
 */
export function computeLiveSceneFormula(
  kind: Scene3DKind,
  paramA: number,
  paramB: number,
  buildStep: number
): LiveSceneFormula {
  const meta = SCENE_META[kind];
  const steps = SCENE_BUILD_STEPS[kind] ?? [];
  const safeStep = steps.length > 0 ? Math.max(0, Math.min(steps.length - 1, buildStep)) : 0;
  const activeStep = steps[safeStep];
  const masterLatex = meta.masterFormula;
  const stepLatex = activeStep?.formula ?? meta.masterFormula;
  const plainCue = activeStep?.kidText ?? meta.plainSummary;

  switch (kind) {
    case 'righttriangle3d': {
      const deg = Math.max(2, Math.min(89, paramA));
      const rad = (deg * Math.PI) / 180;
      const H = paramB;
      const CO = H * Math.sin(rad);
      const CA = H * Math.cos(rad);
      return {
        masterLatex,
        stepLatex,
        liveLatex: `\\alpha=${fmtComma(deg, 1)}^\\circ:\\; \\textcolor{#fb7185}{CO=${fmtComma(CO)}},\\; \\textcolor{#22d3ee}{CA=${fmtComma(CA)}},\\; \\textcolor{#fde047}{H=${fmtComma(H)}}`,
        plainCue
      };
    }
    case 'sets3d': {
      const left = paramA - paramB;
      const right = paramA + paramB;
      return {
        masterLatex,
        stepLatex,
        liveLatex: `\\textcolor{#fb7185}{|x - (${fmtComma(paramA, 1)})|} \\le ${fmtComma(paramB, 1)} \\iff \\textcolor{#34d399}{x \\in [${fmtComma(left, 1)};\\; ${fmtComma(right, 1)}]}`,
        plainCue
      };
    }
    case 'powers3d': {
      const a = paramA;
      return {
        masterLatex,
        stepLatex,
        liveLatex: `\\textcolor{#22d3ee}{${fmtComma(a, 1)}^1=${fmtComma(a, 1)}},\\; \\textcolor{#a78bfa}{${fmtComma(a, 1)}^2=${fmtComma(a * a, 2)}},\\; \\textcolor{#fde047}{${fmtComma(a, 1)}^3=${fmtComma(a * a * a, 2)}}`,
        plainCue
      };
    }
    case 'cube3d': {
      const a = paramA;
      const b = 1.1;
      const total = Math.pow(a + b, 3);
      return {
        masterLatex,
        stepLatex,
        liveLatex: `a=${fmtComma(a, 1)},\\, b=1{,}1 \\implies \\textcolor{#22d3ee}{${fmtComma(a ** 3, 2)}}+\\textcolor{#34d399}{${fmtComma(3 * a * a * b, 2)}}+\\textcolor{#a78bfa}{${fmtComma(3 * a * b * b, 2)}}+\\textcolor{#fde047}{${fmtComma(b ** 3, 2)}}=${fmtComma(total, 2)}`,
        plainCue
      };
    }
    case 'helix3d': {
      const rad = (paramA * Math.PI) / 180;
      return {
        masterLatex,
        stepLatex,
        liveLatex: `\\theta=${fmtComma(paramA, 0)}^\\circ:\\; \\textcolor{#22d3ee}{\\cos\\theta=${fmtComma(Math.cos(rad))}},\\; \\textcolor{#fb7185}{\\operatorname{sen}\\theta=${fmtComma(Math.sin(rad))}},\\; \\text{vueltas}=${fmtComma(paramB, 1)}`,
        plainCue
      };
    }
    case 'parabola3d': {
      const coefA = Math.abs(paramA) < 0.08 ? 0.1 : paramA;
      const delta = -4 * coefA * paramB;
      let rootsText = '\\Delta < 0 \\text{ (sin raíces reales)}';
      if (Math.abs(delta) <= 0.01) {
        rootsText = `\\Delta = 0 \\text{ (1 raíz: } x = 0\\text{)}`;
      } else if (delta > 0) {
        const r = Math.sqrt(delta) / Math.abs(2 * coefA);
        rootsText = `\\textcolor{#34d399}{x_1=${fmtComma(-r)},\\; x_2=${fmtComma(r)}}`;
      }
      return {
        masterLatex,
        stepLatex,
        liveLatex: `f(x)=${fmtComma(coefA, 2)}x^2 ${fmtSignedComma(paramB, 1)} \\implies \\textcolor{#22d3ee}{\\Delta=${fmtComma(delta, 2)}} \\;(${rootsText})`,
        plainCue
      };
    }
    case 'rational3d': {
      return {
        masterLatex,
        stepLatex,
        liveLatex: `f(x)=\\dfrac{x - (${fmtComma(paramA, 1)})}{x - (${fmtComma(paramB, 1)})}\\quad (\\textcolor{#34d399}{\\text{cero } x=${fmtComma(paramA, 1)}},\\; \\textcolor{#fb7185}{\\text{muro } x\\neq ${fmtComma(paramB, 1)}})`,
        plainCue
      };
    }
    case 'planes3d': {
      if (Math.abs(paramA - 1) <= 0.05) {
        const same = Math.abs(paramB - 0.5) <= 0.05;
        return {
          masterLatex,
          stepLatex,
          liveLatex: same
            ? `m_2=${fmtComma(paramA, 1)},\\; b_2=${fmtComma(paramB, 1)} \\implies \\textcolor{#fde047}{\\text{Coincidentes (}\\infty\\text{ soluciones)}}`
            : `m_2=${fmtComma(paramA, 1)},\\; b_2=${fmtComma(paramB, 1)} \\implies \\textcolor{#fb7185}{\\text{Paralelos (}\\emptyset\\text{ sin cruce)}}`,
          plainCue
        };
      }
      const xi = (paramB - 0.5) / (1 - paramA);
      const yi = xi + 0.5;
      return {
        masterLatex,
        stepLatex,
        liveLatex: `m_2=${fmtComma(paramA, 1)},\\; b_2=${fmtComma(paramB, 1)} \\implies \\textcolor{#fde047}{P(${fmtComma(xi)},\\; ${fmtComma(yi)})}`,
        plainCue
      };
    }
    case 'wave3d':
    default: {
      return {
        masterLatex,
        stepLatex,
        liveLatex: `y(r)=\\textcolor{#fde047}{${fmtComma(paramA, 1)}}\\cdot\\operatorname{sen}(\\textcolor{#a78bfa}{${fmtComma(paramB, 1)}}\\,r)\\,e^{-r/6{,}5}`,
        plainCue
      };
    }
  }
}

/**
 * Escena sugerida para una lección. Una lección puede sobrescribirla con
 * `scene3d` para que el modelo 3D coincida exactamente con su tema.
 */
export function sceneForLesson(lesson: Lesson): Scene3DKind {
  if (lesson.scene3d && lesson.scene3d in SCENE_META) {
    return lesson.scene3d as Scene3DKind;
  }
  switch (lesson.worldId) {
    case 'reales':
      return 'sets3d';
    case 'operaciones':
      return 'powers3d';
    case 'trigonometria':
      return 'righttriangle3d';
    case 'algebra':
      return 'cube3d';
    case 'ecuaciones':
      return 'parabola3d';
    case 'inecuaciones':
      return 'rational3d';
    case 'sistemas':
      return 'planes3d';
    default:
      return 'wave3d';
  }
}

/** Mapea cada paso didáctico a la fase visual adecuada de su escena. */
export function sceneBuildStepForLesson(
  lesson: Lesson,
  activeStep: number,
  totalSteps = lesson.steps.length
): number {
  const buildSteps = SCENE_BUILD_STEPS[sceneForLesson(lesson)];
  if (!buildSteps?.length || buildSteps.length === 1) return 0;
  const lastLessonStep = Math.max(0, totalSteps - 1);
  const progress = lastLessonStep === 0 ? 0 : Math.max(0, Math.min(lastLessonStep, activeStep)) / lastLessonStep;
  return Math.round(progress * (buildSteps.length - 1));
}
