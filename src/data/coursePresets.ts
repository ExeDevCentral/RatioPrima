import { WORLDS } from './curriculum.ts';
import { CoursePackSchema, type CoursePack } from './coursePackSchema.ts';

export const UNR_COURSE_ID = 'unr-ingreso-2027';

export function buildUnrCoursePack(): CoursePack {
  return CoursePackSchema.parse({
    schemaVersion: 1,
    id: UNR_COURSE_ID,
    title: 'Matemática · Ingreso Terciario UNR 2027',
    shortTitle: 'Ingreso UNR 2027',
    institution: 'Politécnico · UNR',
    career: 'Pre-Universitario / Ingreso Ingeniería',
    branch: 'ingreso',
    level: 'pre-uni',
    pedagogyStyle: 'cuento-visual',
    description:
      'Cuadernillo completo de ingreso en orden exacto (pp. 3–49): reales, operaciones, trigonometría, álgebra, ecuaciones, inecuaciones, sistemas y simulacros.',
    sourceLabel: 'Cuadernillo UNR 2027',
    builtIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    units: WORLDS.map((w) => ({
      id: w.id,
      order: w.order,
      title: w.name,
      subtitle: w.subtitle,
      pagesRange: w.lessons[0]?.source || '',
      description: w.description,
      color: w.color,
      accent: w.accent,
      icon: w.icon,
      concepts: w.lessons.flatMap((l) => l.concepts).slice(0, 8),
      theory: w.lessons.flatMap((l) => l.theory).slice(0, 6),
      formulas: w.lessons.flatMap((l) => l.formulas).slice(0, 8),
      formulaStories: [],
      legacyLab: w.lessons[0]?.lab,
      legacyScene3d: w.lessons[0]?.scene3d,
      steps: w.lessons.flatMap((l) => l.steps).slice(0, 6),
      questions: w.lessons.flatMap((l) => l.questions),
      exerciseTemplates: []
    }))
  });
}

export const ANALISIS_1_PACK: CoursePack = CoursePackSchema.parse({
  schemaVersion: 1,
  id: 'analisis-matematico-1',
  title: 'Análisis Matemático I · Cálculo Diferencial e Integral',
  shortTitle: 'Análisis I',
  institution: 'Facultad de Ingeniería · Ciclo Básico',
  career: 'Todas las Ingenierías',
  branch: 'basicas',
  level: 'ciclo-basico',
  pedagogyStyle: 'intuitivo-formal',
  description:
    'Límites, continuidad, derivadas con recta tangente viva, optimización e integrales definidas con verificación simbólica en mathjs.',
  sourceLabel: 'Programa Análisis I',
  builtIn: true,
  createdAt: '2026-01-02T00:00:00.000Z',
  units: [
    {
      id: 'am1-limites',
      order: 1,
      title: 'Límites y Continuidad',
      subtitle: 'Comportamiento local y asíntotas',
      pagesRange: 'Unidad 1',
      description: 'Qué hace una función cuando x se acerca infinitamente a un punto, aunque nunca lo toque.',
      color: '#22d3ee',
      accent: '#0891b2',
      icon: 'orbit',
      concepts: ['Límite lateral', 'Indeterminación 0/0', 'Continuidad en un punto', 'Asíntotas'],
      theory: [
        {
          heading: 'La idea humana del límite',
          body: 'El límite no pregunta cuánto vale f(x) en el punto exacto a, sino a qué altura se acercan los vecinos muy próximos a a por izquierda y derecha.',
          note: 'Para que exista límite, ambos laterales deben coincidir en el mismo número finito.'
        }
      ],
      formulas: ['\\lim_{x \\to a} f(x) = L', '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1'],
      formulaStories: [
        {
          id: 'am1-f1',
          latex: '\\lim_{x \\to a} f(x) = L',
          title: 'Definición intuitiva de límite',
          spokenReading: 'El límite de f de x cuando x tiende a "a" es igual a L.',
          storyAnalogy: 'Imaginá caminar hacia un puente roto en x = a: aunque falte la tabla central, los dos lados apuntan a la misma altura L.',
          commonTrap: 'Confundir f(a) con el límite: una función puede tener límite L aunque f(a) no exista.',
          symbols: [
            { symbol: 'x → a', meaning: 'x se acerca a "a" sin ser necesariamente igual a "a"' },
            { symbol: 'L', meaning: 'altura objetivo a la que convergen los valores f(x)' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'plot2d',
        title: 'Curva y comportamiento local',
        subtitle: 'Ajustá los parámetros para ver cómo cambia el valor de la función cerca de cualquier punto',
        expression: 'a * x^2 + b * x + c',
        sliders: [
          { key: 'a', label: 'Curvatura a', min: -2, max: 2, step: 0.5, defaultValue: 0.5 },
          { key: 'b', label: 'Pendiente b', min: -3, max: 3, step: 0.5, defaultValue: 1 },
          { key: 'c', label: 'Altura c', min: -3, max: 3, step: 0.5, defaultValue: 0 }
        ]
      },
      steps: [
        { title: '1. Evaluar por sustitución directa', detail: 'Reemplazá x = a; si da número real finito, ya tenés el límite.' },
        { title: '2. Salvar 0/0', detail: 'Si aparece 0/0, factorizá numerador y denominador o racionalizá.' }
      ],
      questions: [
        {
          id: 'am1-q1',
          prompt: '¿Qué condición garantiza que exista el límite de f(x) cuando x → a?',
          options: [
            'Que los límites laterales izquierdo y derecho existan y sean iguales',
            'Que f(a) esté definida obligatoriamente',
            'Que la función sea positiva',
            'Que la derivada valga cero'
          ],
          correct: 0,
          explanation: 'El límite existe si y solo si ambos límites laterales convergen al mismo valor finito.',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'am1-tpl-lim',
          unitId: 'am1-limites',
          title: 'Límite polinómico directo',
          difficulty: 1,
          kind: 'algebraic',
          variables: {
            a: { min: 1, max: 5, step: 1 },
            b: { min: -4, max: 4, step: 1 },
            p: { min: 1, max: 4, step: 1 }
          },
          promptTemplate: 'Calculá lim (x → {{p}}) de ({{a}}x² + {{b}}x + 2)',
          latexTemplate: '\\lim_{x \\to {{p}}} ({{a}}x^2 + {{b}}x + 2)',
          answerExpr: '{{a}} * ({{p}})^2 + {{b}} * ({{p}}) + 2',
          stepsTemplates: [
            'Al ser un polinomio continuo, sustituí x = {{p}} directamente',
            'Evaluá {{a}}·({{p}})² + {{b}}·({{p}}) + 2'
          ],
          hint: 'Los polinomios son continuos en todo ℝ: el límite coincide con f(p).'
        }
      ]
    },
    {
      id: 'am1-derivadas',
      order: 2,
      title: 'Derivadas y Recta Tangente',
      subtitle: 'Tasa de cambio instantánea y reglas',
      pagesRange: 'Unidad 2',
      description: 'La derivada mide qué tan rápido cambia una magnitud en un instante exacto y da la pendiente de la tangente.',
      color: '#f59e0b',
      accent: '#d97706',
      icon: 'flame',
      concepts: ['Cociente incremental', 'Regla de la potencia', 'Regla de la cadena', 'Recta tangente'],
      theory: [
        {
          heading: 'Velocidad instantánea = Derivada',
          body: 'Si conocés tu posición x(t), la derivada x\'(t) es lo que marca el velocímetro en ese instante exacto.',
          note: 'Geométricamente, f\'(x₀) es la pendiente de la recta tangente a la curva en x₀.'
        }
      ],
      formulas: ["f'(x) = \\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}", '(x^n)\' = n x^{n-1}'],
      formulaStories: [
        {
          id: 'am1-f2',
          latex: "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
          title: 'Cociente incremental',
          spokenReading: 'f prima de x es el límite cuando el paso h tiende a cero del cambio en y dividido el paso h.',
          storyAnalogy: 'Medís cuánto subiste en un paso chiquitito h y lo dividís por h; cuando h se hace microscópico, obtenés la inclinación exacta.',
          commonTrap: 'Olvidar multiplicar por la derivada interna al aplicar la regla de la cadena.',
          symbols: [
            { symbol: 'h', meaning: 'incremento infinitesimal en la variable independiente' },
            { symbol: "f'(x)", meaning: 'pendiente instantánea de la curva en x' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'plot2d',
        title: 'Curva f(x) y su derivada f\'(x)',
        subtitle: 'Activá la tangente y mové x₀ para ver cómo cambia la inclinación en cada punto',
        expression: 'a * x^2 + b * x + c',
        showDerivative: true,
        sliders: [
          { key: 'a', label: 'a', min: -2, max: 2, step: 0.5, defaultValue: 1 },
          { key: 'b', label: 'b', min: -3, max: 3, step: 0.5, defaultValue: -1 },
          { key: 'x0', label: 'Punto x₀', min: -3, max: 3, step: 0.25, defaultValue: 1 }
        ]
      },
      steps: [
        { title: '1. Identificar la estructura', detail: '¿Es suma, producto, cociente o composición (cadena)?' },
        { title: '2. Aplicar reglas término a término', detail: 'Bajá el exponente multiplicando y restale 1 al exponente.' }
      ],
      questions: [
        {
          id: 'am1-q2',
          prompt: '¿Cuál es la derivada de f(x) = 3x² − 5x + 7?',
          options: ['6x − 5', '3x − 5', '6x + 7', '6x² − 5'],
          correct: 0,
          explanation: 'd/dx(3x²) = 6x, d/dx(−5x) = −5 y la derivada de la constante 7 es 0.',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'am1-tpl-deriv1',
          unitId: 'am1-derivadas',
          title: 'Derivada de polinomio cúbico',
          difficulty: 1,
          kind: 'derivative',
          variables: {
            a: { min: 1, max: 4, step: 1, nonZero: true },
            b: { min: -5, max: 5, step: 1, nonZero: true },
            c: { min: -6, max: 6, step: 1 }
          },
          promptTemplate: "Calculá f'(x) para f(x) = {{a}}x^3 + ({{b}})x^2 + ({{c}})x - 7",
          latexTemplate: 'f(x) = {{a}}x^3 + ({{b}})x^2 + ({{c}})x - 7',
          answerExpr: 'd/dx({{a}}*x^3 + ({{b}})*x^2 + ({{c}})*x - 7)',
          stepsTemplates: [
            'Derivá {{a}}x³ → 3·{{a}}x²',
            'Derivá {{b}}x² → 2·{{b}}x, {{c}}x → {{c}}, y -7 → 0'
          ],
          hint: 'Aplicá (x^n)\' = n·x^(n-1) en cada término.'
        }
      ]
    },
    {
      id: 'am1-integrales',
      order: 3,
      title: 'Integrales y Área Bajo la Curva',
      subtitle: 'Antiderivadas y Teorema Fundamental (Barrow)',
      pagesRange: 'Unidad 3',
      description: 'Integrar es acumular infinitos rectángulos finitos para hallar áreas, desplazamientos o trabajo físico.',
      color: '#34d399',
      accent: '#059669',
      icon: 'compass',
      concepts: ['Primitiva', 'Regla de Barrow', 'Sustitución', 'Área entre curvas'],
      theory: [
        {
          heading: 'Derivar e integrar son caminos inversos',
          body: 'Si la derivada te dice la velocidad a partir de la posición, la integral acumula la velocidad en el tiempo para devolver cuánto recorriste.',
          note: 'Regla de Barrow: ∫_a^b f(x) dx = F(b) − F(a).'
        }
      ],
      formulas: ['\\int_a^b f(x)\\,dx = F(b) - F(a)', '\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C'],
      formulaStories: [
        {
          id: 'am1-f3',
          latex: '\\int_a^b f(x)\\,dx = F(b) - F(a)',
          title: 'Regla de Barrow',
          spokenReading: 'La integral definida de f de x desde a hasta b es la primitiva evaluada en b menos en a.',
          storyAnalogy: 'El signo ∫ es una S estirada de "Suma": suma infinitas fetas de altura f(x) y ancho dx entre a y b.',
          commonTrap: 'Olvidar restar F(a) o invertir el orden de los extremos.',
          symbols: [
            { symbol: '∫', meaning: 'suma continua (S estilizada de Leibniz)' },
            { symbol: 'dx', meaning: 'ancho infinitesimal de cada rectángulo' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'plot2d',
        title: 'Acumulación de área bajo la curva',
        subtitle: 'Cambiá los parámetros para observar cómo crece el área acumulada',
        expression: 'a * x^2 + c',
        showIntegral: true,
        sliders: [
          { key: 'a', label: 'a', min: 0.25, max: 2, step: 0.25, defaultValue: 0.5 },
          { key: 'c', label: 'Base c', min: 0, max: 3, step: 0.5, defaultValue: 1 }
        ]
      },
      steps: [
        { title: '1. Buscar la primitiva F(x)', detail: 'Sumá 1 al exponente y dividí por el nuevo exponente.' },
        { title: '2. Evaluar F(b) − F(a)', detail: 'Aplicá Barrow respetando paréntesis.' }
      ],
      questions: [
        {
          id: 'am1-q3',
          prompt: '¿Cuánto vale ∫₀² 3x² dx?',
          options: ['8', '6', '12', '4'],
          correct: 0,
          explanation: 'La primitiva de 3x² es x³. Evaluando en [0, 2]: 2³ − 0³ = 8.',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'am1-tpl-int',
          unitId: 'am1-integrales',
          title: 'Integral definida polinómica',
          difficulty: 2,
          kind: 'algebraic',
          variables: {
            k: { min: 1, max: 5, step: 1 },
            b: { min: 1, max: 4, step: 1 }
          },
          promptTemplate: 'Calculá la integral definida ∫₀^{{b}} 2·{{k}}·x dx',
          latexTemplate: '\\int_0^{{{b}}} 2\\cdot {{k}} x\\,dx',
          answerExpr: '{{k}} * ({{b}})^2',
          stepsTemplates: [
            'La primitiva de 2·{{k}}·x es {{k}}·x²',
            'Aplicá Barrow: {{k}}·({{b}})² − {{k}}·0²'
          ],
          hint: 'La primitiva de 2kx es kx².'
        }
      ]
    }
  ]
});

export const ALGEBRA_LINEAL_PACK: CoursePack = CoursePackSchema.parse({
  schemaVersion: 1,
  id: 'algebra-lineal-ing',
  title: 'Álgebra y Geometría Analítica · Ingeniería',
  shortTitle: 'Álgebra Lineal',
  institution: 'Facultad de Ingeniería · Ciclo Básico',
  career: 'Todas las Ingenierías',
  branch: 'basicas',
  level: 'ciclo-basico',
  pedagogyStyle: 'intuitivo-formal',
  description:
    'Vectores en ℝ², ℝ³, producto escalar, matrices, determinantes y sistemas lineales visualizados en 3D.',
  sourceLabel: 'Guía Álgebra Lineal',
  builtIn: true,
  createdAt: '2026-01-03T00:00:00.000Z',
  units: [
    {
      id: 'alg-vectores',
      order: 1,
      title: 'Vectores en ℝ³ y Producto Escalar',
      subtitle: 'Módulo, ángulo y ortogonalidad',
      pagesRange: 'Unidad 1',
      description: 'Flechas en el espacio que modelan fuerzas, velocidades y direcciones.',
      color: '#a78bfa',
      accent: '#7c3aed',
      icon: 'cube',
      concepts: ['Componentes', 'Norma', 'Producto punto', 'Ortogonalidad'],
      theory: [
        {
          heading: '¿Para qué sirve el producto escalar u · v?',
          body: 'Mide cuánto apuntan dos vectores en la misma dirección. Si u · v = 0, los vectores forman exactamente 90° (son ortogonales).',
          note: 'En coordenadas: u · v = u_x v_x + u_y v_y + u_z v_z.'
        }
      ],
      formulas: ['\\vec{u} \\cdot \\vec{v} = u_x v_x + u_y v_y + u_z v_z', '\\|\\vec{u}\\| = \\sqrt{u_x^2 + u_y^2 + u_z^2}'],
      formulaStories: [
        {
          id: 'alg-f1',
          latex: '\\vec{u} \\cdot \\vec{v} = \\|\\vec{u}\\|\\|\\vec{v}\\|\\cos\\theta',
          title: 'Producto escalar geométrico',
          spokenReading: 'u punto v es el módulo de u por el módulo de v por el coseno del ángulo entre ambos.',
          storyAnalogy: 'Proyectá la sombra de u sobre v: si son perpendiculares no hay sombra y el producto vale 0.',
          commonTrap: 'El resultado del producto escalar es un NÚMERO (escalar), no un vector.',
          symbols: [
            { symbol: '·', meaning: 'producto escalar (devuelve un número real)' },
            { symbol: '‖u‖', meaning: 'longitud o norma euclidiana del vector u' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'space3d',
        title: 'Vectores u y v en ℝ³',
        subtitle: 'Modificá las coordenadas de u para ver cómo cambian su norma y el producto escalar u·v',
        vectors3d: [
          { label: 'u', coords: [2, 1, 1], color: '#22d3ee' },
          { label: 'v', coords: [-1, 2, 0], color: '#f59e0b' }
        ],
        sliders: [
          { key: 'ux', label: 'u_x', min: -3, max: 3, step: 0.5, defaultValue: 2 },
          { key: 'uy', label: 'u_y', min: -3, max: 3, step: 0.5, defaultValue: 1 },
          { key: 'uz', label: 'u_z', min: -3, max: 3, step: 0.5, defaultValue: 1 }
        ]
      },
      steps: [
        { title: '1. Multiplicar componente a componente', detail: 'x con x, y con y, z con z.' },
        { title: '2. Sumar los tres productos', detail: 'El resultado final es un escalar.' }
      ],
      questions: [
        {
          id: 'alg-q1',
          prompt: 'Si u = (2, 3, 0) y v = (-3, 2, 5), ¿cuánto vale u · v?',
          options: ['0 (son ortogonales)', '12', '-6', '10'],
          correct: 0,
          explanation: '2·(-3) + 3·2 + 0·5 = -6 + 6 + 0 = 0.',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'alg-tpl-dot',
          unitId: 'alg-vectores',
          title: 'Producto escalar en ℝ³',
          difficulty: 1,
          kind: 'vector_dot',
          variables: {
            ux: { min: -4, max: 4, step: 1 },
            uy: { min: -4, max: 4, step: 1 },
            uz: { min: -3, max: 3, step: 1 },
            vx: { min: -4, max: 4, step: 1 },
            vy: { min: -4, max: 4, step: 1 },
            vz: { min: -3, max: 3, step: 1 }
          },
          promptTemplate: 'Calculá el producto escalar u · v con u = ({{ux}}, {{uy}}, {{uz}}) y v = ({{vx}}, {{vy}}, {{vz}})',
          latexTemplate: '({{ux}}, {{uy}}, {{uz}}) \\cdot ({{vx}}, {{vy}}, {{vz}})',
          answerExpr: '({{ux}})*({{vx}}) + ({{uy}})*({{vy}}) + ({{uz}})*({{vz}})',
          stepsTemplates: [
            'Multiplicá pares: ({{ux}})({{vx}}) + ({{uy}})({{vy}}) + ({{uz}})({{vz}})',
            'Sumá los tres números respetando signos'
          ],
          hint: 'Multiplicá componente a componente y sumá.'
        }
      ]
    },
    {
      id: 'alg-matrices',
      order: 2,
      title: 'Matrices y Determinantes',
      subtitle: 'Invertibilidad y escala de áreas/volúmenes',
      pagesRange: 'Unidad 2',
      description: 'Una matriz transforma el espacio; su determinante te dice por cuánto estira áreas o si aplasta el espacio a cero.',
      color: '#38bdf8',
      accent: '#0284c7',
      icon: 'nexus',
      concepts: ['Determinante 2×2', 'Matriz inversa', 'Rango', 'Regla de Cramer'],
      theory: [
        {
          heading: 'Determinante = factor de escala',
          body: 'Si det(A) = 0, la transformación colapsa una dimensión y no se puede deshacer (no existe matriz inversa A⁻¹).',
          note: 'En 2×2: det([[a, b], [c, d]]) = ad − bc.'
        }
      ],
      formulas: ['\\det\\begin{pmatrix}a & b \\\\ c & d\\end{pmatrix} = ad - bc'],
      formulaStories: [],
      visualBinding: {
        primitive: 'symbolic_steps',
        title: 'Evaluador de Determinante 2×2',
        subtitle: 'Cambiá los coeficientes y verificá cuándo la matriz deja de ser invertible (det = 0)',
        expression: 'a * d - b * c',
        sliders: [
          { key: 'a', label: 'a', min: -4, max: 4, step: 1, defaultValue: 3 },
          { key: 'b', label: 'b', min: -4, max: 4, step: 1, defaultValue: 1 },
          { key: 'c', label: 'c', min: -4, max: 4, step: 1, defaultValue: 2 },
          { key: 'd', label: 'd', min: -4, max: 4, step: 1, defaultValue: 4 }
        ]
      },
      steps: [
        { title: '1. Diagonal principal', detail: 'Multiplicá a · d.' },
        { title: '2. Restar diagonal secundaria', detail: 'Restá b · c.' }
      ],
      questions: [
        {
          id: 'alg-q2',
          prompt: '¿Cuándo una matriz cuadrada A tiene inversa A⁻¹?',
          options: ['Cuando det(A) ≠ 0', 'Cuando det(A) = 0', 'Solo si todos sus elementos son positivos', 'Siempre'],
          correct: 0,
          explanation: 'Una matriz cuadrada es invertible si y solo si su determinante es distinto de cero.',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'alg-tpl-det',
          unitId: 'alg-matrices',
          title: 'Determinante 2×2',
          difficulty: 1,
          kind: 'matrix_det',
          variables: {
            a: { min: -5, max: 6, step: 1 },
            b: { min: -5, max: 5, step: 1 },
            c: { min: -5, max: 5, step: 1 },
            d: { min: -5, max: 6, step: 1 }
          },
          promptTemplate: 'Calculá det(A) para A = [[{{a}}, {{b}}], [{{c}}, {{d}}]]',
          latexTemplate: '\\det \\begin{pmatrix} {{a}} & {{b}} \\\\ {{c}} & {{d}} \\end{pmatrix}',
          answerExpr: '({{a}})*({{d}}) - ({{b}})*({{c}})',
          stepsTemplates: ['Diagonal principal: ({{a}})·({{d}})', 'Restar secundaria: − ({{b}})·({{c}})'],
          hint: 'det = ad − bc.'
        }
      ]
    }
  ]
});

export const FISICA_1_PACK: CoursePack = CoursePackSchema.parse({
  schemaVersion: 1,
  id: 'fisica-1-mecanica',
  title: 'Física I · Mecánica Clásica y Ondas',
  shortTitle: 'Física I',
  institution: 'Facultad de Ingeniería · Ciclo Básico',
  career: 'Mecánica / Civil / Industrial / Electrónica',
  branch: 'mecanica',
  level: 'ciclo-basico',
  pedagogyStyle: 'intuitivo-formal',
  description:
    'Cinemática, Dinámica de Newton, Energía y Movimiento Armónico Simple con validación automática de unidades SI.',
  sourceLabel: 'Guía Física I',
  builtIn: true,
  createdAt: '2026-01-04T00:00:00.000Z',
  units: [
    {
      id: 'fis1-newton',
      order: 1,
      title: 'Dinámica y Leyes de Newton',
      subtitle: 'Fuerza neta, masa y aceleración (SI)',
      pagesRange: 'Unidad 1',
      description: 'Cómo las fuerzas cambian el estado de movimiento de un cuerpo.',
      color: '#fb7185',
      accent: '#e11d48',
      icon: 'scale',
      concepts: ['Diagrama de cuerpo libre', '2ª Ley de Newton', 'Unidades SI (N)', 'Rozamiento'],
      theory: [
        {
          heading: 'Primero el Diagrama de Cuerpo Libre',
          body: 'Nunca escribas una ecuación de Newton sin dibujar primero todas las fuerzas sobre el cuerpo y elegir un eje positivo.',
          note: '1 Newton = 1 kg·m/s². El sistema valida equivalencias de unidades SI.'
        }
      ],
      formulas: ['\\sum \\vec{F} = m \\cdot \\vec{a}', 'E_c = \\frac{1}{2} m v^2'],
      formulaStories: [
        {
          id: 'fis1-f1',
          latex: '\\sum \\vec{F} = m \\cdot \\vec{a}',
          title: 'Segunda Ley de Newton',
          spokenReading: 'La suma vectorial de todas las fuerzas es igual a la masa por la aceleración.',
          storyAnalogy: 'Empujar un carrito vacío (poca masa) acelera rápido; si lo llenás de libros (mucha masa), la misma fuerza acelera menos.',
          commonTrap: 'Poner el peso en kg en lugar de Newtons (P = m·g).',
          symbols: [
            { symbol: 'ΣF', meaning: 'fuerza resultante neta en Newtons (N)' },
            { symbol: 'm', meaning: 'masa inercial en kilogramos (kg)' },
            { symbol: 'a', meaning: 'aceleración en m/s²' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'story_diagram',
        title: 'Flujo de resolución de Dinámica',
        subtitle: 'Seguí los 3 bloques en orden para no perder ningún signo',
        diagramNodes: [
          { id: 'f1', label: '1. Cuerpo Libre', formula: 'Peso, Normal, Tensión, Roz.', meaning: 'Aislá el cuerpo y dibujá todas las fuerzas externas.' },
          { id: 'f2', label: '2. Suma por Ejes', formula: 'ΣFx = m·ax ; ΣFy = m·ay', meaning: 'Descomponé cada vector según los ejes elegidos.' },
          { id: 'f3', label: '3. Control SI', formula: 'kg · m/s² = N', meaning: 'Verificá signo, orden de magnitud y unidad física.' }
        ],
        sliders: []
      },
      steps: [
        { title: '1. Dibujar DCL', detail: 'Marcá todas las fuerzas actuantes.' },
        { title: '2. Plantear ΣF = m·a', detail: 'Sustituí en unidades SI.' }
      ],
      questions: [
        {
          id: 'fis1-q1',
          prompt: 'Si una fuerza neta de 20 N actúa sobre una masa de 4 kg, ¿cuál es su aceleración?',
          options: ['5 m/s²', '80 m/s²', '0.2 m/s²', '16 m/s²'],
          correct: 0,
          explanation: 'a = F / m = 20 N / 4 kg = 5 m/s².',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'fis1-tpl-newton',
          unitId: 'fis1-newton',
          title: 'Segunda Ley de Newton con unidades SI',
          difficulty: 1,
          kind: 'physics_unit',
          variables: {
            m: { min: 2, max: 15, step: 1 },
            a: { min: 1, max: 8, step: 1 }
          },
          promptTemplate: 'Una masa de {{m}} kg acelera a {{a}} m/s². Calculá la fuerza neta (podés responder en N o kN).',
          latexTemplate: 'F = {{m}}\\,\\text{kg} \\cdot {{a}}\\,\\text{m/s}^2',
          answerExpr: '{{m}} * {{a}}',
          answerUnit: 'N',
          stepsTemplates: ['Usá F = m · a', 'F = {{m}} kg · {{a}} m/s²'],
          hint: 'Recordá que 1000 N = 1 kN.'
        }
      ]
    },
    {
      id: 'fis1-ondas',
      order: 2,
      title: 'Movimiento Armónico y Ondas',
      subtitle: 'Amplitud, frecuencia angular y fase',
      pagesRange: 'Unidad 2',
      description: 'Osciladores masa-resorte, péndulos y ondas senoidales.',
      color: '#22d3ee',
      accent: '#0891b2',
      icon: 'orbit',
      concepts: ['Amplitud A', 'Frecuencia angular ω', 'Período T = 2π/ω', 'Fase inicial φ'],
      theory: [
        {
          heading: 'Una onda es un movimiento circular proyectado',
          body: 'Un punto girando en un círculo de radio A con velocidad angular ω proyecta exactamente la onda x(t) = A·sin(ωt + φ).',
          note: 'A mayor ω, la onda oscila más rápido (menor período T).'
        }
      ],
      formulas: ['x(t) = A \\sin(\\omega t + \\phi)', 'T = \\frac{2\\pi}{\\omega}'],
      formulaStories: [],
      visualBinding: {
        primitive: 'phasor_wave',
        title: 'Oscilador Armónico y Onda Viva',
        subtitle: 'Mové A, ω y φ para ver la relación directa entre el giro circular y la onda en el tiempo',
        expression: 'A * sin(w * t + phi)',
        sliders: [
          { key: 'A', label: 'Amplitud A', min: 0.5, max: 3, step: 0.25, defaultValue: 1.8, unit: 'm' },
          { key: 'w', label: 'Frecuencia ω', min: 0.5, max: 4, step: 0.25, defaultValue: 1.5, unit: 'rad/s' },
          { key: 'phi', label: 'Fase φ', min: -3.14, max: 3.14, step: 0.26, defaultValue: 0, unit: 'rad' }
        ]
      },
      steps: [],
      questions: [
        {
          id: 'fis1-q2',
          prompt: 'Si duplicás la frecuencia angular ω de una onda armónica, ¿qué ocurre con su período T?',
          options: ['Se reduce a la mitad', 'Se duplica', 'No cambia', 'Se cuadruplica'],
          correct: 0,
          explanation: 'Como T = 2π / ω, el período es inversamente proporcional a ω.',
          difficulty: 1
        }
      ],
      exerciseTemplates: []
    }
  ]
});

export const CIRCUITOS_SENALES_PACK: CoursePack = CoursePackSchema.parse({
  schemaVersion: 1,
  id: 'circuitos-y-senales',
  title: 'Circuitos Eléctricos y Señales · Fasores',
  shortTitle: 'Circuitos y Señales',
  institution: 'Facultad de Ingeniería · Ciclo Superior',
  career: 'Ingeniería Electrónica / Eléctrica / Sistemas',
  branch: 'electronica',
  level: 'ciclo-superior',
  pedagogyStyle: 'intuitivo-formal',
  description:
    'Números complejos aplicados a impedancias en corriente alterna, fasores y señales senoidales.',
  sourceLabel: 'Guía Circuitos CA',
  builtIn: true,
  createdAt: '2026-01-05T00:00:00.000Z',
  units: [
    {
      id: 'cs-fasores',
      order: 1,
      title: 'Complejos, Fasores e Impedancia',
      subtitle: 'De ecuaciones diferenciales a álgebra compleja',
      pagesRange: 'Unidad 1',
      description: 'Cómo los números complejos transforman capacitores e inductores en resistencias complejas Z = R + jX.',
      color: '#facc15',
      accent: '#ca8a04',
      icon: 'flame',
      concepts: ['Impedancia Z = R + jX', 'Fasor', 'Ley de Ohm en CA', 'Desfasaje'],
      theory: [
        {
          heading: '¿Por qué usamos j (o i) en circuitos?',
          body: 'Porque en corriente alterna las tensiones y corrientes están desfasadas 90°. El número imaginario j representa exactamente un giro de 90° en el plano fasorial.',
          note: 'En ingeniería eléctrica se escribe j para no confundir con la corriente i(t); el motor acepta tanto i como j.'
        }
      ],
      formulas: ['Z = R + jX', 'V = I \\cdot Z'],
      formulaStories: [
        {
          id: 'cs-f1',
          latex: 'Z = R + jX',
          title: 'Impedancia compleja',
          spokenReading: 'Zeta es igual a la resistencia real R más jota por la reactancia X.',
          storyAnalogy: 'R disipa energía en calor; jX almacena y devuelve energía en campos eléctricos o magnéticos con un cuarto de vuelta de retraso.',
          commonTrap: 'Sumar R + X como si fueran reales puros sin separar parte real e imaginaria.',
          symbols: [
            { symbol: 'R', meaning: 'resistencia óhmica (parte real)' },
            { symbol: 'jX', meaning: 'reactancia inductiva o capacitiva (parte imaginaria)' }
          ]
        }
      ],
      visualBinding: {
        primitive: 'phasor_wave',
        title: 'Fasor de Tensión CA y Onda Senoidal',
        subtitle: 'Ajustá amplitud Vp, frecuencia ω y ángulo de fase φ',
        expression: 'A * sin(w * t + phi)',
        sliders: [
          { key: 'A', label: 'Tensión Vp', min: 0.5, max: 3, step: 0.25, defaultValue: 2, unit: 'V' },
          { key: 'w', label: 'Frecuencia ω', min: 0.5, max: 4, step: 0.25, defaultValue: 2, unit: 'rad/s' },
          { key: 'phi', label: 'Desfasaje φ', min: -3.14, max: 3.14, step: 0.26, defaultValue: 0.78, unit: 'rad' }
        ]
      },
      steps: [],
      questions: [
        {
          id: 'cs-q1',
          prompt: 'Si dos impedancias Z₁ = 3 + 2j y Z₂ = 4 − 5j están en serie, ¿cuál es Z_eq?',
          options: ['7 − 3j', '7 + 7j', '12 − 10j', '1 − 3j'],
          correct: 0,
          explanation: 'En serie se suman parte real con real (3+4=7) e imaginaria con imaginaria (2−5=−3).',
          difficulty: 1
        }
      ],
      exerciseTemplates: [
        {
          id: 'cs-tpl-z',
          unitId: 'cs-fasores',
          title: 'Impedancia equivalente en serie',
          difficulty: 1,
          kind: 'complex',
          variables: {
            r1: { min: 1, max: 8, step: 1 },
            x1: { min: 1, max: 6, step: 1 },
            r2: { min: 1, max: 8, step: 1 },
            x2: { min: -6, max: 6, step: 1, nonZero: true }
          },
          promptTemplate: 'Calculá la impedancia serie Z_eq = Z₁ + Z₂ con Z₁ = {{r1}} + {{x1}}j y Z₂ = {{r2}} + ({{x2}})j',
          latexTemplate: 'Z_{eq} = ({{r1}} + {{x1}}j) + ({{r2}} + ({{x2}})j)',
          answerExpr: '({{r1}} + {{x1}}i) + ({{r2}} + ({{x2}})i)',
          stepsTemplates: [
            'Sumá resistencias (parte real): {{r1}} + {{r2}}',
            'Sumá reactancias (parte imaginaria): ({{x1}} + {{x2}})j'
          ],
          hint: 'Podés responder usando i o j (ej: 7 - 3j).'
        }
      ]
    }
  ]
});

export function getBuiltInCoursePacks(): CoursePack[] {
  return [buildUnrCoursePack(), ANALISIS_1_PACK, ALGEBRA_LINEAL_PACK, FISICA_1_PACK, CIRCUITOS_SENALES_PACK];
}
