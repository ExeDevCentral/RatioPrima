import type { Scene3DKind } from '../components/labs/scene3dConfig';

export interface KidSymbolEntry {
  token: string;
  latex?: string;
  accent?: string;
  reads: string;
  simple: string;
  example: string;
}

/**
 * Diccionario claro de siglas, letras y símbolos matemáticos
 * pensado para chicos de 12 años: sin jerga innecesaria.
 * Paleta de alto contraste pensada para buena visibilidad en pantalla oscura.
 */
export const KID_SYMBOLS: Record<string, KidSymbolEntry> = {
  N: {
    token: 'ℕ',
    latex: '\\mathbb{N}',
    accent: '#2dd4bf',
    reads: 'Naturales',
    simple: 'Los números que usás para contar cosas: 1, 2, 3, 4...',
    example: '3 ∈ ℕ (tres caramelos es un número natural).'
  },
  N0: {
    token: 'ℕ₀',
    latex: '\\mathbb{N}_0',
    accent: '#67e8f9',
    reads: 'Naturales con el cero',
    simple: 'Son todos los Naturales más el 0 (cero). Sirve para decir “no queda nada”.',
    example: '0 ∈ ℕ₀ (cero caramelos en la mano).'
  },
  Z: {
    token: 'ℤ',
    latex: '\\mathbb{Z}',
    accent: '#38bdf8',
    reads: 'Enteros',
    simple: 'Naturales + el cero + los negativos (para deudas o bajo cero).',
    example: '−2 ∈ ℤ (dos grados bajo cero).'
  },
  Q: {
    token: 'ℚ',
    latex: '\\mathbb{Q}',
    accent: '#c084fc',
    reads: 'Racionales (fracciones)',
    simple: 'Todo número que se puede escribir como fracción p/q (con q distinto de 0).',
    example: '1/2 = 0,5 es racional.'
  },
  R: {
    token: 'ℝ',
    latex: '\\mathbb{R}',
    accent: '#fbbf24',
    reads: 'Reales',
    simple: 'Todos los números de la recta completa, incluidos los que nunca terminan como π o √2.',
    example: 'π ≈ 3,14159… es real.'
  },
  subset: {
    token: '⊂',
    latex: '\\subset',
    accent: '#fbbf24',
    reads: 'incluido dentro de',
    simple: 'Significa que un grupo entero entra adentro de otro grupo más grande.',
    example: 'ℕ ⊂ ℤ: todo número de contar también es entero.'
  },
  in: {
    token: '∈',
    latex: '\\in',
    accent: '#38bdf8',
    reads: 'pertenece a',
    simple: 'Quiere decir "forma parte de este grupo".',
    example: '5 ∈ ℕ: el 5 está adentro de los Naturales.'
  },
  neq: {
    token: '≠',
    latex: '\\neq',
    accent: '#ff6b6b',
    reads: 'distinto de',
    simple: 'No es igual. Se usa mucho para prohibir dividir por cero.',
    example: 'q ≠ 0: el número de abajo de la fracción nunca puede ser 0.'
  },
  abs: {
    token: '|x − c|',
    latex: '|x - c|',
    accent: '#ff6b6b',
    reads: 'distancia entre x y c',
    simple: 'Las dos barras miden cuántos pasos hay desde x hasta c (siempre positivo).',
    example: '|5 − 2| = 3 pasos de distancia.'
  },
  leq: {
    token: '≤',
    latex: '\\le',
    accent: '#2dd4bf',
    reads: 'menor o igual que',
    simple: 'Puede ser más chico o justo igual (incluye al borde).',
    example: 'x ≤ 4 vale para 2, 3 y también 4.'
  },
  geq: {
    token: '≥',
    latex: '\\ge',
    accent: '#2dd4bf',
    reads: 'mayor o igual que',
    simple: 'Puede ser más grande o justo igual (incluye al borde).',
    example: 'x ≥ 0 vale para 0, 1, 2…'
  },
  iff: {
    token: '⟺',
    latex: '\\iff',
    accent: '#fbbf24',
    reads: 'quiere decir lo mismo que',
    simple: 'Si vale el lado izquierdo, vale el derecho, y al revés.',
    example: 'x + 2 = 5 ⟺ x = 3.'
  },
  CO: {
    token: 'CO',
    latex: '\\text{CO}',
    accent: '#ff6b6b',
    reads: 'Cateto Opuesto',
    simple: 'Es el lado del triángulo que queda ENFRENTE del ángulo α (como mirar hacia el otro lado).',
    example: 'En el dibujo 3D es el lado vertical coral.'
  },
  CA: {
    token: 'CA',
    latex: '\\text{CA}',
    accent: '#38bdf8',
    reads: 'Cateto Adyacente',
    simple: 'Es el lado que está PEGADO al ángulo α (abajo, al lado del ángulo).',
    example: 'En el dibujo 3D es la base celeste.'
  },
  H: {
    token: 'H',
    latex: 'H',
    accent: '#fbbf24',
    reads: 'Hipotenusa',
    simple: 'Siempre es el lado más largo y está frente al ángulo recto de 90°.',
    example: 'En el círculo 3D es la línea dorada.'
  },
  alpha: {
    token: 'α',
    latex: '\\alpha',
    accent: '#c084fc',
    reads: 'alfa (ángulo)',
    simple: 'Una letra griega que usamos para nombrar cuánto está abierto el ángulo.',
    example: 'α = 37° o α = 45°.'
  },
  sen: {
    token: 'sen α',
    latex: '\\operatorname{sen}\\alpha',
    accent: '#ff6b6b',
    reads: 'seno de alfa',
    simple: 'Compara qué tan alto es el lado opuesto frente a la hipotenusa: CO / H.',
    example: 'Si α = 30°, sen 30° = 0,5 (la mitad).'
  },
  cos: {
    token: 'cos α',
    latex: '\\cos\\alpha',
    accent: '#38bdf8',
    reads: 'coseno de alfa',
    simple: 'Compara qué tan ancha es la base frente a la hipotenusa: CA / H.',
    example: 'Si α = 60°, cos 60° = 0,5.'
  },
  tan: {
    token: 'tan α',
    latex: '\\tan\\alpha',
    accent: '#fb923c',
    reads: 'tangente de alfa',
    simple: 'Mide qué tan empinada es la subida: CO / CA.',
    example: 'Si α = 45°, CO y CA son iguales y tan 45° = 1.'
  },
  deg90: {
    token: '90°',
    latex: '90^{\\circ}',
    accent: '#ece7dc',
    reads: 'ángulo recto',
    simple: 'Es una esquina perfecta, como la esquina de un cuaderno o una puerta.',
    example: 'Sin 90° no hay catetos ni hipotenusa.'
  },
  pi: {
    token: 'π',
    latex: '\\pi',
    accent: '#fbbf24',
    reads: 'pi (3,1416…)',
    simple: 'Un número fijo que aparece siempre que medimos círculos y vueltas.',
    example: 'Media vuelta en el círculo vale π radianes (180°).'
  },
  rad: {
    token: 'rad',
    latex: '\\text{rad}',
    accent: '#c084fc',
    reads: 'radianes',
    simple: 'Otra forma de medir ángulos usando el radio del círculo en lugar de grados.',
    example: '360° = 2π rad · 180° = π rad.'
  },
  omega: {
    token: 'ω',
    latex: '\\omega',
    accent: '#c084fc',
    reads: 'omega (velocidad de giro)',
    simple: 'Qué tan rápido da vueltas o se repite la onda.',
    example: 'Si ω es más grande, la onda se aprieta.'
  },
  cube: {
    token: 'a³',
    latex: 'a^3',
    accent: '#38bdf8',
    reads: 'a al cubo',
    simple: 'Multiplicar el número por sí mismo 3 veces: volumen de un cubo de lado a.',
    example: '2³ = 2 × 2 × 2 = 8.'
  },
  sq: {
    token: 'a²',
    latex: 'a^2',
    accent: '#c084fc',
    reads: 'a al cuadrado',
    simple: 'Multiplicar el número por sí mismo 2 veces: área de un cuadrado de lado a.',
    example: '3² = 3 × 3 = 9.'
  },
  sqrt: {
    token: '√',
    latex: '\\sqrt{\\phantom{x}}',
    accent: '#2dd4bf',
    reads: 'raíz cuadrada',
    simple: 'Es la pregunta al revés: "¿qué número multiplicado por sí mismo da esto?"',
    example: '√9 = 3 porque 3 × 3 = 9.'
  },
  plusminus: {
    token: '±',
    latex: '\\pm',
    accent: '#fb923c',
    reads: 'más o menos',
    simple: 'Indica dos respuestas: una sumando y otra restando.',
    example: '3 ± 1 da 4 y también 2.'
  },
  delta: {
    token: 'Δ',
    latex: '\\Delta',
    accent: '#fbbf24',
    reads: 'delta (discriminante)',
    simple: 'Un número (b² − 4ac) que avisa cuántas veces la curva corta al eje X.',
    example: 'Si Δ > 0 corta 2 veces; si Δ = 0 toca 1 vez; si Δ < 0 no corta.'
  },
  fx: {
    token: 'f(x)',
    latex: 'f(x)',
    accent: '#38bdf8',
    reads: 'efe de x (altura)',
    simple: 'Una máquina: le metés un número x y te devuelve la altura Y.',
    example: 'Si f(x) = x², al meter x = 3 sale f(3) = 9.'
  },
  union: {
    token: '∪',
    latex: '\\cup',
    accent: '#2dd4bf',
    reads: 'unión',
    simple: 'Juntar dos tramos de la recta en una sola respuesta.',
    example: '(−∞; 1] ∪ [5; +∞): a la izquierda de 1 o a la derecha de 5.'
  },
  sys: {
    token: '(x, y, z)',
    latex: '(x,y,z)',
    accent: '#fbbf24',
    reads: 'punto en el espacio 3D',
    simple: 'Las tres direcciones para ubicar un lugar: izquierda/derecha (x), arriba/abajo (y) y adelante/atrás (z).',
    example: '(0, 0, 0) es el centro exacto.'
  },
  amp: {
    token: 'A',
    latex: 'A',
    accent: '#fbbf24',
    reads: 'amplitud',
    simple: 'Qué tan alta llega la ola desde el centro hasta la punta.',
    example: 'Si A = 2, la ola sube hasta +2 y baja hasta −2.'
  }
};

export const SCENE_SYMBOL_KEYS: Record<Scene3DKind, string[]> = {
  sets3d: ['N', 'N0', 'Z', 'Q', 'R', 'subset', 'in', 'neq', 'abs', 'leq', 'iff'],
  righttriangle3d: ['alpha', 'CO', 'CA', 'H', 'sen', 'cos', 'tan', 'deg90', 'sq', 'sqrt'],
  helix3d: ['alpha', 'pi', 'rad', 'omega', 'sen', 'cos', 'amp', 'fx'],
  cube3d: ['cube', 'sq', 'fx'],
  powers3d: ['sq', 'cube', 'fx', 'geq'],
  parabola3d: ['fx', 'sq', 'delta', 'sqrt', 'plusminus', 'R'],
  rational3d: ['neq', 'fx', 'R', 'in', 'iff', 'union'],
  planes3d: ['sys', 'iff', 'neq'],
  wave3d: ['amp', 'omega', 'pi', 'sen', 'fx']
};

export const SCENE_KID_PROMPTS: Record<Scene3DKind, string[]> = {
  sets3d: [
    'Explicame fácil la diferencia entre ℕ, ℤ, ℚ y ℝ',
    '¿Por qué el −2 no está en los Naturales?',
    '¿Qué significan las barras |x − c|?'
  ],
  righttriangle3d: [
    '¿Cómo sé cuál lado es CO y cuál es CA?',
    '¿Qué significa SOH · CAH · TOA?',
    '¿Por qué la hipotenusa siempre es la más larga?'
  ],
  helix3d: [
    '¿Qué es π y qué son los radianes?',
    '¿Cómo se conecta el círculo con la onda?'
  ],
  cube3d: [
    'Explicame con piezas por qué (a+b)³ tiene un 3',
    '¿Qué diferencia hay entre a² y a³?'
  ],
  powers3d: [
    '¿Por qué cualquier número a la 0 da 1?',
    '¿Qué cambia entre x² y x³?'
  ],
  parabola3d: [
    '¿Qué avisa el triángulo Δ (discriminante)?',
    '¿Cómo se encuentran los lugares donde corta al eje X?'
  ],
  rational3d: [
    '¿Por qué no se puede dividir por cero?',
    '¿Qué significa el símbolo ≠ en el denominador?'
  ],
  planes3d: [
    '¿Qué es el punto (x, y, z) donde se cruzan los planos?',
    '¿Por qué un sistema a veces no tiene solución?'
  ],
  wave3d: [
    '¿Qué cambia si agrando la amplitud A?',
    '¿Qué hace la letra ω en una onda?'
  ]
};

export function getSceneSymbols(kind: Scene3DKind): KidSymbolEntry[] {
  const keys = SCENE_SYMBOL_KEYS[kind] ?? [];
  return keys.map((k) => KID_SYMBOLS[k]).filter(Boolean);
}
