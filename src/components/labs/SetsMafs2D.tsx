import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Mafs, Text, usePaneContext } from 'mafs';
import 'mafs/core.css';
import { getActiveDocumentTheme, MATH_PALETTES, type AppTheme, type MathColorTokens } from '../../lib/mathPalette';

interface SetsMafs2DProps {
  activeStep: number;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onSelectStep?: (step: number) => void;
}

interface SetRingSpec {
  id: 'N' | 'N0' | 'Z' | 'Q' | 'R';
  label: string;
  radius: number;
  colorKey: 'teal' | 'mint' | 'sky' | 'violet' | 'gold';
  step: number;
  labelY: number;
  titleSize: number;
  exSize: number;
  examples: { x: number; y: number; text: string }[];
}

// Generous concentric radii so every ring and symbol has plenty of breathing room
const SET_RINGS: SetRingSpec[] = [
  {
    id: 'R',
    label: 'ℝ · Reales',
    radius: 8.6,
    colorKey: 'gold',
    step: 3,
    labelY: 7.55,
    titleSize: 30,
    exSize: 21,
    examples: [
      { x: -7.15, y: -0.95, text: 'π ≈ 3,14' },
      { x: 7.05, y: -0.95, text: '√2 ≈ 1,41' },
      { x: 0, y: -7.5, text: 'e ≈ 2,71' }
    ]
  },
  {
    id: 'Q',
    label: 'ℚ · Racionales',
    radius: 6.55,
    colorKey: 'violet',
    step: 2,
    labelY: 5.58,
    titleSize: 28,
    exSize: 20,
    examples: [
      { x: -5.45, y: 0.75, text: '1/2' },
      { x: 5.35, y: 0.75, text: '0,75' },
      { x: 0, y: -5.52, text: '−3/4' }
    ]
  },
  {
    id: 'Z',
    label: 'ℤ · Enteros',
    radius: 4.65,
    colorKey: 'sky',
    step: 1,
    labelY: 3.72,
    titleSize: 27,
    exSize: 21,
    examples: [
      { x: -3.65, y: 0.0, text: '−1' },
      { x: 3.65, y: 0.0, text: '−5' },
      { x: 0, y: -3.72, text: '−2' }
    ]
  },
  {
    id: 'N0',
    label: 'ℕ₀',
    radius: 2.85,
    colorKey: 'mint',
    step: 0,
    labelY: 2.08,
    titleSize: 26,
    exSize: 21,
    examples: [{ x: 0, y: -2.08, text: '0' }]
  },
  {
    id: 'N',
    label: 'ℕ',
    radius: 1.48,
    colorKey: 'teal',
    step: 0,
    labelY: 0.52,
    titleSize: 28,
    exSize: 20,
    examples: [
      { x: -0.6, y: -0.45, text: '1' },
      { x: 0.0, y: -0.68, text: '2' },
      { x: 0.6, y: -0.45, text: '3' }
    ]
  }
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

const MATH_SERIF_STYLE: React.CSSProperties = {
  fontFamily: "'STIX Two Math', 'Cambria Math', 'Source Serif 4', Georgia, serif"
};

const NUM_STYLE: React.CSSProperties = {
  fontFamily: "'Manrope', system-ui, sans-serif"
};

function SetsRingsLayer({ activeStep, pal, theme }: { activeStep: number; pal: MathColorTokens; theme: AppTheme }) {
  const { xPaneRange } = usePaneContext();
  const [xMin, xMax] = xPaneRange;
  const spanX = Math.max(0.5, xMax - xMin);

  return (
    <>
      {SET_RINGS.map((ring) => {
        const color = pal[ring.colorKey];
        const isCurrent = ring.step === activeStep;
        const ratio = (ring.radius * 2) / spanX;
        const lodAlpha = ratio > 1.08 ? clamp(1 - (ratio - 1.08) * 0.5, 0.24, 1) : 1;
        const stepAlpha = isCurrent ? 1 : 0.78;
        const strokeAlpha = stepAlpha * lodAlpha;
        const fillAlpha = isCurrent
          ? (theme === 'paper' ? 0.09 : 0.1) * lodAlpha
          : (theme === 'paper' ? 0.03 : 0.035) * lodAlpha;

        return (
          <g key={ring.id}>
            <Circle
              center={[0, 0]}
              radius={ring.radius}
              color={color}
              weight={isCurrent ? 3.2 : 2.1}
              strokeOpacity={strokeAlpha}
              fillOpacity={fillAlpha}
            />
            <Text
              x={0}
              y={ring.labelY}
              size={isCurrent ? ring.titleSize + 2 : ring.titleSize}
              color={color}
              svgTextProps={{
                fontWeight: 700,
                fill: color,
                stroke: 'none',
                opacity: clamp(strokeAlpha * 1.15, 0.4, 1),
                style: MATH_SERIF_STYLE
              }}
            >
              {ring.label}
            </Text>
            {ring.examples.map((ex) => (
              <Text
                key={ex.text}
                x={ex.x}
                y={ex.y}
                size={ex.text.length > 3 ? ring.exSize - 2 : ring.exSize}
                color={pal.ink}
                svgTextProps={{
                  fontWeight: 700,
                  fill: pal.ink,
                  stroke: 'none',
                  opacity: clamp(strokeAlpha * 0.96, 0.32, 1),
                  style: NUM_STYLE
                }}
              >
                {ex.text}
              </Text>
            ))}
          </g>
        );
      })}
    </>
  );
}

const ZOOM_PRESETS = [
  { id: 'R', label: 'Todo ℝ', span: 10.2, step: 3 },
  { id: 'Q', label: 'ℚ', span: 7.5, step: 2 },
  { id: 'Z', label: 'ℤ', span: 5.4, step: 1 },
  { id: 'N0', label: 'ℕ₀', span: 3.45, step: 0 },
  { id: 'N', label: 'ℕ', span: 2.05, step: 0 }
] as const;

export default function SetsMafs2D({ activeStep, autoPlay, onToggleAutoPlay, onSelectStep }: SetsMafs2DProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [stageHeight, setStageHeight] = useState<number>(720);
  const [presetSpan, setPresetSpan] = useState<number>(10.2);
  const [presetKey, setPresetKey] = useState<number>(0);
  const [theme, setTheme] = useState<AppTheme>(() => getActiveDocumentTheme());

  useEffect(() => {
    const sync = () => setTheme(getActiveDocumentTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const pal = MATH_PALETTES[theme];

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 120) setStageHeight(h);
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const viewBox = useMemo(
    () => ({
      x: [-presetSpan, presetSpan] as [number, number],
      y: [-presetSpan * 0.92, presetSpan * 0.92] as [number, number]
    }),
    [presetSpan]
  );

  return (
    <div
      ref={wrapRef}
      className="sets-mafs-stage"
      aria-label="Diagrama vectorial nítido de conjuntos numéricos"
    >
      <Mafs
        key={presetKey}
        height={stageHeight}
        viewBox={viewBox}
        preserveAspectRatio="contain"
        pan
        zoom={{ min: 0.35, max: 14 }}
      >
        <SetsRingsLayer activeStep={activeStep} pal={pal} theme={theme} />
      </Mafs>

      <div className="sets-mafs-hud">
        <div className="sets-mafs-pills" role="group" aria-label="Enfocar un conjunto">
          {onToggleAutoPlay ? (
            <>
              <button
                type="button"
                className={`chip ${autoPlay ? 'active' : ''}`}
                onClick={onToggleAutoPlay}
                title={autoPlay ? 'Pausar dibujo automático' : 'Reanudar dibujo automático'}
              >
                {autoPlay ? '⏸ Pausar' : '▶ Auto'}
              </button>
              <span className="three-hud-sep" aria-hidden="true" />
            </>
          ) : null}
          {ZOOM_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip ${Math.abs(presetSpan - p.span) < 0.15 ? 'active' : ''}`}
              onClick={() => {
                setPresetSpan(p.span);
                setPresetKey((k) => k + 1);
                onSelectStep?.(p.step);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span className="sets-mafs-hint">
          SVG vectorial · rueda para zoom infinito · arrastrá para mover
        </span>
      </div>
    </div>
  );
}
