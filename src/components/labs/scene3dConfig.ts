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

export type StoryVisualKind =
  | 'bag'
  | 'boxes'
  | 'elevator'
  | 'pizza'
  | 'filter'
  | 'belong'
  | 'forbidZero'
  | 'rope'
  | 'powers'
  | 'triangle'
  | 'binom'
  | 'parabola'
  | 'crossing'
  | 'cube'
  | 'wave';

export interface SceneFormulaToken {
  symbol: string;
  /** Cómo se dice en voz alta este bloque específico. */
  reads?: string;
  meaning: string;
  /** Mini-cuento cotidiano estilo reel educativo. */
  story?: string;
  /** Micro-ilustración SVG animada asociada. */
  visual?: StoryVisualKind;
}

export interface SceneBuildStep {
  title: string;
  kidText: string;
  formula: string;
  focusBadge: string;
  laserColor: string;
  /** Cómo se lee la fórmula en voz alta en español cotidiano. */
  howToRead?: string;
  /** Traducción pieza por pieza de los símbolos de esta fórmula. */
  symbolBreakdown?: SceneFormulaToken[];
  /** Truco corto o ejemplo concreto para memorizarla sin esfuerzo. */
  howToLearn?: string;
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
      formula: 'H = \\sqrt{\\textcolor{#38bdf8}{CA}^2 + \\textcolor{#ff6b6b}{CO}^2}',
      focusBadge: 'Hipotenusa',
      laserColor: '#fbbf24',
      howToRead: '«La hipotenusa H es igual a la raíz cuadrada de la suma de los dos catetos al cuadrado».',
      symbolBreakdown: [
        {
          symbol: 'H',
          reads: 'Hipotenusa (el camino más corto en diagonal)',
          meaning: 'Es siempre el lado más largo del triángulo rectángulo, el que mira de frente a la esquina de 90°.',
          story: 'Si caminás 3 cuadras al este y 4 al norte, el atajo en diagonal (H) mide 5 cuadras justas.',
          visual: 'triangle'
        },
        {
          symbol: 'CA² + CO²',
          reads: 'Un cateto al cuadrado más el otro al cuadrado',
          meaning: 'Armás un cuadrado sobre cada lado corto y sumás sus cuadraditos.',
          story: 'Con lados 3 y 4: 3×3 = 9 cuadraditos, 4×4 = 16 cuadraditos. Juntos suman 25.',
          visual: 'triangle'
        },
        {
          symbol: '√( … )',
          reads: 'Raíz cuadrada de todo eso',
          meaning: 'Te devuelve el largo de un solo lado a partir del área total.',
          story: 'Si el cuadrado grande tiene 25 cuadraditos, ¿cuánto mide su lado? 5. ¡Ese es Pitágoras!',
          visual: 'powers'
        }
      ],
      howToLearn: 'Acordate del trío mágico 3–4–5: 3² + 4² = 9 + 16 = 25, y √25 = 5.'
    },
    {
      title: '2. Los catetos CO y CA',
      kidText:
        'CO (rosa) está enfrente del ángulo α. CA (cian) es el que toca a α. Juntos forman el ángulo recto: son las sombras de la hipotenusa.',
      formula: '\\textcolor{#38bdf8}{CA} = H\\cos\\alpha,\\quad \\textcolor{#ff6b6b}{CO} = H\\operatorname{sen}\\alpha',
      focusBadge: 'Catetos',
      laserColor: '#ff6b6b'
    },
    {
      title: '3. Proyecciones sobre el círculo',
      kidText:
        'Si H = 1, la sombra horizontal mide exactamente cos α y la vertical sen α. Por eso el extremo de H recorre el círculo unitario.',
      formula: '(\\textcolor{#38bdf8}{\\cos\\alpha})^2 + (\\textcolor{#ff6b6b}{\\operatorname{sen}\\alpha})^2 = 1',
      focusBadge: 'Círculo unitario',
      laserColor: '#c084fc'
    },
    {
      title: '4. La tangente como longitud real',
      kidText:
        'La tangente no es un cociente abstracto: es el segmento naranja sobre la recta x = H. Mide H·tan α. Cuando α → 90°, explota hacia arriba.',
      formula: '\\textcolor{#fb923c}{\\tan\\alpha} = \\dfrac{\\textcolor{#ff6b6b}{CO}}{\\textcolor{#38bdf8}{CA}} = \\dfrac{\\operatorname{sen}\\alpha}{\\cos\\alpha}',
      focusBadge: 'Tangente real',
      laserColor: '#fb923c'
    }
  ],
  sets3d: [
    {
      title: 'Anillo 1 (Verde): ℕ y ℕ₀ Naturales',
      kidText: 'ℕ son los de contar con los dedos: 1, 2, 3, 4… Cuando agregamos el 0 nace ℕ₀ = {0, 1, 2, 3…}.',
      formula: '\\textcolor{#2dd4bf}{\\mathbb{N}} = \\{1, 2, 3, \\dots\\} \\subset \\textcolor{#6ee7b7}{\\mathbb{N}_0} = \\{0, 1, 2, \\dots\\}',
      focusBadge: 'Contar',
      laserColor: '#2dd4bf',
      howToRead:
        '«Los naturales (1, 2, 3…) están adentro de los naturales con cero (0, 1, 2…)».',
      symbolBreakdown: [
        {
          symbol: 'ℕ',
          reads: 'Números naturales',
          meaning: 'Son los números que usamos para contar desde el 1: uno, dos, tres…',
          story: 'Como contar amigos en el patio o figuritas en la mano: siempre arrancás en 1.',
          visual: 'bag'
        },
        {
          symbol: '{ 1, 2, 3, … }',
          reads: 'El conjunto formado por 1, 2, 3 y sigue',
          meaning: 'Las llaves { } son como una mochila donde guardamos esos números. Los tres puntos significan que nunca termina.',
          story: 'Podés seguir metiendo números adentro toda la vida: 4, 5, 6… siempre entra uno más.',
          visual: 'bag'
        },
        {
          symbol: '⊂',
          reads: 'está adentro de',
          meaning: 'Todo lo que está en la caja de la izquierda entra completo adentro de la caja de la derecha.',
          story: 'Como una caja chica guardada adentro de una caja más grande.',
          visual: 'boxes'
        },
        {
          symbol: 'ℕ₀',
          reads: 'Naturales con el cero',
          meaning: 'Son los mismos números de contar, pero ahora agregamos el 0 para poder decir "no tengo ninguno".',
          story: 'Si te comiste todos los caramelos de la bolsa, ahora tenés 0: ahí nace ℕ₀.',
          visual: 'boxes'
        }
      ],
      howToLearn: 'Pensalo como 2 cajas: ℕ es contar manzanas (1, 2, 3…); ℕ₀ agrega "tengo 0 manzanas".'
    },
    {
      title: 'Anillo 2 (Cian): ℤ Enteros',
      kidText: 'Metemos al 0 y a los negativos (-1, -2, -3...), como pisos del subsuelo o temperatura bajo cero.',
      formula: '\\mathbb{N} \\subset \\textcolor{#38bdf8}{\\mathbb{Z}} = \\{\\dots, -2, -1, 0, 1, 2, \\dots\\}',
      focusBadge: 'Restas y deudas',
      laserColor: '#38bdf8',
      howToRead:
        '«Los naturales están adentro de los enteros ℤ, que son los negativos, el cero y los positivos sin decimales».',
      symbolBreakdown: [
        {
          symbol: 'ℕ ⊂ ℤ',
          reads: 'Los naturales están adentro de los enteros',
          meaning: 'Todo número natural (1, 2, 3…) también es un número entero.',
          story: 'Si vivís en el piso 3 de un edificio, seguís estando adentro del edificio completo (que además tiene subsuelos).',
          visual: 'boxes'
        },
        {
          symbol: 'ℤ',
          reads: 'Conjunto de los enteros',
          meaning: 'Viene del alemán "Zahl" (número). Incluye positivos, cero y negativos sin coma.',
          story: 'Subí a un ascensor: arriba tenés +1, +2, +3; en el medio planta baja (0); y abajo los subsuelos -1, -2, -3.',
          visual: 'elevator'
        },
        {
          symbol: '{ …, -2, -1, 0, 1, 2, … }',
          reads: 'desde menos infinito hasta más infinito, de a uno',
          meaning: 'Son saltos exactos de 1 en 1, sin números cortados por la mitad.',
          story: 'El ascensor nunca frena en el piso 1,5: siempre para en pisos enteros.',
          visual: 'elevator'
        }
      ],
      howToLearn: 'Recordá ℤ como un ascensor: pisos positivos arriba, planta baja (0) y subsuelos (-1, -2…).'
    },
    {
      title: 'Anillo 3 (Violeta): ℚ Racionales',
      kidText: 'Sumamos las fracciones y decimales (1/2, 0,75) para poder partir una pizza en pedazos.',
      formula: '\\mathbb{Z} \\subset \\textcolor{#c084fc}{\\mathbb{Q}} = \\left\\{\\dfrac{p}{q}\\;\\middle|\\; p,q\\in\\mathbb{Z},\\; q\\neq 0\\right\\}',
      focusBadge: 'Fracciones',
      laserColor: '#c084fc',
      howToRead:
        '«Los enteros están adentro de ℚ, que es el conjunto de todas las fracciones p dividido q, tal que p y q son enteros y el de abajo (q) no es cero».',
      symbolBreakdown: [
        {
          symbol: 'ℤ ⊂ ℚ',
          reads: 'Los enteros están adentro de los racionales',
          meaning: 'Todo entero también se puede escribir como fracción poniéndole un 1 abajo (ej: 3 = 3/1).',
          story: 'Una pizza entera sin cortar sigue siendo una fracción: es 1 porción de tamaño 1 (1/1). Por eso los enteros entran en ℚ.',
          visual: 'boxes'
        },
        {
          symbol: 'ℚ',
          reads: 'Conjunto de los racionales',
          meaning: 'La Q viene de "Quotient" (cociente = resultado de dividir).',
          story: 'Cuando 4 amigos quieren repartir 1 pizza en partes iguales, los enteros ya no alcanzan: nace 1/4.',
          visual: 'pizza'
        },
        {
          symbol: '{ p/q',
          reads: 'el conjunto de todas las fracciones p sobre q',
          meaning: 'Define la "forma" que tiene cada miembro del club: un número arriba (p) dividido por otro abajo (q).',
          story: 'Arriba (p) cuántas porciones agarrás; abajo (q) en cuántos pedazos iguales cortaste la pizza.',
          visual: 'pizza'
        },
        {
          symbol: '|',
          reads: 'tal que',
          meaning: 'La barra vertical abre la lista de condiciones obligatorias.',
          story: 'Imaginá un portero en la puerta del club ℚ: deja pasar fracciones SOLO SI cumplen las dos reglas de la derecha.',
          visual: 'filter'
        },
        {
          symbol: 'p, q ∈ ℤ',
          reads: 'p y q pertenecen a los enteros',
          meaning: 'Tanto el de arriba como el de abajo tienen que ser números enteros (positivos, negativos o cero arriba).',
          story: 'Regla 1 del portero: "Arriba y abajo traeme números enteros limpios, como -3 y 4".',
          visual: 'belong'
        },
        {
          symbol: 'q ≠ 0 }',
          reads: 'y q distinto de cero',
          meaning: 'El denominador (el de abajo) NUNCA puede ser 0.',
          story: 'Regla 2 del portero: "¿En 0 pedazos querés cortar la pizza? ¡Imposible! Dividir por cero rompe la matemática."',
          visual: 'forbidZero'
        }
      ],
      howToLearn:
        'Traducilo siempre en 3 palabras: "Fracción de enteros, abajo ≠ 0". Probá con ejemplos: 1/2, -3/4 y 5 (= 5/1) entran; 4/0 NO existe.'
    },
    {
      title: 'Anillo 4 (Dorado): ℝ Reales + Distancia',
      kidText: 'Completamos con números infinitos como π y √2. La V rosa muestra la distancia |x - c|.',
      formula: '\\textcolor{#ff6b6b}{|x - c|} \\le r \\iff \\textcolor{#2dd4bf}{c - r \\le x \\le c + r}',
      focusBadge: 'Reales y distancia',
      laserColor: '#fbbf24',
      howToRead:
        '«La distancia de x hasta el centro c es menor o igual que r, si y solo si x queda entre c - r y c + r».',
      symbolBreakdown: [
        {
          symbol: '|x - c|',
          reads: 'Módulo de x menos c (distancia)',
          meaning: 'Mide cuántos pasos separan a x del centro c, siempre en positivo.',
          story: 'Si estás en el km 2 y tu casa está en el km 5, estás a 3 km de distancia (nunca decís "a -3 km").',
          visual: 'rope'
        },
        {
          symbol: '≤ r',
          reads: 'es menor o igual que el radio r',
          meaning: 'No te podés alejar más de r pasos (y justo a r pasos todavía vale).',
          story: 'Atás una cuerda de largo r al poste c: te podés mover libre mientras la cuerda no se corte.',
          visual: 'rope'
        },
        {
          symbol: '⟺',
          reads: 'si y solo si',
          meaning: 'Flecha doble: lo de la izquierda y lo de la derecha significan exactamente lo mismo.',
          story: 'Es un puente de ida y vuelta: decir "estoy a menos de 3 cuadras de casa" es idéntico a decir "estoy entre 3 cuadras a la izquierda y 3 a la derecha".',
          visual: 'filter'
        },
        {
          symbol: 'c - r ≤ x ≤ c + r',
          reads: 'x está entre c menos r y c más r',
          meaning: 'Es la traducción directa en intervalo: borde izquierdo c - r y borde derecho c + r.',
          story: 'Así desarmás cualquier módulo en 1 segundo para resolver inecuaciones de examen.',
          visual: 'rope'
        }
      ],
      howToLearn:
        'Pensalo como una cuerda de largo r atada al centro c: podés caminar r pasos a la izquierda (c - r) o r pasos a la derecha (c + r).'
    }
  ],
  powers3d: [
    {
      title: 'Paso 1: a¹ (Una línea)',
      kidText: 'Elevar a la 1 es dejar el número tal cual: es solo una línea de largo "a".',
      formula: '\\textcolor{#38bdf8}{a^{1} = a}\\quad\\text{(1D: longitud)}',
      focusBadge: 'Dimensión 1',
      laserColor: '#38bdf8',
      howToRead: '«a elevado a la 1 es igual a a».',
      symbolBreakdown: [
        {
          symbol: 'a¹',
          reads: 'a elevado a la uno',
          meaning: 'Multiplicás el número una sola vez: queda igual.',
          story: 'Es como poner una fila de ladrillos en el suelo: si a = 3, tenés una barra de 3 ladrillos.',
          visual: 'powers'
        }
      ],
      howToLearn: 'Cualquier número elevado a la 1 se queda intacto.'
    },
    {
      title: 'Paso 2: a² (Un cuadrado)',
      kidText: 'Elevar al cuadrado (a × a) arma un piso plano cuadrado de ancho "a" y alto "a".',
      formula: '\\textcolor{#c084fc}{a^{2} = a \\cdot a}\\quad\\text{(2D: área cuadrada)}',
      focusBadge: 'Dimensión 2',
      laserColor: '#c084fc',
      howToRead: '«a al cuadrado es a por a».',
      symbolBreakdown: [
        {
          symbol: 'a²',
          reads: 'a al cuadrado',
          meaning: 'El 2 chiquito arriba te dice "multiplicá a por sí mismo 2 veces" (nunca por 2).',
          story: 'Si armás un patio cuadrado de 3 baldosas por 3 baldosas, necesitás 9 baldosas (3² = 9, no 6).',
          visual: 'powers'
        }
      ],
      howToLearn: 'Se llama "al cuadrado" porque literalmente dibuja un cuadrado de a × a.'
    },
    {
      title: 'Paso 3: a³ (Un cubo 3D)',
      kidText: 'Elevar al cubo (a × a × a) le da profundidad: ¡ahora tenés un dado o caja 3D!',
      formula: '\\textcolor{#fbbf24}{a^{3} = a \\cdot a \\cdot a} \\iff \\sqrt[3]{a^{3}} = a',
      focusBadge: 'Dimensión 3',
      laserColor: '#fbbf24',
      howToRead: '«a al cubo es a por a por a, y la raíz cúbica desarma ese cubo para devolverte el lado a».',
      symbolBreakdown: [
        {
          symbol: 'a³',
          reads: 'a al cubo',
          meaning: 'Multiplicás a tres veces: ancho × alto × profundidad.',
          story: 'Un cubo Rubik de 3×3×3 tiene 27 cubitos chiquitos adentro (3³ = 27).',
          visual: 'powers'
        },
        {
          symbol: '∛(a³) = a',
          reads: 'Raíz cúbica de a al cubo es a',
          meaning: 'La raíz es la pregunta al revés: si ya sabés cuántos cubitos hay, te dice cuánto mide un borde.',
          story: 'Si una caja tiene 27 cubitos, la raíz cúbica te responde: cada lado mide 3.',
          visual: 'powers'
        }
      ],
      howToLearn: 'Potencia arma el cubo; raíz lo desarma para saber cuánto mide el lado.'
    }
  ],
  cube3d: [
    {
      title: 'Pieza 1 (Cian): El cubo grande a³',
      kidText: 'Arrancamos con un cubo de lado "a". Pero si el lado mide (a + b), todavía falta mucho volumen.',
      formula: '(a+b)^3 = \\textcolor{#38bdf8}{a^3} + \\dots',
      focusBadge: 'Núcleo a³',
      laserColor: '#38bdf8',
      howToRead: '«a más b al cubo empieza con el cubo grande a al cubo, pero le faltan piezas».',
      symbolBreakdown: [
        {
          symbol: '(a + b)³',
          reads: 'El cubo de a más b',
          meaning: 'Significa agrandar el lado de un cubo sumándole un pedacito b.',
          story: 'Si agrandás una caja en ancho, alto y profundidad, no solo aparece un cubito nuevo en la esquina: también hay que rellenar los costados.',
          visual: 'binom'
        }
      ],
      howToLearn: 'Nunca escribas (a+b)² = a² + b²: siempre faltan las piezas de los costados.'
    },
    {
      title: 'Pieza 2 (Verde): 3 placas planas a²b',
      kidText: 'Pegamos 3 placas de grosor "b" en tres caras del cubo grande.',
      formula: '(a+b)^3 = \\textcolor{#38bdf8}{a^3} + \\textcolor{#2dd4bf}{3a^2b} + \\dots',
      focusBadge: '+ 3 placas a²b',
      laserColor: '#2dd4bf'
    },
    {
      title: 'Pieza 3 (Violeta): 3 barras largas ab²',
      kidText: 'Rellenamos los 3 bordes que quedaron huecos con 3 barras alargadas.',
      formula: '(a+b)^3 = \\textcolor{#38bdf8}{a^3} + \\textcolor{#2dd4bf}{3a^2b} + \\textcolor{#c084fc}{3ab^2} + \\dots',
      focusBadge: '+ 3 barras ab²',
      laserColor: '#c084fc'
    },
    {
      title: 'Pieza 4 (Dorado): El cubito b³',
      kidText: 'Cerramos la esquina con el cubito b³. Por eso (a+b)³ tiene 8 piezas y NO es solo a³ + b³.',
      formula: '(a+b)^3 = \\textcolor{#38bdf8}{a^3} + \\textcolor{#2dd4bf}{3a^2b} + \\textcolor{#c084fc}{3ab^2} + \\textcolor{#fbbf24}{b^3}',
      focusBadge: 'Cubo completo (8 piezas)',
      laserColor: '#fbbf24'
    }
  ],
  helix3d: [
    {
      title: 'Paso 1: El Círculo Unitario',
      kidText: 'Una rueda perfecta de radio 1 donde gira la aguja del ángulo.',
      formula: 'x^2 + y^2 = \\textcolor{#c084fc}{1}',
      focusBadge: 'Rueda de radio 1',
      laserColor: '#c084fc'
    },
    {
      title: 'Paso 2: El Triángulo adentro',
      kidText: 'La altura rosa es el SENO (arriba/abajo) y la base cian es el COSENO (izquierda/derecha).',
      formula: 'P(\\theta) = (\\textcolor{#38bdf8}{\\cos\\theta},\\; \\textcolor{#ff6b6b}{\\operatorname{sen}\\theta})',
      focusBadge: 'Triángulo interno',
      laserColor: '#fbbf24'
    },
    {
      title: 'Paso 3: La Hélice en 3D',
      kidText: 'Si la rueda avanza hacia adelante mientras gira, dibuja un resorte dorado en el espacio.',
      formula: '\\vec{r}(\\theta) = (\\textcolor{#38bdf8}{\\cos\\theta},\\; \\textcolor{#ff6b6b}{\\operatorname{sen}\\theta},\\; \\textcolor{#fbbf24}{\\theta})',
      focusBadge: 'Resorte 3D',
      laserColor: '#fbbf24'
    },
    {
      title: 'Paso 4: Ondas Seno y Coseno',
      kidText: 'Mirando el resorte desde el costado ves la onda del Seno; desde abajo ves la del Coseno.',
      formula: '\\text{Costado: } y = \\textcolor{#ff6b6b}{\\operatorname{sen}\\theta}\\quad\\text{Piso: } x = \\textcolor{#38bdf8}{\\cos\\theta}',
      focusBadge: 'Ondas proyectadas',
      laserColor: '#ff6b6b'
    }
  ],
  parabola3d: [
    {
      title: 'Paso 1: La curva cuadrática',
      kidText: 'La parábola representa el valor de ax² + bx + c mientras cambia x.',
      formula: 'f(x) = \\textcolor{#fbbf24}{ax^2 + bx + c}',
      focusBadge: 'Curva cuadrática',
      laserColor: '#fbbf24',
      howToRead: '«La altura de la curva se calcula con a por x al cuadrado, más b por x, más c».',
      symbolBreakdown: [
        {
          symbol: 'ax² + bx + c',
          reads: 'Fórmula de la parábola',
          meaning: 'Dibuja una U (como la trayectoria de una pelota en el aire). El número c la sube o la baja.',
          story: 'Si pateás una pelota hacia arriba, sube, llega a un punto máximo (el vértice) y vuelve a bajar formando una parábola.',
          visual: 'parabola'
        }
      ],
      howToLearn: 'Cuando veas x², imaginá siempre una curva en forma de U o arco.'
    },
    {
      title: 'Paso 2: El vértice y el eje',
      kidText: 'El vértice es el punto más alto o más bajo; el eje vertical muestra la simetría.',
      formula: 'x_v = -\\dfrac{b}{2a},\\quad \\Delta = b^2 - 4ac',
      focusBadge: 'Vértice y eje',
      laserColor: '#38bdf8',
      howToRead: '«El discriminante Δ (delta) nos avisa cuántas veces la parábola toca el piso».',
      symbolBreakdown: [
        {
          symbol: 'Δ = b² - 4ac',
          reads: 'Delta (el termómetro de raíces)',
          meaning: 'Un solo número te anticipa si la curva corta el piso 2 veces, 1 vez o ninguna.',
          story: 'Si Δ es positivo, la U atraviesa el piso en 2 puntos. Si es 0, apenas lo roza. Si es negativo, flota en el aire.',
          visual: 'parabola'
        }
      ],
      howToLearn: 'Δ > 0 son 2 cruces, Δ = 0 es 1 toque, Δ < 0 es 0 cruces reales.'
    },
    {
      title: 'Paso 3: Las raíces reales',
      kidText: 'Las raíces aparecen donde la parábola cruza el eje x; el discriminante anticipa cuántas hay.',
      formula: '\\textcolor{#2dd4bf}{x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}}',
      focusBadge: 'Raíces en y = 0',
      laserColor: '#2dd4bf',
      howToRead: '«Las dos soluciones son menos b, más o menos la raíz de delta, todo dividido 2a».',
      symbolBreakdown: [
        {
          symbol: '± √Δ',
          reads: 'más o menos la raíz de delta',
          meaning: 'El signo ± hace dos caminos: uno sumando (raíz derecha) y otro restando (raíz izquierda).',
          story: 'Por eso una parábola simétrica suele cortar el piso en dos lugares a igual distancia del centro.',
          visual: 'parabola'
        }
      ],
      howToLearn: 'Primero calculá Δ; recién después hacé la cuenta con + y con -.'
    }
  ],
  rational3d: [
    {
      title: 'Paso 1: El signo de la expresión',
      kidText: 'La superficie muestra dónde el cociente es positivo (arriba) o negativo (abajo).',
      formula: 'f(x) = \\dfrac{x - r}{x - m}\\quad (\\textcolor{#2dd4bf}{+} \\text{ arriba},\\; \\textcolor{#fb923c}{-} \\text{ abajo})',
      focusBadge: 'Mapa de signos',
      laserColor: '#2dd4bf',
      howToRead: '«Una división es positiva si arriba y abajo tienen el mismo signo, y negativa si tienen signos opuestos».',
      symbolBreakdown: [
        {
          symbol: '(x - r) / (x - m)',
          reads: 'Numerador dividido denominador',
          meaning: 'El signo cambia justo cuando pasa por r (arriba da 0) o por m (abajo prohibido).',
          story: 'Pensalo como cruzar dos puentes: cada vez que cruzás uno, el signo se da vuelta.',
          visual: 'forbidZero'
        }
      ],
      howToLearn: 'Siempre marcá primero el valor prohibido del denominador (x ≠ m).'
    },
    {
      title: 'Paso 2: El denominador nulo',
      kidText: 'La pared roja marca el valor prohibido: allí la expresión no está definida porque no se divide por cero.',
      formula: '\\text{Denominador } x - m = 0 \\implies \\textcolor{#ff6b6b}{x \\neq m}',
      focusBadge: 'Muro prohibido',
      laserColor: '#ff6b6b',
      howToRead: '«Si x - m vale cero, entonces x nunca puede valer m».',
      symbolBreakdown: [
        {
          symbol: 'x ≠ m',
          reads: 'x distinto de m',
          meaning: 'Ese número queda afuera del conjunto solución siempre, incluso si la desigualdad dice ≤ o ≥.',
          story: 'Es una puerta tapiada con ladrillos: nadie puede pisar el valor que hace cero al denominador.',
          visual: 'forbidZero'
        }
      ],
      howToLearn: 'En el intervalo solución, el número prohibido siempre lleva paréntesis abierto ( ).'
    },
    {
      title: 'Paso 3: Raíz y solución',
      kidText: 'El punto donde el numerador se anula puede pertenecer a la solución si el denominador no se anula.',
      formula: '\\text{Numerador } x - r = 0 \\implies \\textcolor{#2dd4bf}{x = r}',
      focusBadge: 'Cero válido',
      laserColor: '#2dd4bf'
    }
  ],
  planes3d: [
    {
      title: 'Paso 1: Primera ecuación',
      kidText: 'Cada ecuación lineal en dos incógnitas dibuja una recta; en 3D se extiende como un plano.',
      formula: '\\textcolor{#38bdf8}{E_1:\\; y = x + 0{,}5}',
      focusBadge: 'Plano 1',
      laserColor: '#38bdf8',
      howToRead: '«La primera ecuación dibuja una recta de puntos válidos».',
      symbolBreakdown: [
        {
          symbol: 'E₁ y E₂',
          reads: 'Dos rectas que buscan encontrarse',
          meaning: 'Resolver un sistema es encontrar el punto exacto donde las dos rectas se cruzan.',
          story: 'Imaginá dos calles en el mapa: el semáforo de la esquina donde se cruzan es la solución (x, y).',
          visual: 'crossing'
        }
      ],
      howToLearn: 'Un sistema 2×2 siempre es una de 3 historias: se cruzan (1 sol.), paralelas (0 sol.) o son la misma calle (∞).'
    },
    {
      title: 'Paso 2: Segunda ecuación',
      kidText: 'La solución debe pertenecer a las dos ecuaciones al mismo tiempo.',
      formula: '\\textcolor{#c084fc}{E_2:\\; y = m_2 x + b_2}',
      focusBadge: 'Plano 2',
      laserColor: '#c084fc'
    },
    {
      title: 'Paso 3: Intersección',
      kidText: 'El cruce señala la solución única; planos paralelos no tienen cruce y coincidentes comparten infinitos puntos.',
      formula: '\\textcolor{#fbbf24}{x + 0{,}5 = m_2 x + b_2 \\implies (x^*, y^*)}',
      focusBadge: 'Recta intersección',
      laserColor: '#fbbf24',
      howToRead: '«Igualamos las dos rectas para encontrar el punto exacto (x*, y*) donde se cruzan».',
      symbolBreakdown: [
        {
          symbol: '(x*, y*)',
          reads: 'El punto de cruce',
          meaning: 'Es el único par de números que cumple las dos ecuaciones a la vez.',
          story: 'Es el lugar donde dos amigos caminando por calles distintas se encuentran a la misma hora.',
          visual: 'crossing'
        }
      ],
      howToLearn: 'Probá tu respuesta metiendo x e y en las DOS ecuaciones: si las dos dan bien, está 100% correcto.'
    }
  ],
  wave3d: [
    {
      title: 'Paso 1: La superficie',
      kidText: 'La altura cambia según la distancia r al centro: cada punto codifica un valor.',
      formula: 'r = \\sqrt{x^2 + z^2}',
      focusBadge: 'Radio desde el origen',
      laserColor: '#38bdf8'
    },
    {
      title: 'Paso 2: La amplitud',
      kidText: 'La amplitud A regula cuánto sube y baja la onda con los haces láser.',
      formula: 'y(r) = \\textcolor{#fbbf24}{A}\\cdot\\operatorname{sen}(f\\cdot r)\\,e^{-r/6{,}5}',
      focusBadge: 'Amplitud láser',
      laserColor: '#fbbf24'
    },
    {
      title: 'Paso 3: La frecuencia',
      kidText: 'La frecuencia f regula cuántas crestas aparecen en el mismo espacio.',
      formula: 'y(r) = A\\cdot\\operatorname{sen}(\\textcolor{#c084fc}{f}\\cdot r)\\,e^{-r/6{,}5}',
      focusBadge: 'Frecuencia radial',
      laserColor: '#c084fc'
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
  'sets3d',          // Tema 1: Números reales (pp. 3–9)
  'powers3d',        // Tema 2: Operaciones y raíces (pp. 9–16)
  'righttriangle3d', // Tema 3: Trigonometría — triángulo (pp. 17–23)
  'helix3d',         // Tema 3: Trigonometría — hélice y ondas (pp. 17–23)
  'cube3d',          // Tema 4: Álgebra y factoreo (pp. 24–29)
  'parabola3d',      // Tema 5: Ecuaciones (pp. 30–34)
  'rational3d',      // Tema 6: Inecuaciones (pp. 35–37)
  'planes3d',        // Tema 7: Sistemas de ecuaciones (pp. 38–42)
  'wave3d'           // Tema 8: Repaso y simulacros (pp. 43–49)
];

export const SCENE_META: Record<Scene3DKind, Scene3DMeta> = {
  righttriangle3d: {
    title: 'Triángulo Rectángulo 3D · Razones en vivo',
    shortLabel: '3. Triángulo y Sen/Cos',
    subtitle:
      'pp. 17–23 · Arrastrá el punto dorado: la hipotenusa, los catetos y las razones se recalculan en vivo.',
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
    shortLabel: '1. Conjuntos ℕ⊂ℤ⊂ℚ⊂ℝ',
    subtitle: 'pp. 3–9 · Inclusión ℕ ⊂ ℕ₀ ⊂ ℤ ⊂ ℚ ⊂ ℝ y distancia |x - c| ≤ r',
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
    shortLabel: '2. Potencias y Raíces',
    subtitle: 'pp. 9–16 · Del segmento a¹ al área a² y al volumen cúbico a³',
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
    shortLabel: '4. Hélice y Ondas',
    subtitle: 'pp. 17–23 · Proyección espacial (cos θ, sen θ, θ): círculo unitario + ondas ortogonales',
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
    shortLabel: '5. Cubo (a+b)³',
    subtitle: 'pp. 24–29 · 8 bloques 3D: a³ + 3a²b + 3ab² + b³ (por qué ≠ a³ + b³)',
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
    subtitle: 'pp. 30–34 · Corte con el plano y = 0: Δ > 0 (2 raíces), Δ = 0 (1), Δ < 0 (0)',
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
    subtitle: 'pp. 35–37 · f(x) = (x - r) / (x - m): muro vertical en el denominador nulo',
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
    subtitle: 'pp. 38–42 · Sistemas: secantes (1 sol.), paralelos (∅) o coincidentes (∞)',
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
    shortLabel: '9. Repaso · Onda Láser',
    subtitle: 'pp. 43–49 · Superficie paramétrica z = A·sen(f·r)·e^(-r/6.5) con haces tangentes',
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
