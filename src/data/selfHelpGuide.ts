export interface StuckStep {
  step: number;
  title: string;
  question: string;
  action: string;
}

export interface MathTrap {
  id: string;
  title: string;
  wrongExample: string;
  rightExample: string;
  tip: string;
}

export interface CheatsheetCard {
  id: string;
  level: 'pre-uni' | 'universitario';
  category: string;
  title: string;
  formula: string;
  plainMeaning: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
}

export interface PomodoroPreset {
  id: string;
  label: string;
  minutes: number;
  hint: string;
}

export const STUCK_PROTOCOL_STEPS: StuckStep[] = [
  {
    step: 1,
    title: 'Respirá y traducí el enunciado',
    question: '¿Qué dato me dan y qué me están pidiendo encontrar exactamente?',
    action: 'Escribí en tu hoja "Datos:" y "Incógnita:" antes de hacer una sola cuenta.'
  },
  {
    step: 2,
    title: 'Identificá cada símbolo raro',
    question: '¿Hay algún símbolo (∈, ∀, √, ∑, ∫, ∇, ω) que no sabés cómo se lee?',
    action: 'Tocá "Símbolos" o "Fórmula en Cuento": nadie puede resolver algo que no sabe leer.'
  },
  {
    step: 3,
    title: 'Probá con un número chico',
    question: 'Si la expresión tiene letras (x, a, n), ¿qué pasa si probás con x = 2?',
    action: 'Reemplazar por un número simple te revela al instante si tu despeje tiene sentido.'
  },
  {
    step: 4,
    title: 'Pedí una pista, no la respuesta',
    question: '¿Qué primer paso te destraba para seguir solo?',
    action: 'Usá Alt+H (Pista) o el Tutor Socrático para recibir solo el empujón inicial.'
  }
];

export const CLASSIC_MATH_TRAPS: MathTrap[] = [
  {
    id: 'trap-square',
    title: 'Cuadrado de una suma',
    wrongExample: '(a + b)² = a² + b²',
    rightExample: '(a + b)² = a² + 2ab + b²',
    tip: 'Nunca "repartas" la potencia sobre una suma. Siempre aparece el doble producto 2ab.'
  },
  {
    id: 'trap-minus-paren',
    title: 'Menos adelante de un paréntesis',
    wrongExample: '-(x - 3) = -x - 3',
    rightExample: '-(x - 3) = -x + 3',
    tip: 'El signo menos cambia TODOS los signos que están adentro del paréntesis.'
  },
  {
    id: 'trap-ineq-neg',
    title: 'Inecuación con número negativo',
    wrongExample: '-2x < 6  ⇒  x < -3',
    rightExample: '-2x < 6  ⇒  x > -3',
    tip: 'Cuando pasás multiplicando o dividiendo un número NEGATIVO, se da vuelta el signo < / >.'
  },
  {
    id: 'trap-cancel-sum',
    title: 'Simplificar términos que están sumando',
    wrongExample: '(x + 4) / 4 = x + 1 (o x)',
    rightExample: '(x + 4) / 4 = x/4 + 1',
    tip: 'Solo podés tachar factores que multiplican a TODO el numerador y denominador.'
  },
  {
    id: 'trap-units',
    title: 'Mezclar unidades físicas (Ingeniería)',
    wrongExample: 'F = 500 g · 2 m/s² = 1000 N',
    rightExample: 'F = 0.5 kg · 2 m/s² = 1 N',
    tip: 'Pasá siempre todo al Sistema Internacional (kg, m, s, A, K) antes de reemplazar.'
  },
  {
    id: 'trap-domain',
    title: 'Dividir por cero o raíz par negativa',
    wrongExample: 'Simplificar (x²-1)/(x-1) sin aclarar x ≠ 1',
    rightExample: 'x + 1, con condición x ≠ 1',
    tip: 'Anotá el dominio permitido al principio: el denominador nunca puede valer 0.'
  }
];

export const SURVIVAL_CHEATSHEET: CheatsheetCard[] = [
  {
    id: 'cs-signos',
    level: 'pre-uni',
    category: 'Base',
    title: 'Regla de signos (× y ÷)',
    formula: '(+)(+) = +  |  (-)(-) = +  |  (+)(-) = -',
    plainMeaning: 'Signos iguales dan positivo; signos distintos dan negativo.'
  },
  {
    id: 'cs-potencias',
    level: 'pre-uni',
    category: 'Potencias',
    title: 'Producto y cociente de igual base',
    formula: 'aᵐ · aⁿ = aᵐ⁺ⁿ   |   aᵐ / aⁿ = aᵐ⁻ⁿ   |   a⁻ⁿ = 1/aⁿ',
    plainMeaning: 'Multiplicar suma exponentes; dividir resta; exponente negativo da vuelta la fracción.'
  },
  {
    id: 'cs-bhaskara',
    level: 'pre-uni',
    category: 'Ecuaciones',
    title: 'Fórmula cuadrática (Bhaskara)',
    formula: 'x = (-b ± √(b² - 4ac)) / (2a)',
    plainMeaning: 'El discriminante Δ = b² - 4ac te dice si hay 2 raíces (>0), 1 (=0) o ninguna real (<0).'
  },
  {
    id: 'cs-sohcahtoa',
    level: 'pre-uni',
    category: 'Trigonometría',
    title: 'SOH-CAH-TOA',
    formula: 'sen = Op/Hip  |  cos = Ady/Hip  |  tan = Op/Ady',
    plainMeaning: 'Solo vale en triángulos rectángulos (con un ángulo de 90°).'
  },
  {
    id: 'cs-derivadas',
    level: 'universitario',
    category: 'Cálculo',
    title: 'Derivadas esenciales',
    formula: "(xⁿ)' = n·xⁿ⁻¹  |  (eˣ)' = eˣ  |  (ln x)' = 1/x  |  (sen x)' = cos x",
    plainMeaning: 'Si hay función dentro de función f(g(x)), multiplicá por g\'(x) (regla de la cadena).'
  },
  {
    id: 'cs-integrales',
    level: 'universitario',
    category: 'Cálculo',
    title: 'Regla de Barrow',
    formula: '∫ₐᵇ f(x) dx = F(b) - F(a)',
    plainMeaning: 'Buscá una primitiva F(x) tal que F\'(x) = f(x) y evaluá techo menos piso.'
  },
  {
    id: 'cs-prefijos',
    level: 'universitario',
    category: 'Física / Ing.',
    title: 'Prefijos SI imprescindibles',
    formula: 'M = 10⁶  |  k = 10³  |  m = 10⁻³  |  μ = 10⁻⁶  |  n = 10⁻⁹',
    plainMeaning: '1 kW = 1000 W; 1 mA = 0.001 A; 1 μF = 10⁻⁶ F.'
  },
  {
    id: 'cs-simbolos',
    level: 'universitario',
    category: 'Notación',
    title: 'Diccionario express de símbolos',
    formula: '∀ (para todo) · ∃ (existe) · ∈ (pertenece) · ⇒ (entonces) · ⇔ (si y solo si)',
    plainMeaning: 'Traducí cada símbolo a palabras en voz alta antes de resolver.'
  }
];

export const PRE_EXAM_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-map',
    label: 'Recorrí todas las unidades en el orden exacto de mi cuadernillo/programa',
    detail: 'Sin saltear temas base que traban lo siguiente.'
  },
  {
    id: 'chk-errors',
    label: 'Vacié mi cola de errores en Práctica (Alt+N / Repasar errores)',
    detail: 'Los ejercicios que fallaste una vez son los que más puntos te dan si los dominás.'
  },
  {
    id: 'chk-fsrs',
    label: 'Completé mis tarjetas vencidas de repaso espaciado (FSRS)',
    detail: 'Asegura que las fórmulas queden en memoria de largo plazo.'
  },
  {
    id: 'chk-sim',
    label: 'Hice al menos 1 simulacro completo cronometrado sin mirar apuntes',
    detail: 'Entrena el manejo del tiempo y baja los nervios el día real.'
  },
  {
    id: 'chk-traps',
    label: 'Repasé las 6 trampas clásicas (signos, paréntesis, unidades SI, dominio)',
    detail: 'Evita perder puntos fáciles por distracciones.'
  },
  {
    id: 'chk-rest',
    label: 'Dormí bien la noche anterior (nada de estudiar hasta las 3 AM)',
    detail: 'Tu cerebro consolida matemática mientras dormís.'
  }
];

export const POMODORO_PRESETS: PomodoroPreset[] = [
  { id: 'sprint-15', label: 'Sprint 15 min', minutes: 15, hint: 'Ideal para arrancar cuando no tenés ganas.' },
  { id: 'focus-25', label: 'Foco 25 min', minutes: 25, hint: 'Bloque clásico: 1 tema o 10 ejercicios sin celular.' },
  { id: 'break-5', label: 'Pausa 5 min', minutes: 5, hint: 'Parate, tomá agua y mirá lejos de la pantalla.' }
];

export const KEYBOARD_SHORTCUTS = [
  { keys: 'Ctrl + K', action: 'Buscar cualquier tema, símbolo o fórmula' },
  { keys: 'Enter', action: 'Avanzar de paso y auditar en Práctica' },
  { keys: 'Alt + H', action: 'Abrir pista del paso actual sin ver la solución' },
  { keys: 'Alt + K', action: 'Marcar "no sé" para guardarlo en tu cola de repaso' },
  { keys: 'Alt + N', action: 'Generar ejercicio nuevo verificado al instante' },
  { keys: 'Alt + → / ←', action: 'Cambiar al tema siguiente o anterior del cuadernillo' }
];
