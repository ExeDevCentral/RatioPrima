import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../ui/Icon';
import { KaTeXInline } from '../KaTeXView';

export type StudioTopic =
  | 'operations'
  | 'algebra'
  | 'equations'
  | 'inequalities'
  | 'systems'
  | 'trig'
  | 'shapes'
  | 'logic';

interface GuideCue {
  from: number;
  to: number;
  title: string;
  text: string;
  formula: string;
}

const DURATION = 10.0; // 10 segundos por ciclo animado

const STUDIO_TOPIC_ORDER: StudioTopic[] = [
  'logic',        // 1. Conjuntos y Lógica (pp. 3–9)
  'operations',   // 2. Operaciones, Potencias y Raíces (pp. 9–16)
  'trig',         // 3. Trigonometría (pp. 17–23)
  'shapes',       // 4. Figuras y Pitágoras (pp. 17–23)
  'algebra',      // 5. Álgebra y Distributiva (pp. 24–29)
  'equations',    // 6. Ecuaciones (pp. 30–34)
  'inequalities', // 7. Inecuaciones (pp. 35–37)
  'systems'       // 8. Sistemas de Ecuaciones (pp. 38–42)
];

const TOPIC_META: Record<
  StudioTopic,
  {
    label: string;
    subtitle: string;
    cues: GuideCue[];
  }
> = {
  operations: {
    label: '2. Potencias y Raíces',
    subtitle: 'Cuadernillo pp. 9–16: porciones iguales, bloques que se multiplican y cuadrados perfectos',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Sumar fracciones = cortar en porciones iguales',
        text: 'No podés sumar mitades con cuartos directo. Cortás la mitad en 2 cuartos y ahora sí sumás: 2 cuartos + 1 cuarto = 3 cuartos.',
        formula: '\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Potencia = multiplicar el mismo número varias veces',
        text: 'En 2³, el 3 chiquito de arriba NO multiplica por 3: te dice cuántas veces se repite el 2 multiplicándose.',
        formula: '2^{3} = 2 \\cdot 2 \\cdot 2 = 8'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Raíz cuadrada = ¿cuánto mide el lado del cuadrado?',
        text: 'Si tenés 9 baldosas y armás un cuadrado perfecto, cada lado mide 3. Por eso la raíz de 9 es 3.',
        formula: '\\sqrt{9} = 3 \\iff 3^{2} = 9'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Regla de signos en la recta',
        text: 'Mismo signo = caminás para el mismo lado (se suman). Distinto signo = caminás enfrentado (se restan y gana el más grande).',
        formula: '-5 + 8 = +3 \\quad ; \\quad (-2)(-3) = +6'
      }
    ]
  },
  algebra: {
    label: '5. Álgebra y Distributiva',
    subtitle: 'Cuadernillo pp. 24–29: habitaciones de colores para entender distributiva, factor común y binomio',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Un rectángulo partido en dos habitaciones',
        text: 'Imaginate una casa de alto a y largo (x + b). El área total es igual a sumar las dos habitaciones por separado.',
        formula: '\\text{Área} = a \\cdot (x + b)'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Distributiva: el de afuera saluda a TODOS',
        text: 'Multiplicar a por (x + b) significa multiplicar a por x y también a por b. Nadie se queda sin saludar.',
        formula: 'a(x + b) = ax + ab'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Factor común = el camino al revés',
        text: 'Si dos habitaciones comparten la misma pared de alto a, podés sacar esa a afuera del paréntesis.',
        formula: 'ax + ab = a(x + b)'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Cuadrado de un binomio = 4 piezas',
        text: 'Un cuadrado de lado (x + b) tiene 4 piezas: x², dos rectángulos bx y el cuadradito b². ¡Nunca te olvides del 2bx!',
        formula: '(x + b)^{2} = x^{2} + 2bx + b^{2}'
      }
    ]
  },
  systems: {
    label: '8. Sistemas de Ecuaciones',
    subtitle: 'Cuadernillo pp. 38–42: dos caminos que se cruzan en un único punto solución',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Primera ecuación = primer camino',
        text: 'Cada punto sobre la recta azul cumple la primera regla (y = x + 1). Hay infinitos puntos posibles.',
        formula: 'E_1: y = x + 1'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Segunda ecuación = segundo camino',
        text: 'La recta violeta muestra todos los puntos que cumplen la segunda regla (y = -x + 5).',
        formula: 'E_2: y = -x + 5'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Donde se cruzan está la respuesta',
        text: 'El punto dorado (2, 3) pertenece a los DOS caminos a la vez. Es la única pareja (x, y) que satisface todo.',
        formula: 'x + 1 = -x + 5 \\Rightarrow x = 2,\\; y = 3'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Comprobación en 5 segundos',
        text: 'Reemplazamos x = 2 e y = 3 en las dos reglas: 2 + 1 = 3 y -2 + 5 = 3. ¡Coinciden las dos!',
        formula: 'S = \\{(2,\\, 3)\\}'
      }
    ]
  },
  trig: {
    label: '3. Trigonometría',
    subtitle: 'Cuadernillo pp. 17–23: hipotenusa, cateto opuesto, adyacente, ángulos y escala en vivo',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Ubicá el ángulo α y la Hipotenusa',
        text: 'La hipotenusa (dorado) siempre está frente al ángulo recto de 90°. Es el lado más largo.',
        formula: 'H = \\text{lado opuesto a } 90^\\circ'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Diferenciá Opuesto y Adyacente',
        text: 'Frente a α está el Cateto Opuesto (rosa). Tocando α está el Cateto Adyacente (cian).',
        formula: '\\operatorname{sen}\\alpha = \\frac{CO}{H},\\quad \\cos\\alpha = \\frac{CA}{H}'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Jugá con la Escala k',
        text: 'Si multiplicás el triángulo por k, los lados crecen, ¡pero las razones sen(α) y cos(α) NO cambian!',
        formula: '\\frac{k\\cdot CO}{k\\cdot H} = \\frac{CO}{H}'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Círculo Unitario e Identidad',
        text: 'Cuando H = 1, los catetos son exactamente (cos α, sen α) y cumplen Pitágoras.',
        formula: '\\operatorname{sen}^2\\alpha + \\cos^2\\alpha = 1'
      }
    ]
  },
  shapes: {
    label: '4. Figuras y Pitágoras',
    subtitle: 'Cuadernillo pp. 17–23: jugá con la escala y compará perímetros, áreas y Pitágoras',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. El Cuadrado a escala L',
        text: 'Si duplicás el lado L, el perímetro se duplica (×2) pero el área se cuadruplica (×4).',
        formula: 'P = 4L,\\quad A = L^2'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. El Círculo y el Radián',
        text: 'Un radián es el ángulo cuyo arco mide exactamente igual que el radio r.',
        formula: 'C = 2\\pi r,\\quad A = \\pi r^2'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Triángulo y Teorema de Pitágoras',
        text: 'El área del cuadrado sobre la hipotenusa iguala la suma de las áreas sobre los catetos.',
        formula: 'a^2 + b^2 = c^2'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Proporción de Escala',
        text: 'En toda figura 2D, escalar por k multiplica longitudes por k y áreas por k².',
        formula: 'A(k\\cdot L) = k^2\\cdot A(L)'
      }
    ]
  },
  equations: {
    label: '6. Ecuaciones',
    subtitle: 'Cuadernillo pp. 30–34: balanza algebraica HD y despeje equivalente paso a paso',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Planteo en Equilibrio',
        text: 'Una ecuación ax + b = c es una balanza nivelada: ambos platillos pesan exactamente lo mismo.',
        formula: 'ax + b = c'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Operar en ambos miembros',
        text: 'Para quitar +b, restamos b en los dos platillos a la vez para no romper el equilibrio.',
        formula: 'ax + b - b = c - b \\implies ax = c - b'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Despejar la incógnita',
        text: 'Dividimos ambos platillos por a (con a ≠ 0) y encontramos el valor exacto de x.',
        formula: 'x = \\frac{c - b}{a}'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Verificación en vivo',
        text: 'Reemplazando x en la ecuación original, la aguja central vuelve exactamente a 0°.',
        formula: 'S = \\{x_0\\}'
      }
    ]
  },
  inequalities: {
    label: '7. Inecuaciones',
    subtitle: 'Cuadernillo pp. 35–37: intervalos, módulo como distancia y giro de flecha por negativo',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Región en la Recta Real',
        text: 'A diferencia de una ecuación, una inecuación pinta todo un intervalo infinito o acotado.',
        formula: '|x - c| \\le r \\iff c-r \\le x \\le c+r'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Paréntesis vs Corchetes',
        text: 'Punto relleno [ ] incluye el extremo; punto hueco ( ) lo excluye.',
        formula: '[a; b) = \\{x \\mid a \\le x < b\\}'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Multiplicar por Negativo',
        text: '¡Atención! Multiplicar o dividir por un negativo refleja la recta e invierte el signo (< pasa a >).',
        formula: 'a < b \\implies -a > -b'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Unión e Intersección',
        text: 'Menor que r (|x-c|<r) es intersección; mayor que r (|x-c|>r) es unión de dos semirrectas.',
        formula: '(-\\infty; c-r) \\cup (c+r; +\\infty)'
      }
    ]
  },
  logic: {
    label: '1. Conjuntos y Lógica',
    subtitle: 'Cuadernillo pp. 3–9: diagramas de Venn HD, conectivos ∧, ∨, ⇒ y tablas en vivo',
    cues: [
      {
        from: 0,
        to: 2.5,
        title: '1. Proposiciones P y Q',
        text: 'Cada proposición es Verdadera (V) o Falsa (F). Usá los botones P y Q para probar casos.',
        formula: 'P, Q \\in \\{\\text{V}, \\text{F}\\}'
      },
      {
        from: 2.5,
        to: 5.0,
        title: '2. Conjunción (P ∧ Q) — Intersección',
        text: 'Solo es Verdadera cuando P y Q son verdaderas al mismo tiempo (zona central).',
        formula: 'P \\land Q \\iff x \\in A \\cap B'
      },
      {
        from: 5.0,
        to: 7.5,
        title: '3. Disyunción (P ∨ Q) — Unión',
        text: 'Es Verdadera si al menos una de las dos se cumple (toda la unión de los círculos).',
        formula: 'P \\lor Q \\iff x \\in A \\cup B'
      },
      {
        from: 7.5,
        to: 10.0,
        title: '4. Implicación (P ⇒ Q)',
        text: 'Solo es Falsa si P es Verdadera y Q es Falsa (una promesa rota).',
        formula: 'P \\implies Q \\equiv \\neg P \\lor Q'
      }
    ]
  }
};

export default function GuidedAnimationStudio({
  initialTopic = 'logic'
}: {
  initialTopic?: StudioTopic;
}) {
  const [topic, setTopic] = useState<StudioTopic>(initialTopic);
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [expanded, setExpanded] = useState(false);

  // Interactive controls per topic
  const [angleDeg, setAngleDeg] = useState(37);
  const [scaleK, setScaleK] = useState(1.2);
  const [eqA, setEqA] = useState(2);
  const [eqB, setEqB] = useState(-2);
  const [eqC, setEqC] = useState(6);
  const [ineqCenter, setIneqCenter] = useState(1);
  const [ineqRadius, setIneqRadius] = useState(2.5);
  const [flipNeg, setFlipNeg] = useState(false);
  const [propP, setPropP] = useState(true);
  const [propQ, setPropQ] = useState(true);
  const [logicOp, setLogicOp] = useState<'AND' | 'OR' | 'IMP'>('AND');
  const [algA, setAlgA] = useState(3);
  const [algB, setAlgB] = useState(2);
  const [sysShift, setSysShift] = useState(5);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef(0);
  const stateRef = useRef({
    topic,
    playing,
    elapsed,
    angleDeg,
    scaleK,
    eqA,
    eqB,
    eqC,
    ineqCenter,
    ineqRadius,
    flipNeg,
    propP,
    propQ,
    logicOp,
    algA,
    algB,
    sysShift
  });

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  useEffect(() => {
    stateRef.current = {
      topic,
      playing,
      elapsed,
      angleDeg,
      scaleK,
      eqA,
      eqB,
      eqC,
      ineqCenter,
      ineqRadius,
      flipNeg,
      propP,
      propQ,
      logicOp,
      algA,
      algB,
      sysShift
    };
  }, [
    topic,
    playing,
    elapsed,
    angleDeg,
    scaleK,
    eqA,
    eqB,
    eqC,
    ineqCenter,
    ineqRadius,
    flipNeg,
    propP,
    propQ,
    logicOp,
    algA,
    algB,
    sysShift
  ]);

  useEffect(() => {
    elapsedRef.current = 0;
    setElapsed(0);
    setPlaying(true);
  }, [topic]);

  // 10-second loop timer (60fps ref for canvas, throttled UI state for React)
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let lastUiSync = last;
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      elapsedRef.current = (elapsedRef.current + dt) % DURATION;
      if (now - lastUiSync >= 80) {
        lastUiSync = now;
        setElapsed(elapsedRef.current);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing]);

  // HD Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    resize();

    const glowLine = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      lw = 3,
      blur = 14
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const drawBadge = (x: number, y: number, text: string, color: string) => {
      ctx.save();
      const fontSize = width > 720 ? 15 : 13;
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, monospace`;
      const pad = 8;
      const w = Math.min(ctx.measureText(text).width + 20, Math.max(40, width - pad * 2));
      const h = fontSize + 14;
      const cx = Math.min(Math.max(x, pad + w / 2), Math.max(pad + w / 2, width - pad - w / 2));
      const cy = Math.min(Math.max(y, pad + h / 2), Math.max(pad + h / 2, height - pad - h / 2));
      ctx.fillStyle = 'rgba(4, 9, 20, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy, Math.max(24, w - 16));
      ctx.restore();
    };

    const drawLeader = (x1: number, y1: number, x2: number, y2: number, color: string) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawGrid = () => {
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bg.addColorStop(0, '#0c1b33');
      bg.addColorStop(0.6, '#060d1b');
      bg.addColorStop(1, '#02050c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      const step = 36;
      for (let x = (width / 2) % step; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = (height / 2) % step; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    };

    const drawFrame = () => {
      if (width < 20 || height < 20) {
        raf = window.requestAnimationFrame(drawFrame);
        return;
      }
      const s = stateRef.current;
      const t = s.playing ? elapsedRef.current : s.elapsed; // 0..10
      const phase = Math.floor(t / 2.5); // 0, 1, 2, 3
      const pulse = 0.5 + 0.5 * Math.sin(t * 4);

      drawGrid();

      const padX = Math.max(22, width * 0.045);
      const topSafe = 54;
      const botSafe = height - 86;
      const availW = Math.max(220, width - padX * 2);
      const availH = Math.max(170, botSafe - topSafe);
      const stageMidX = width * 0.5;
      const stageMidY = topSafe + availH * 0.5;

      if (s.topic === 'trig') {
        const rad = (s.angleDeg * Math.PI) / 180;
        const animScale = phase === 2 ? s.scaleK * (0.88 + 0.18 * Math.sin((t - 5) * 2.5)) : s.scaleK;
        const normScale = Math.max(0.68, Math.min(1.25, 0.72 + (animScale - 0.6) * 0.52));
        const fitH = Math.min(
          (availW * 0.56) / Math.max(0.42, Math.cos(rad)),
          (availH * 0.74) / Math.max(0.42, Math.sin(rad))
        );
        const H = Math.max(130, Math.min(fitH * normScale, Math.min(availW * 0.72, availH * 0.84)));
        const CA = H * Math.cos(rad);
        const CO = H * Math.sin(rad);

        const originX = stageMidX - CA * 0.56;
        const originY = stageMidY + CO * 0.46;
        const rightX = originX + CA;
        const rightY = originY;
        const topX = rightX;
        const topY = originY - CO;

        // Subtle orthogonal guide axes and Quadrant-I arc inside safe bounds
        ctx.save();
        ctx.beginPath();
        ctx.rect(padX * 0.5, topSafe + 2, width - padX, botSafe - topSafe - 4);
        ctx.clip();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(originX - 24, originY);
        ctx.lineTo(originX + Math.min(H * 1.06, availW * 0.72), originY);
        ctx.moveTo(originX, originY + 18);
        ctx.lineTo(originX, Math.max(topSafe + 6, originY - H * 1.04));
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = phase === 3 ? 'rgba(167, 139, 250, 0.78)' : 'rgba(167, 139, 250, 0.28)';
        ctx.lineWidth = phase === 3 ? 2.4 : 1.4;
        ctx.setLineDash([5, 5]);
        ctx.arc(originX, originY, H, -Math.PI * 0.54, 0.08);
        ctx.stroke();
        ctx.restore();

        // Fill subtle triangle interior
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(rightX, rightY);
        ctx.lineTo(topX, topY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(34, 211, 238, 0.09)';
        ctx.fill();

        // Right angle square marker
        const sq = Math.min(24, Math.min(CA, CO) * 0.22);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(rightX - sq, rightY - sq, sq, sq);

        // Angle α arc
        const arcAlphaR = Math.min(52, H * 0.24);
        ctx.beginPath();
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2.8;
        ctx.arc(originX, originY, arcAlphaR, -rad, 0);
        ctx.stroke();

        // Angle β = 90 - α arc
        const arcBetaR = Math.min(44, H * 0.2);
        ctx.beginPath();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.arc(topX, topY, arcBetaR, Math.PI / 2, Math.PI - rad);
        ctx.stroke();

        // Sides with phase-driven emphasis
        const hWidth = phase === 0 ? 4.5 + pulse * 2 : 3.6;
        const cWidth = phase === 1 ? 4.5 + pulse * 2 : 3.6;

        glowLine(originX, originY, topX, topY, '#fde047', hWidth, phase === 0 ? 22 : 10);
        glowLine(originX, originY, rightX, rightY, '#22d3ee', cWidth, phase === 1 ? 22 : 10);
        glowLine(rightX, rightY, topX, topY, '#fb7185', cWidth, phase === 1 ? 22 : 10);

        const lenH = s.scaleK;
        const lenCA = lenH * Math.cos(rad);
        const lenCO = lenH * Math.sin(rad);

        // Zero-collision badges with dashed leaders in separate sectors
        const alphaPinX = originX + Math.cos(-rad * 0.5) * arcAlphaR;
        const alphaPinY = originY + Math.sin(-rad * 0.5) * arcAlphaR;
        const alphaBadgeX = originX - 58;
        const alphaBadgeY = originY - 24;
        drawLeader(alphaPinX, alphaPinY, alphaBadgeX, alphaBadgeY, '#a78bfa');
        drawBadge(alphaBadgeX, alphaBadgeY, `α = ${s.angleDeg}°`, '#a78bfa');

        const betaPinX = topX + Math.cos(Math.PI * 0.75 - rad * 0.5) * arcBetaR;
        const betaPinY = topY + Math.sin(Math.PI * 0.75 - rad * 0.5) * arcBetaR;
        const betaBadgeX = topX + 62;
        const betaBadgeY = Math.max(topSafe + 16, topY - 8);
        drawLeader(betaPinX, betaPinY, betaBadgeX, betaBadgeY, '#34d399');
        drawBadge(betaBadgeX, betaBadgeY, `β = ${90 - s.angleDeg}°`, '#34d399');

        const hMidX = (originX + topX) / 2;
        const hMidY = (originY + topY) / 2;
        const nx = -Math.sin(rad);
        const ny = -Math.cos(rad);
        const hBadgeX = hMidX + nx * 52 - 58;
        const hBadgeY = hMidY + ny * 46 - 8;
        drawLeader(hMidX, hMidY, hBadgeX, hBadgeY, '#fde047');
        drawBadge(hBadgeX, hBadgeY, `Hipotenusa H = ${lenH.toFixed(2)}`, '#fde047');

        drawBadge(
          (originX + rightX) / 2,
          Math.min(botSafe - 16, originY + 28),
          `Cateto Adyacente CA = ${lenCA.toFixed(2)}`,
          '#22d3ee'
        );

        const coPinY = originY - CO * 0.44;
        const coBadgeX = rightX + 98;
        drawLeader(rightX, coPinY, coBadgeX, coPinY, '#fb7185');
        drawBadge(coBadgeX, coPinY, `Opuesto CO = ${lenCO.toFixed(2)}`, '#fb7185');

        // Live invariant ratios HUD pinned cleanly in top-right safe area
        drawBadge(
          width - 14,
          24,
          `sen(α) = CO/H = ${Math.sin(rad).toFixed(3)} · cos(α) = ${Math.cos(rad).toFixed(3)}`,
          '#e2e8f0'
        );
      } else if (s.topic === 'shapes') {
        const k = phase === 3 ? s.scaleK * (0.88 + 0.18 * Math.sin(t * 2.5)) : s.scaleK;
        const colW = availW / 3;
        const scaleFactor = Math.max(0.68, Math.min(1.18, 0.72 + (k - 0.6) * 0.42));
        const base = Math.min(colW * 0.72, availH * 0.58) * scaleFactor;
        const cy = stageMidY - 14;
        const labelY = Math.min(botSafe - 16, cy + base * 0.56 + 26);

        // 1. Square (left)
        const x1 = padX + colW * 0.5;
        const sqX = x1 - base / 2;
        const sqY = cy - base / 2;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
        ctx.fillRect(sqX, sqY, base, base);
        glowLine(sqX, sqY, sqX + base, sqY, '#22d3ee', phase === 0 ? 4.5 : 3);
        glowLine(sqX + base, sqY, sqX + base, sqY + base, '#22d3ee', phase === 0 ? 4.5 : 3);
        glowLine(sqX + base, sqY + base, sqX, sqY + base, '#22d3ee', phase === 0 ? 4.5 : 3);
        glowLine(sqX, sqY + base, sqX, sqY, '#22d3ee', phase === 0 ? 4.5 : 3);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = `700 ${Math.max(13, Math.round(base * 0.12))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`L = ${k.toFixed(1)}`, x1, cy);
        drawBadge(x1, labelY, `Cuadrado · A=${(k * k).toFixed(2)}`, '#22d3ee');

        // 2. Circle (center)
        const x2 = stageMidX;
        const r = base * 0.52;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(167, 139, 250, 0.14)';
        ctx.arc(x2, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = phase === 1 ? 4.5 : 3;
        ctx.arc(x2, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        const sweepAngle = phase === 1 ? Math.min(1, ((t - 2.5) / 2.5) * 1.2) : 1;
        glowLine(x2, cy, x2 + r, cy, '#fde047', 2.8);
        glowLine(x2, cy, x2 + Math.cos(-sweepAngle) * r, cy + Math.sin(-sweepAngle) * r, '#fde047', 2.8);
        ctx.fillStyle = '#fde047';
        ctx.font = `700 ${Math.max(12, Math.round(r * 0.22))}px ui-monospace, monospace`;
        ctx.fillText(`r=${(k * 0.5).toFixed(2)}`, x2 + r * 0.48, cy + 16);
        drawBadge(x2, labelY, `Círculo · A=${(Math.PI * (k * 0.5) ** 2).toFixed(2)}`, '#a78bfa');

        // 3. Right Triangle 3-4-5 (right)
        const x3 = width - padX - colW * 0.5;
        const ta = base * 0.92;
        const tb = base * 0.72;
        const ty = cy + tb * 0.5;
        ctx.beginPath();
        ctx.moveTo(x3 - ta / 2, ty);
        ctx.lineTo(x3 + ta / 2, ty);
        ctx.lineTo(x3 + ta / 2, ty - tb);
        ctx.closePath();
        ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
        ctx.fill();
        glowLine(x3 - ta / 2, ty, x3 + ta / 2, ty, '#34d399', phase === 2 ? 4.5 : 3);
        glowLine(x3 + ta / 2, ty, x3 + ta / 2, ty - tb, '#fb7185', phase === 2 ? 4.5 : 3);
        glowLine(x3 - ta / 2, ty, x3 + ta / 2, ty - tb, '#fde047', phase === 2 ? 4.5 : 3);
        const sq3 = Math.min(18, ta * 0.14);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x3 + ta / 2 - sq3, ty - sq3, sq3, sq3);
        ctx.fillStyle = '#d1fae5';
        ctx.font = `700 ${Math.max(11, Math.round(base * 0.095))}px ui-monospace, monospace`;
        ctx.fillText('3k·4k·5k', x3 + ta * 0.12, ty - tb * 0.25);
        drawBadge(x3, labelY, `Triángulo 3-4-5`, '#34d399');
      } else if (s.topic === 'equations') {
        const sol = (s.eqC - s.eqB) / (s.eqA || 1);
        const tilt = phase === 0 ? 0 : phase === 1 ? Math.sin((t - 2.5) * 3) * 0.06 : 0;
        const cx = stageMidX;
        const pivotY = topSafe + availH * 0.28;
        const arm = availW * 0.34;
        const baseY = botSafe - 10;

        // Fulcrum base stand and pillar
        glowLine(cx - availW * 0.14, baseY, cx + availW * 0.14, baseY, '#475569', 5, 0);
        glowLine(cx, baseY, cx, pivotY, '#64748b', 5, 0);
        ctx.beginPath();
        ctx.fillStyle = '#22d3ee';
        ctx.arc(cx, pivotY, 10, 0, Math.PI * 2);
        ctx.fill();

        const lx = cx - Math.cos(tilt) * arm;
        const ly = pivotY - Math.sin(tilt) * arm;
        const rx = cx + Math.cos(tilt) * arm;
        const ry = pivotY + Math.sin(tilt) * arm;
        glowLine(lx, ly, rx, ry, '#22d3ee', 4.5, 16);

        // Left & Right pans scaled generously to stage
        const panDrop = availH * 0.36;
        const panHalf = Math.min(availW * 0.15, 115);
        glowLine(lx, ly, lx, ly + panDrop, 'rgba(148,163,184,0.65)', 2, 0);
        glowLine(rx, ry, rx, ry + panDrop, 'rgba(148,163,184,0.65)', 2, 0);
        glowLine(lx - panHalf, ly + panDrop, lx + panHalf, ly + panDrop, '#22d3ee', 4.5, 12);
        glowLine(rx - panHalf, ry + panDrop, rx + panHalf, ry + panDrop, '#a78bfa', 4.5, 12);

        const leftText =
          phase >= 2
            ? 'x'
            : phase === 1
              ? `${s.eqA}x`
              : `${s.eqA}x ${s.eqB >= 0 ? '+' : '-'} ${Math.abs(s.eqB)}`;
        const rightText =
          phase >= 2
            ? `${sol.toFixed(2)}`
            : phase === 1
              ? `${s.eqC - s.eqB}`
              : `${s.eqC}`;

        const boxW = panHalf * 1.45;
        const boxH = Math.min(58, availH * 0.22);
        const drawWeightBox = (bx: number, by: number, text: string, color: string, fill: string) => {
          ctx.save();
          ctx.fillStyle = fill;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.shadowColor = color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.roundRect(bx - boxW / 2, by - boxH - 4, boxW, boxH, 10);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 ${width > 560 ? 20 : 16}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, bx, by - boxH / 2 - 4, boxW - 14);
          ctx.restore();
        };

        drawWeightBox(lx, ly + panDrop, leftText, '#22d3ee', 'rgba(34, 211, 238, 0.2)');
        drawWeightBox(rx, ry + panDrop, rightText, '#a78bfa', 'rgba(167, 139, 250, 0.22)');
        drawBadge(width - 14, 24, `Solución exacta: x = ${sol.toFixed(2)}`, '#34d399');
      } else if (s.topic === 'inequalities') {
        const midX = stageMidX;
        const lineY = stageMidY + 18;
        const span = availW * 0.44;
        const unit = span / 6;
        const ribbonH = Math.min(54, availH * 0.24);

        const isFlipped = s.flipNeg || phase === 2;
        const c = isFlipped ? -s.ineqCenter : s.ineqCenter;
        const a = Math.max(-6, Math.min(6, c - s.ineqRadius));
        const b = Math.max(-6, Math.min(6, c + s.ineqRadius));
        const ax = midX + a * unit;
        const bx = midX + b * unit;

        if (phase === 3) {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
          ctx.fillRect(midX - span - 18, lineY - ribbonH, Math.max(0, ax - (midX - span - 18)), ribbonH);
          ctx.fillRect(bx, lineY - ribbonH, Math.max(0, midX + span + 18 - bx), ribbonH);
          glowLine(midX - span - 18, lineY, ax, lineY, '#fb923c', 6, 16);
          glowLine(bx, lineY, midX + span + 18, lineY, '#fb923c', 6, 16);
          drawBadge(width - 14, 24, `|x - ${c.toFixed(1)}| > ${s.ineqRadius.toFixed(1)} (Unión)`, '#fb923c');
        } else {
          ctx.fillStyle = isFlipped ? 'rgba(251, 113, 133, 0.22)' : 'rgba(52, 211, 153, 0.22)';
          ctx.fillRect(ax, lineY - ribbonH, Math.max(2, bx - ax), ribbonH);
          glowLine(ax, lineY, bx, lineY, isFlipped ? '#fb7185' : '#34d399', 6, 16);
          drawBadge(
            width - 14,
            24,
            isFlipped
              ? `Reflejado por (-1): [${a.toFixed(1)} ; ${b.toFixed(1)}]`
              : `Intervalo [${a.toFixed(1)} ; ${b.toFixed(1)}]`,
            isFlipped ? '#fb7185' : '#34d399'
          );
        }

        // Main axis + arrowheads
        const leftEnd = midX - span - 22;
        const rightEnd = midX + span + 22;
        glowLine(leftEnd, lineY, rightEnd, lineY, 'rgba(226, 232, 240, 0.72)', 2.4, 0);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.beginPath();
        ctx.moveTo(leftEnd - 8, lineY);
        ctx.lineTo(leftEnd + 4, lineY - 6);
        ctx.lineTo(leftEnd + 4, lineY + 6);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(rightEnd + 8, lineY);
        ctx.lineTo(rightEnd - 4, lineY - 6);
        ctx.lineTo(rightEnd - 4, lineY + 6);
        ctx.closePath();
        ctx.fill();

        for (let i = -6; i <= 6; i++) {
          const px = midX + i * unit;
          ctx.beginPath();
          ctx.strokeStyle = i === 0 ? '#fde047' : 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = i === 0 ? 2.6 : 1.5;
          ctx.moveTo(px, lineY - 9);
          ctx.lineTo(px, lineY + 9);
          ctx.stroke();
          if (i % 2 === 0 || availW > 520) {
            ctx.fillStyle = i === 0 ? '#fde047' : '#cbd5e1';
            ctx.font = '700 13px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i), px, lineY + 26);
          }
        }

        const endBadgeY = Math.max(topSafe + 18, lineY - ribbonH - 20);
        const endColor = phase === 3 ? '#fb923c' : isFlipped ? '#fb7185' : '#34d399';
        for (const item of [
          { px: ax, label: a.toFixed(1), dx: -16 },
          { px: bx, label: b.toFixed(1), dx: 16 }
        ]) {
          drawLeader(item.px, lineY - 9, item.px + item.dx, endBadgeY, endColor);
          drawBadge(item.px + item.dx, endBadgeY, item.label, endColor);
          ctx.beginPath();
          ctx.fillStyle = phase === 1 ? '#040914' : endColor;
          ctx.strokeStyle = endColor;
          ctx.lineWidth = 2.8;
          ctx.arc(item.px, lineY, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (s.topic === 'logic') {
        const cx = stageMidX;
        const cy = stageMidY - 8;
        const r = Math.min(availW * 0.25, availH * 0.39);
        const dx = r * 0.56;

        const op = phase === 1 ? 'AND' : phase === 2 ? 'OR' : phase === 3 ? 'IMP' : s.logicOp;
        const pTrue = s.propP;
        const qTrue = s.propQ;
        const result = op === 'AND' ? pTrue && qTrue : op === 'OR' ? pTrue || qTrue : !pTrue || qTrue;

        // Universe box hint for implication when !P
        if (op === 'IMP' && !pTrue) {
          ctx.save();
          ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(cx - dx - r - 18, cy - r - 12, (dx + r + 18) * 2, (r + 12) * 2, 14);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        const drawCircleBase = (x: number, color: string, active: boolean) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, cy, r, 0, Math.PI * 2);
          ctx.fillStyle =
            op === 'OR' && (pTrue || qTrue) && active
              ? `${color}40`
              : op === 'IMP' && qTrue && x > cx
                ? 'rgba(52, 211, 153, 0.32)'
                : 'rgba(15, 23, 42, 0.48)';
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = active ? 3.5 : 1.9;
          ctx.stroke();
          ctx.restore();
        };

        drawCircleBase(cx - dx, '#22d3ee', pTrue);
        drawCircleBase(cx + dx, '#a78bfa', qTrue);

        if (op === 'AND' && result) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx - dx, cy, r, 0, Math.PI * 2);
          ctx.clip();
          ctx.beginPath();
          ctx.arc(cx + dx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.48)';
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = '#e0f2fe';
        ctx.font = `700 ${Math.max(18, Math.round(r * 0.26))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', cx - dx - r * 0.36, cy);
        ctx.fillStyle = '#ede9fe';
        ctx.fillText('Q', cx + dx + r * 0.36, cy);

        drawBadge(cx - dx - r * 0.65, Math.max(topSafe + 16, cy - r + 10), `P = ${pTrue ? 'V' : 'F'}`, '#22d3ee');
        drawBadge(cx + dx + r * 0.65, Math.max(topSafe + 16, cy - r + 10), `Q = ${qTrue ? 'V' : 'F'}`, '#a78bfa');

        const opLabel = op === 'AND' ? 'P ∧ Q' : op === 'OR' ? 'P ∨ Q' : 'P ⇒ Q';
        drawBadge(
          stageMidX,
          botSafe - 16,
          `${opLabel} = ${result ? 'VERDADERO' : 'FALSO'}`,
          result ? '#34d399' : '#fb7185'
        );
      } else if (s.topic === 'operations') {
        const cx = stageMidX;
        const cy = stageMidY;
        if (t < 2.5) {
          const barW = availW * 0.82;
          const barH = Math.min(104, availH * 0.36);
          const x0 = cx - barW / 2;
          const y0 = cy - 6 - barH / 2;
          const splitProgress = Math.min(1, t / 1.4);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
          ctx.fillRect(x0, y0, barW * 0.5, barH);
          ctx.fillStyle = 'rgba(167, 139, 250, 0.38)';
          ctx.fillRect(x0 + barW * 0.5, y0, barW * 0.25, barH);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.8;
          ctx.strokeRect(x0, y0, barW, barH);
          for (let i = 1; i < 4; i++) {
            const lx = x0 + (barW * i) / 4;
            ctx.strokeStyle = i === 1 ? `rgba(253, 224, 71, ${splitProgress})` : 'rgba(226, 232, 240, 0.8)';
            ctx.lineWidth = i === 1 ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(lx, y0);
            ctx.lineTo(lx, y0 + barH);
            ctx.stroke();
          }
          ctx.fillStyle = '#f8fafc';
          ctx.font = `700 ${Math.max(15, Math.round(barH * 0.26))}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i < 3 ? '#f8fafc' : '#64748b';
            ctx.fillText('1/4', x0 + barW * (i + 0.5) / 4, y0 + barH / 2);
          }
          drawBadge(x0 + barW * 0.25, Math.max(topSafe + 18, y0 - 28), '1/2 = 2/4', '#22d3ee');
          drawBadge(x0 + barW * 0.625, Math.max(topSafe + 18, y0 - 28), '+ 1/4', '#a78bfa');
          drawBadge(cx, Math.min(botSafe - 16, y0 + barH + 30), 'Total pintado = 3 de 4 partes (3/4)', '#34d399');
        } else if (t < 5.0) {
          const local = (t - 2.5) / 2.5;
          const count = Math.min(8, Math.max(1, Math.ceil(local * 8)));
          const gap = 16;
          const size = Math.min((availW * 0.76 - 3 * gap) / 4, (availH * 0.64 - gap) / 2);
          const startX = cx - (4 * size + 3 * gap) / 2;
          const startY = cy - (2 * size + gap) / 2 - 14;
          for (let i = 0; i < count; i++) {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const bx = startX + col * (size + gap);
            const by = startY + row * (size + gap);
            ctx.fillStyle = row === 0 ? 'rgba(34, 211, 238, 0.34)' : 'rgba(167, 139, 250, 0.36)';
            ctx.strokeStyle = row === 0 ? '#22d3ee' : '#a78bfa';
            ctx.lineWidth = 2.8;
            ctx.fillRect(bx, by, size, size);
            ctx.strokeRect(bx, by, size, size);
            ctx.fillStyle = '#f8fafc';
            ctx.font = `700 ${Math.round(size * 0.36)}px ui-monospace, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i + 1), bx + size / 2, by + size / 2);
          }
          drawBadge(cx, Math.min(botSafe - 16, startY + 2 * size + gap + 28), '2³ = 2 × 2 × 2 = 8 bloques', '#fde047');
        } else if (t < 7.5) {
          const cell = Math.min(availW * 0.2, availH * 0.23);
          const grid = cell * 3;
          const gx = cx - grid / 2;
          const gy = cy - grid / 2 - 16;
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.fillStyle = 'rgba(52, 211, 153, 0.26)';
              ctx.strokeStyle = '#34d399';
              ctx.lineWidth = 2.6;
              ctx.fillRect(gx + c * cell, gy + r * cell, cell, cell);
              ctx.strokeRect(gx + c * cell, gy + r * cell, cell, cell);
              ctx.fillStyle = '#d1fae5';
              ctx.font = `700 ${Math.max(12, Math.round(cell * 0.28))}px ui-monospace, monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(r * 3 + c + 1), gx + c * cell + cell / 2, gy + r * cell + cell / 2);
            }
          }
          glowLine(gx, gy + grid + 12, gx + grid, gy + grid + 12, '#fde047', 4, 10);
          drawBadge(cx, Math.min(botSafe - 16, gy + grid + 38), 'Lado = 3  →  √9 = 3 (9 baldosas)', '#fde047');
        } else {
          const yLine = cy + 34;
          const xStart = padX + 12;
          const xEnd = width - padX - 12;
          const mapX = (n: number) => xStart + ((n + 6) / 12) * (xEnd - xStart);
          glowLine(xStart, yLine, xEnd, yLine, '#cbd5e1', 3, 4);
          for (let n = -5; n <= 5; n++) {
            const tx = mapX(n);
            ctx.strokeStyle = n === 0 ? '#fde047' : '#64748b';
            ctx.lineWidth = n === 0 ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(tx, yLine - 10);
            ctx.lineTo(tx, yLine + 10);
            ctx.stroke();
            ctx.fillStyle = n === 0 ? '#fde047' : '#cbd5e1';
            ctx.font = '700 12px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(n), tx, yLine + 24);
          }
          const p = Math.min(1, (t - 7.5) / 1.8);
          const xFrom = mapX(-5);
          const xTo = mapX(3);
          const xCur = xFrom + (xTo - xFrom) * p;
          const peakY = stageMidY - availH * 0.34;
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(xFrom, yLine - 12);
          ctx.quadraticCurveTo((xFrom + xCur) / 2, peakY, xCur, yLine - 12);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(xFrom, yLine, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(xCur, yLine, 7, 0, Math.PI * 2);
          ctx.fill();
          drawBadge(xFrom + 28, Math.min(botSafe - 16, yLine + 50), 'Arranca en -5', '#fb7185');
          drawBadge((xFrom + xCur) / 2, Math.max(topSafe + 18, peakY + 24), 'Salta +8 → llega a +3', '#34d399');
        }
      } else if (s.topic === 'algebra') {
        const cx = stageMidX;
        const cy = stageMidY - 10;
        const a = s.algA;
        const b = s.algB;
        if (t < 7.5) {
          const totalW = availW * 0.72;
          const hPx = availH * 0.56 * (0.72 + (a - 2) * 0.09);
          const wX = totalW * (3.2 / (3.2 + b * 0.7));
          const wB = totalW - wX;
          const x0 = cx - totalW / 2;
          const y0 = cy - hPx / 2;
          const sep = t >= 2.5 && t < 5.0 ? 26 : 0;

          ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3;
          ctx.fillRect(x0 - sep / 2, y0, wX, hPx);
          ctx.strokeRect(x0 - sep / 2, y0, wX, hPx);

          ctx.fillStyle = 'rgba(167, 139, 250, 0.28)';
          ctx.strokeStyle = '#a78bfa';
          ctx.fillRect(x0 + wX + sep / 2, y0, wB, hPx);
          ctx.strokeRect(x0 + wX + sep / 2, y0, wB, hPx);

          ctx.fillStyle = '#e0f2fe';
          ctx.font = `700 ${Math.max(16, Math.round(hPx * 0.17))}px ui-monospace, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${a}·x = ${a}x`, x0 - sep / 2 + wX / 2, y0 + hPx / 2);
          ctx.fillStyle = '#ede9fe';
          ctx.fillText(`${a}·${b} = ${a * b}`, x0 + wX + sep / 2 + wB / 2, y0 + hPx / 2);

          drawBadge(x0 - sep / 2 - 44, y0 + hPx / 2, `a = ${a}`, '#fde047');
          drawBadge(cx, Math.min(botSafe - 16, y0 + hPx + 28), `${a}(x + ${b}) = ${a}x + ${a * b}`, '#34d399');
        } else {
          const S = Math.min(availW * 0.64, availH * 0.68);
          const sX = Math.round(S * (3.2 / (3.2 + b * 0.55)));
          const sB = Math.round(S - sX);
          const x0 = cx - S / 2;
          const y0 = stageMidY - 12 - S / 2;
          ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2.8;
          ctx.fillRect(x0, y0, sX, sX);
          ctx.strokeRect(x0, y0, sX, sX);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          ctx.strokeStyle = '#fde047';
          ctx.fillRect(x0 + sX, y0, sB, sX);
          ctx.strokeRect(x0 + sX, y0, sB, sX);
          ctx.fillRect(x0, y0 + sX, sX, sB);
          ctx.strokeRect(x0, y0 + sX, sX, sB);
          ctx.fillStyle = 'rgba(167, 139, 250, 0.32)';
          ctx.strokeStyle = '#a78bfa';
          ctx.fillRect(x0 + sX, y0 + sX, sB, sB);
          ctx.strokeRect(x0 + sX, y0 + sX, sB, sB);

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#e0f2fe';
          ctx.font = `700 ${Math.max(18, Math.round(sX * 0.24))}px ui-monospace, monospace`;
          ctx.fillText('x²', x0 + sX / 2, y0 + sX / 2);
          ctx.fillStyle = '#fef9c3';
          ctx.font = `700 ${Math.max(14, Math.round(sB * 0.28))}px ui-monospace, monospace`;
          ctx.fillText(`${b}x`, x0 + sX + sB / 2, y0 + sX / 2);
          ctx.fillText(`${b}x`, x0 + sX / 2, y0 + sX + sB / 2);
          ctx.fillStyle = '#ede9fe';
          ctx.fillText(`${b * b}`, x0 + sX + sB / 2, y0 + sX + sB / 2);

          drawBadge(cx, Math.min(botSafe - 16, y0 + S + 26), `(x + ${b})² = x² + ${2 * b}x + ${b * b}`, '#34d399');
        }
      } else if (s.topic === 'systems') {
        const plotW = availW * 0.82;
        const plotH = availH * 0.8;
        const plotLeft = stageMidX - plotW / 2;
        const plotTop = stageMidY - plotH / 2;
        const xMin = -1.5;
        const xMax = 6.5;
        const yMin = -1;
        const yMax = 6.5;
        const toX = (x: number) => plotLeft + ((x - xMin) / (xMax - xMin)) * plotW;
        const toY = (y: number) => plotTop + plotH - ((y - yMin) / (yMax - yMin)) * plotH;
        const b2 = s.sysShift;

        // Subtle coordinate grid + integer labels
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = -1; gx <= 6; gx++) {
          const px = toX(gx);
          ctx.beginPath();
          ctx.moveTo(px, plotTop);
          ctx.lineTo(px, plotTop + plotH);
          ctx.stroke();
          ctx.fillStyle = gx === 0 ? '#fde047' : '#94a3b8';
          ctx.font = '11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(String(gx), px, toY(0) + 6);
        }
        for (let gy = 0; gy <= 6; gy++) {
          const py = toY(gy);
          ctx.beginPath();
          ctx.moveTo(plotLeft, py);
          ctx.lineTo(plotLeft + plotW, py);
          ctx.stroke();
          if (gy !== 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '11px ui-monospace, monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(gy), toX(0) - 6, py);
          }
        }

        // Main axes
        glowLine(plotLeft, toY(0), plotLeft + plotW, toY(0), 'rgba(226, 232, 240, 0.65)', 2, 0);
        glowLine(toX(0), plotTop, toX(0), plotTop + plotH, 'rgba(226, 232, 240, 0.65)', 2, 0);

        // Plot border
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(plotLeft, plotTop, plotW, plotH);

        // Lines clipped cleanly to plot frame
        ctx.save();
        ctx.beginPath();
        ctx.rect(plotLeft, plotTop, plotW, plotH);
        ctx.clip();

        const p1 = Math.min(1, t / 2.2);
        const x1End = xMin + (xMax - xMin) * p1;
        glowLine(toX(xMin), toY(xMin + 1), toX(x1End), toY(x1End + 1), '#22d3ee', 4, 14);

        if (t >= 2.2) {
          const p2 = Math.min(1, (t - 2.2) / 2.2);
          const x2End = xMin + (xMax - xMin) * p2;
          glowLine(toX(xMin), toY(-xMin + b2), toX(x2End), toY(-x2End + b2), '#a78bfa', 4, 14);
        }
        ctx.restore();

        const ix = (b2 - 1) / 2;
        const iy = ix + 1;
        if (t >= 4.8) {
          const sx = toX(ix);
          const sy = toY(iy);
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, toY(0));
          ctx.moveTo(sx, sy);
          ctx.lineTo(toX(0), sy);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(sx, sy, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 18;
          ctx.fill();
          ctx.restore();
          drawLeader(sx, sy, sx, Math.max(topSafe + 20, sy - 38), '#fde047');
          drawBadge(sx, Math.max(topSafe + 20, sy - 38), `Cruce: (${ix.toFixed(1)}, ${iy.toFixed(1)})`, '#fde047');
        }
        drawBadge(plotLeft + 68, plotTop + 20, 'y = x + 1', '#22d3ee');
        drawBadge(plotLeft + plotW - 76, plotTop + 20, `y = -x + ${b2}`, '#a78bfa');
      }

      raf = window.requestAnimationFrame(drawFrame);
    };

    raf = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, [expanded]);

  const meta = TOPIC_META[topic];
  const currentCue = useMemo(
    () => meta.cues.find((c) => elapsed >= c.from && elapsed < c.to) ?? meta.cues[0],
    [meta, elapsed]
  );

  const studioContent = (
    <div className={`studio-wrap ${expanded ? 'is-fullscreen' : ''}`}>
      <div className="studio-topics-bar">
        <div className="studio-topics">
          {STUDIO_TOPIC_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className={`chip ${topic === key ? 'active' : ''}`}
              onClick={() => setTopic(key)}
            >
              {TOPIC_META[key].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`chip ${expanded ? 'active' : ''}`}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? '✕ Salir de pantalla completa' : '⛶ Pantalla completa'}
        </button>
      </div>

      <div className="studio-grid">
        <div className="studio-stage">
          <div className="studio-canvas-wrap">
            <canvas
              ref={canvasRef}
              className="studio-canvas"
              aria-label={`Animación HD de ${meta.label}`}
            />
            <div className="studio-time-pill">
              {elapsed.toFixed(1)}s / 10.0s
            </div>
            <div className="studio-caption-overlay">
              <strong>{currentCue.title}</strong>
              <span>{currentCue.text}</span>
            </div>
          </div>

          <div className="studio-timeline">
            <button
              type="button"
              className="chip active"
              onClick={() => setPlaying((p) => !p)}
            >
              <Icon name={playing ? 'clock' : 'play'} size={13} />
              {playing ? 'Pausar' : 'Reproducir'}
            </button>
            <input
              type="range"
              min="0"
              max={DURATION - 0.05}
              step="0.05"
              value={elapsed}
              onChange={(e) => {
                const next = Number(e.target.value);
                setPlaying(false);
                elapsedRef.current = next;
                setElapsed(next);
              }}
              aria-label="Línea de tiempo de 10 segundos"
              style={{ flex: 1, accentColor: '#2b59c3' }}
            />
            <button
              type="button"
              className="chip"
              onClick={() => {
                elapsedRef.current = 0;
                setElapsed(0);
                setPlaying(true);
              }}
            >
              ↺ 10s
            </button>
          </div>
        </div>

        <div className="studio-guide">
          <div className="studio-cue-active">
            <span className="eyebrow">Guía en vivo · {meta.label}</span>
            <h4>{currentCue.title}</h4>
            <p>{currentCue.text}</p>
            <div className="math3d-formula">
              <KaTeXInline math={currentCue.formula} />
            </div>
          </div>

          <div className="studio-cues-list">
            {meta.cues.map((cue) => {
              const active = cue.title === currentCue.title;
              return (
                <button
                  key={cue.title}
                  type="button"
                  className={`studio-cue-btn ${active ? 'active' : ''}`}
                  onClick={() => {
                    elapsedRef.current = cue.from + 0.1;
                    setElapsed(cue.from + 0.1);
                    setPlaying(true);
                  }}
                >
                  <span>{cue.from}s–{cue.to}s</span>
                  <strong>{cue.title}</strong>
                </button>
              );
            })}
          </div>

          <div className="studio-controls">
            {topic === 'trig' ? (
              <>
                <label className="slider">
                  <span className="slider-label">Ángulo α <strong style={{ color: '#a78bfa' }}>{angleDeg}°</strong></span>
                  <input type="range" min="15" max="75" step="1" value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} style={{ accentColor: '#a78bfa' }} />
                </label>
                <label className="slider">
                  <span className="slider-label">Escala k <strong style={{ color: '#fde047' }}>{scaleK.toFixed(1)}x</strong></span>
                  <input type="range" min="0.6" max="1.6" step="0.1" value={scaleK} onChange={(e) => setScaleK(Number(e.target.value))} style={{ accentColor: '#fde047' }} />
                </label>
              </>
            ) : null}

            {topic === 'shapes' ? (
              <label className="slider">
                <span className="slider-label">Escala global <strong style={{ color: '#22d3ee' }}>{scaleK.toFixed(1)}x</strong></span>
                <input type="range" min="0.6" max="1.8" step="0.1" value={scaleK} onChange={(e) => setScaleK(Number(e.target.value))} style={{ accentColor: '#22d3ee' }} />
              </label>
            ) : null}

            {topic === 'equations' ? (
              <div className="math3d-sliders">
                <label className="slider">
                  <span className="slider-label">a = <strong style={{ color: '#22d3ee' }}>{eqA}</strong></span>
                  <input type="range" min="1" max="5" step="1" value={eqA} onChange={(e) => setEqA(Number(e.target.value))} />
                </label>
                <label className="slider">
                  <span className="slider-label">c = <strong style={{ color: '#a78bfa' }}>{eqC}</strong></span>
                  <input type="range" min="-4" max="10" step="1" value={eqC} onChange={(e) => setEqC(Number(e.target.value))} />
                </label>
              </div>
            ) : null}

            {topic === 'inequalities' ? (
              <div className="preset-row">
                <button type="button" className={`chip ${flipNeg ? 'active' : ''}`} onClick={() => setFlipNeg((f) => !f)}>
                  Multiplicar por (-1)
                </button>
                <label className="slider" style={{ flex: 1 }}>
                  <span className="slider-label">Radio r = <strong>{ineqRadius.toFixed(1)}</strong></span>
                  <input type="range" min="1" max="3.5" step="0.5" value={ineqRadius} onChange={(e) => setIneqRadius(Number(e.target.value))} />
                </label>
              </div>
            ) : null}

            {topic === 'algebra' ? (
              <div className="math3d-sliders">
                <label className="slider">
                  <span className="slider-label">Alto a = <strong style={{ color: '#fde047' }}>{algA}</strong></span>
                  <input type="range" min="2" max="5" step="1" value={algA} onChange={(e) => setAlgA(Number(e.target.value))} />
                </label>
                <label className="slider">
                  <span className="slider-label">Tramo b = <strong style={{ color: '#a78bfa' }}>{algB}</strong></span>
                  <input type="range" min="1" max="5" step="1" value={algB} onChange={(e) => setAlgB(Number(e.target.value))} />
                </label>
              </div>
            ) : null}

            {topic === 'systems' ? (
              <label className="slider">
                <span className="slider-label">Ordenada recta 2: b = <strong style={{ color: '#a78bfa' }}>{sysShift}</strong></span>
                <input type="range" min="3" max="7" step="1" value={sysShift} onChange={(e) => setSysShift(Number(e.target.value))} />
              </label>
            ) : null}

            {topic === 'logic' ? (
              <div className="preset-row">
                <button type="button" className={`chip ${propP ? 'active' : ''}`} onClick={() => setPropP((v) => !v)}>
                  P = {propP ? 'V' : 'F'}
                </button>
                <button type="button" className={`chip ${propQ ? 'active' : ''}`} onClick={() => setPropQ((v) => !v)}>
                  Q = {propQ ? 'V' : 'F'}
                </button>
                {(['AND', 'OR', 'IMP'] as const).map((op) => (
                  <button key={op} type="button" className={`chip ${logicOp === op ? 'active' : ''}`} onClick={() => setLogicOp(op)}>
                    {op === 'AND' ? 'P ∧ Q' : op === 'OR' ? 'P ∨ Q' : 'P ⇒ Q'}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  if (expanded && typeof document !== 'undefined') {
    return createPortal(studioContent, document.body);
  }
  return studioContent;
}
