import React, { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Coordinates,
  Line,
  Mafs,
  Plot,
  Point,
  Polygon,
  Text,
  Vector
} from 'mafs';
import 'mafs/core.css';
import type { Scene3DKind } from './scene3dConfig';
import {
  linearSystem2DData,
  parabola2DData,
  rationalValueAt,
  triangle2DData
} from '../../lib/mafs2dMath';
import { getActiveDocumentTheme, MATH_PALETTES, type AppTheme } from '../../lib/mathPalette';
import SetsMafs2D from './SetsMafs2D';

interface SceneMafs2DProps {
  kind: Scene3DKind;
  paramA: number;
  paramB: number;
  activeStep: number;
  lessonId?: string;
  lessonWorldId?: string;
  autoPlay?: boolean;
  onToggleAutoPlay?: () => void;
  onParamAChange?: (v: number) => void;
  onParamBChange?: (v: number) => void;
  onSelectStep?: (step: number) => void;
}

const TXT_STYLE: React.CSSProperties = {
  fontFamily: "'Manrope', system-ui, sans-serif"
};
const MATH_STYLE: React.CSSProperties = {
  fontFamily: "'STIX Two Math', 'Cambria Math', 'Source Serif 4', Georgia, serif"
};

function labelProps(color: string, weight = 700, math = false, opacity = 1) {
  return {
    fill: color,
    stroke: 'none',
    fontWeight: weight,
    opacity,
    style: math ? MATH_STYLE : TXT_STYLE
  };
}

const RIGHT_TRIANGLE_PRESETS = [
  { label: '30°', a: 30 },
  { label: '45°', a: 45 },
  { label: '60°', a: 60 },
  { label: '3-4-5', a: 36.87 }
];

export default function SceneMafs2D({
  kind,
  paramA,
  paramB,
  activeStep,
  lessonId,
  lessonWorldId,
  autoPlay,
  onToggleAutoPlay,
  onParamAChange,
  onParamBChange,
  onSelectStep
}: SceneMafs2DProps) {
  if (kind === 'sets3d') {
    return (
      <SetsMafs2D
        activeStep={activeStep}
        autoPlay={autoPlay}
        onToggleAutoPlay={onToggleAutoPlay}
        onSelectStep={onSelectStep}
      />
    );
  }

  return (
    <TopicMafsStage
      kind={kind}
      paramA={paramA}
      paramB={paramB}
      activeStep={activeStep}
      lessonId={lessonId}
      lessonWorldId={lessonWorldId}
      autoPlay={autoPlay}
      onToggleAutoPlay={onToggleAutoPlay}
      onParamAChange={onParamAChange}
      onParamBChange={onParamBChange}
    />
  );
}

function TopicMafsStage({
  kind,
  paramA,
  paramB,
  activeStep,
  lessonId,
  lessonWorldId,
  autoPlay,
  onToggleAutoPlay,
  onParamAChange,
  onParamBChange
}: Omit<SceneMafs2DProps, 'onSelectStep'>) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [stageHeight, setStageHeight] = useState<number>(720);
  const [resetTick, setResetTick] = useState(0);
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

  // Roomier viewBox margins so large crisp symbols never crowd the edges
  const viewBox =
    kind === 'righttriangle3d'
      ? { x: [-1.55, 2.55] as [number, number], y: [-1.45, 2.0] as [number, number] }
      : kind === 'helix3d'
        ? { x: [-2.85, 7.8] as [number, number], y: [-2.65, 2.65] as [number, number] }
        : kind === 'cube3d'
          ? { x: [-1.0, 4.9] as [number, number], y: [-1.15, 4.9] as [number, number] }
          : kind === 'powers3d'
            ? { x: [-1.2, 4.6] as [number, number], y: [-1.4, 6.8] as [number, number] }
            : kind === 'rational3d'
              ? { x: [-6.8, 6.8] as [number, number], y: [-5.6, 5.6] as [number, number] }
              : kind === 'wave3d'
                ? { x: [-1.2, 11.4] as [number, number], y: [-3.6, 3.6] as [number, number] }
                : { x: [-5.4, 5.4] as [number, number], y: [-4.4, 4.8] as [number, number] };

  const renderContent = () => {
    if (kind === 'righttriangle3d') {
      const t = triangle2DData(paramA, paramB);
      const px = t.CA;
      const py = t.CO;
      const showTan = activeStep >= 3;
      const tanY = Math.max(-4, Math.min(4, t.H * t.tan));
      const sq = Math.min(0.14, t.CA * 0.25, t.CO * 0.25);

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} />
          <Circle center={[0, 0]} radius={t.H} color={pal.violet} weight={2.0} strokeOpacity={0.62} fillOpacity={0.03} />
          <Polygon
            points={[[0, 0], [px, 0], [px, py]]}
            color={pal.sky}
            strokeOpacity={0}
            fillOpacity={0.1}
          />
          <Line.Segment
            point1={[0, 0]}
            point2={[px, 0]}
            color={pal.sky}
            weight={activeStep === 1 || activeStep === 2 ? 3.8 : 2.8}
          />
          <Line.Segment
            point1={[px, 0]}
            point2={[px, py]}
            color={pal.coral}
            weight={activeStep === 1 || activeStep === 2 ? 3.8 : 2.8}
          />
          <Line.Segment
            point1={[0, 0]}
            point2={[px, py]}
            color={pal.gold}
            weight={activeStep === 0 ? 4.0 : 3.0}
          />
          {sq > 0.02 ? (
            <>
              <Line.Segment point1={[px - sq, 0]} point2={[px - sq, sq]} color={pal.ink} weight={1.6} opacity={0.85} />
              <Line.Segment point1={[px - sq, sq]} point2={[px, sq]} color={pal.ink} weight={1.6} opacity={0.85} />
            </>
          ) : null}
          {showTan ? (
            <>
              <Line.Segment point1={[t.H, 0]} point2={[t.H, tanY]} color={pal.orange} weight={3.5} />
              <Line.Segment
                point1={[px, py]}
                point2={[t.H, tanY]}
                color={pal.orange}
                style="dashed"
                weight={1.6}
                opacity={0.78}
              />
              <Text x={t.H + 0.34} y={tanY * 0.52} size={19} color={pal.orange} svgTextProps={labelProps(pal.orange, 700)}>
                {`tan α = ${t.tan.toFixed(2)}`}
              </Text>
            </>
          ) : null}
          <Point x={0} y={0} color={pal.ink} />
          <Point x={px} y={py} color={pal.gold} />
          <Text x={px * 0.5} y={-0.24} size={20} color={pal.sky} svgTextProps={labelProps(pal.sky, 700)}>
            {`CA = ${t.CA.toFixed(2)}`}
          </Text>
          <Text
            x={showTan ? Math.max(0.24, px - 0.32) : px + 0.28}
            y={py * 0.5}
            size={20}
            color={pal.coral}
            svgTextProps={labelProps(pal.coral, 700)}
          >
            {`CO = ${t.CO.toFixed(2)}`}
          </Text>
          <Text x={px * 0.4 - 0.24} y={py * 0.62 + 0.18} size={20} color={pal.gold} svgTextProps={labelProps(pal.gold, 700)}>
            {`H = ${t.H.toFixed(2)}`}
          </Text>
          <Text
            x={Math.max(0.28, px * 0.42)}
            y={Math.max(0.11, py * 0.19)}
            size={19}
            color={pal.violet}
            svgTextProps={labelProps(pal.violet, 700, true)}
          >
            {`α = ${t.angleDeg.toFixed(0)}°`}
          </Text>
        </>
      );
    }

    if (kind === 'helix3d') {
      const rad = (paramA * Math.PI) / 180;
      const cx = -1.35;
      const px = cx + Math.cos(rad);
      const py = Math.sin(rad);
      const waveX = Math.max(0.2, Math.min(6.4, rad));
      const waveY = Math.sin(waveX);

      return (
        <>
          <Coordinates.Cartesian
            subdivisions={false}
            xAxis={{ labels: (n) => (n === 0 ? '' : `${n}`) }}
          />
          <Circle center={[cx, 0]} radius={1} color={pal.sky} weight={2.2} fillOpacity={0.05} />
          <Line.Segment point1={[cx, 0]} point2={[px, py]} color={pal.gold} weight={2.8} />
          <Line.Segment point1={[px, py]} point2={[px, 0]} color={pal.coral} weight={2.6} />
          <Line.Segment point1={[px, py]} point2={[waveX, waveY]} color={pal.coral} style="dashed" weight={1.6} opacity={0.8} />
          <Plot.OfX
            y={(x) => (x >= 0 && x <= Math.PI * 2 * Math.min(1, paramB * 0.5) + 0.05 ? Math.sin(x) : NaN)}
            color={pal.coral}
            weight={3.0}
          />
          {activeStep >= 1 ? (
            <Plot.OfX
              y={(x) => (x >= 0 && x <= Math.PI * 2 ? Math.cos(x) : NaN)}
              color={pal.sky}
              weight={2.2}
              opacity={0.82}
            />
          ) : null}
          <Point x={px} y={py} color={pal.gold} />
          <Point x={waveX} y={waveY} color={pal.coral} />
          <Text x={cx} y={1.55} size={18} svgTextProps={labelProps(pal.sky, 700)}>
            Círculo (r = 1)
          </Text>
          <Text x={3.2} y={1.55} size={21} svgTextProps={labelProps(pal.coral, 700, true)}>
            y = sen(θ)
          </Text>
          {activeStep >= 1 ? (
            <Text x={1.4} y={-1.55} size={20} svgTextProps={labelProps(pal.sky, 700, true)}>
              y = cos(θ)
            </Text>
          ) : null}
          <Text x={Math.PI} y={-0.38} size={19} svgTextProps={labelProps(pal.ink, 700, true)}>
            π
          </Text>
          <Text x={Math.PI * 2} y={-0.38} size={19} svgTextProps={labelProps(pal.ink, 700, true)}>
            2π
          </Text>
        </>
      );
    }

    if (kind === 'cube3d') {
      const a = Math.max(0.9, Math.min(2.6, paramA));
      const b = Math.max(0.55, Math.min(1.4, 0.65 + paramB * 0.45));
      const gap = activeStep >= 1 ? Math.max(0.24, Math.min(0.42, paramB * 0.24)) : 0.08;

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} xAxis={{ lines: false, labels: false }} yAxis={{ lines: false, labels: false }} />
          <Polygon
            points={[[0, 0], [a, 0], [a, a], [0, a]]}
            color={pal.sky}
            fillOpacity={0.22}
            weight={2.6}
          />
          <Text x={a / 2} y={a / 2} size={24} svgTextProps={labelProps(pal.sky, 700, true)}>
            {`a² = ${(a * a).toFixed(1)}`}
          </Text>
          <Polygon
            points={[[a + gap, 0], [a + gap + b, 0], [a + gap + b, a], [a + gap, a]]}
            color={pal.teal}
            fillOpacity={0.22}
            weight={2.6}
          />
          <Text x={a + gap + b / 2} y={a / 2} size={21} svgTextProps={labelProps(pal.teal, 700, true)}>
            a·b
          </Text>
          <Polygon
            points={[[0, a + gap], [a, a + gap], [a, a + gap + b], [0, a + gap + b]]}
            color={pal.teal}
            fillOpacity={0.22}
            weight={2.6}
          />
          <Text x={a / 2} y={a + gap + b / 2} size={21} svgTextProps={labelProps(pal.teal, 700, true)}>
            a·b
          </Text>
          <Polygon
            points={[[a + gap, a + gap], [a + gap + b, a + gap], [a + gap + b, a + gap + b], [a + gap, a + gap + b]]}
            color={pal.gold}
            fillOpacity={0.26}
            weight={2.6}
          />
          <Text x={a + gap + b / 2} y={a + gap + b / 2} size={22} svgTextProps={labelProps(pal.gold, 700, true)}>
            b²
          </Text>
          <Text x={(a + gap + b) / 2} y={-0.55} size={19} svgTextProps={labelProps(pal.ink, 700, true)}>
            (a + b)² = a² + 2ab + b²
          </Text>
        </>
      );
    }

    if (kind === 'powers3d') {
      const a = Math.max(1, Math.min(3.2, paramA));
      const exp = Math.max(1, Math.min(3, Math.round(paramB)));

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} />
          <Plot.OfX y={(x) => (x >= 0 ? x : NaN)} color={pal.sky} weight={exp === 1 ? 3.4 : 2.0} opacity={exp === 1 ? 1 : 0.55} />
          {exp >= 2 ? (
            <Plot.OfX y={(x) => (x >= 0 ? x * x : NaN)} color={pal.violet} weight={exp === 2 ? 3.4 : 2.0} opacity={exp === 2 ? 1 : 0.55} />
          ) : null}
          {exp >= 3 ? (
            <Plot.OfX y={(x) => (x >= 0 ? x * x * x : NaN)} color={pal.gold} weight={3.4} />
          ) : null}
          <Point x={a} y={a} color={pal.sky} />
          <Text x={a + 0.2} y={a - 0.26} size={20} svgTextProps={labelProps(pal.sky, 700, true)}>
            {`a¹ = ${a.toFixed(1)}`}
          </Text>
          {exp >= 2 ? (
            <>
              <Point x={a} y={Math.min(5.9, a * a)} color={pal.violet} />
              <Text x={a + 0.2} y={Math.min(5.9, a * a)} size={20} svgTextProps={labelProps(pal.violet, 700, true)}>
                {`a² = ${(a * a).toFixed(1)}`}
              </Text>
            </>
          ) : null}
          <Text x={1.9} y={6.05} size={20} svgTextProps={labelProps(pal.gold, 700, true)}>
            {`a³ = ${(a * a * a).toFixed(1)}`}
          </Text>
        </>
      );
    }

    if (kind === 'parabola3d') {
      const coeffs =
        lessonWorldId === 'ecuaciones' && lessonId === 'ecuaciones-cuadraticas'
          ? { a: 1, b: -5, c: 6 }
          : { a: paramA, b: 0, c: paramB };
      const p = parabola2DData(coeffs.a, coeffs.b, coeffs.c);

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} />
          <Plot.OfX y={(x) => p.a * x * x + p.b * x + p.c} color={pal.gold} weight={3.2} />
          {activeStep >= 1 ? (
            <>
              <Line.Segment
                point1={[p.xv, -5]}
                point2={[p.xv, 5]}
                color={pal.sky}
                style="dashed"
                weight={1.7}
                opacity={0.82}
              />
              <Point x={p.xv} y={p.yv} color={pal.sky} />
              <Text x={p.xv + 0.25} y={p.yv - 0.56} size={20} svgTextProps={labelProps(pal.sky, 700)}>
                {`V (${p.xv.toFixed(1)}; ${p.yv.toFixed(1)})`}
              </Text>
            </>
          ) : null}
          {activeStep >= 2
            ? p.roots.map((rx, idx) => (
                <g key={idx}>
                  <Point x={rx} y={0} color={pal.teal} />
                  <Text x={rx} y={0.62} size={20} svgTextProps={labelProps(pal.teal, 700, true)}>
                    {`x${idx + 1} = ${rx.toFixed(1)}`}
                  </Text>
                </g>
              ))
            : null}
          {activeStep >= 2 && p.roots.length === 0 ? (
            <Text x={0} y={3.8} size={20} svgTextProps={labelProps(pal.coral, 700)}>
              Δ &lt; 0: 0 raíces reales
            </Text>
          ) : null}
        </>
      );
    }

    if (kind === 'rational3d') {
      const root = paramA;
      const wall = paramB;

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} />
          <Line.Segment point1={[wall, -6]} point2={[wall, 6]} color={pal.coral} style="dashed" weight={2.6} />
          <Text x={wall + 0.28} y={4.55} size={20} svgTextProps={labelProps(pal.coral, 700, true)}>
            {`x ≠ ${wall.toFixed(1)}`}
          </Text>
          <Line.Segment point1={[-7, 1]} point2={[7, 1]} color={pal.violet} style="dashed" weight={1.5} opacity={0.68} />
          <Plot.OfX
            y={(x) => (x < wall - 0.08 ? rationalValueAt(x, root, wall) ?? NaN : NaN)}
            color={pal.sky}
            weight={3.0}
          />
          <Plot.OfX
            y={(x) => (x > wall + 0.08 ? rationalValueAt(x, root, wall) ?? NaN : NaN)}
            color={pal.sky}
            weight={3.0}
          />
          <Point x={root} y={0} color={pal.teal} />
          <Text x={root} y={-0.78} size={20} svgTextProps={labelProps(pal.teal, 700)}>
            {`cero x = ${root.toFixed(1)}`}
          </Text>
        </>
      );
    }

    if (kind === 'planes3d') {
      const m1 = 1;
      const b1 = 0.5;
      const m2 = paramA;
      const b2 = paramB;
      const sys = linearSystem2DData(m1, b1, m2, b2);

      return (
        <>
          <Coordinates.Cartesian subdivisions={false} />
          <Plot.OfX y={(x) => m1 * x + b1} color={pal.sky} weight={3.0} />
          <Plot.OfX y={(x) => m2 * x + b2} color={pal.violet} weight={3.0} />
          {sys.status === 'unique' && sys.x !== null && sys.y !== null ? (
            <>
              <Point x={sys.x} y={sys.y} color={pal.gold} />
              <Text x={sys.x + 0.45} y={sys.y + 0.6} size={21} svgTextProps={labelProps(pal.gold, 700)}>
                {`(${sys.x.toFixed(1).replace('.', ',')}; ${sys.y.toFixed(1).replace('.', ',')})`}
              </Text>
            </>
          ) : (
            <Text x={0} y={3.75} size={20} svgTextProps={labelProps(pal.coral, 700)}>
              {sys.status === 'parallel' ? 'Paralelas: sin solución' : 'Coincidentes: ∞ soluciones'}
            </Text>
          )}
          <Text x={-4.1} y={-1.85} size={20} svgTextProps={labelProps(pal.sky, 700, true)}>
            E₁: y = x + 0,5
          </Text>
          <Text x={3.2} y={-1.85} size={20} svgTextProps={labelProps(pal.violet, 700, true)}>
            {`E₂: y = ${(Number.isInteger(m2) ? (m2 === 1 ? '' : m2 === -1 ? '−' : String(m2)) : m2.toFixed(1).replace('.', ',').replace('-', '−'))}x ${b2 >= 0 ? '+' : '−'} ${Math.abs(b2).toFixed(1).replace('.', ',').replace(/,0$/, '')}`}
          </Text>
        </>
      );
    }

    // wave3d
    const amp = paramA;
    const freq = paramB;
    return (
      <>
        <Coordinates.Cartesian subdivisions={false} />
        <Plot.OfX
          y={(r) => (r >= 0 ? amp * Math.sin(freq * r) * Math.exp(-r / 6.5) : NaN)}
          color={pal.gold}
          weight={3.2}
        />
        <Plot.OfX
          y={(r) => (r >= 0 ? amp * Math.exp(-r / 6.5) : NaN)}
          color={pal.violet}
          style="dashed"
          weight={1.6}
          opacity={0.62}
        />
        <Vector tail={[0, 0]} tip={[0, amp]} color={pal.coral} />
        <Text x={0.45} y={amp * 0.55} size={20} svgTextProps={labelProps(pal.coral, 700)}>
          {`A = ${amp.toFixed(1)}`}
        </Text>
        <Text x={5.0} y={amp + 0.55} size={20} svgTextProps={labelProps(pal.violet, 700)}>
          {`f = ${freq.toFixed(1)}`}
        </Text>
      </>
    );
  };

  return (
    <div ref={wrapRef} className="sets-mafs-stage" aria-label="Gráfico vectorial nítido 2D">
      <Mafs
        key={`${kind}-${resetTick}`}
        height={stageHeight}
        viewBox={viewBox}
        preserveAspectRatio="contain"
        pan
        zoom={{ min: 0.35, max: 14 }}
      >
        {renderContent()}
      </Mafs>

      <div className="sets-mafs-hud">
        <div className="sets-mafs-pills">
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
          {kind === 'righttriangle3d' && onParamAChange
            ? RIGHT_TRIANGLE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`chip ${Math.abs(paramA - p.a) < 0.6 ? 'active' : ''}`}
                  onClick={() => onParamAChange(p.a)}
                >
                  {p.label}
                </button>
              ))
            : null}
          {kind === 'planes3d' && onParamAChange && onParamBChange ? (
            <>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  onParamAChange(-1);
                  onParamBChange(1.5);
                }}
              >
                1 solución
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  onParamAChange(1);
                  onParamBChange(2);
                }}
              >
                Paralelas (∅)
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  onParamAChange(1);
                  onParamBChange(0.5);
                }}
              >
                Iguales (∞)
              </button>
            </>
          ) : null}
          <button
            type="button"
            className="chip"
            onClick={() => setResetTick((k) => k + 1)}
            title="Volver a encuadrar el gráfico"
          >
            Centrar
          </button>
        </div>
        <span className="sets-mafs-hint">
          SVG vectorial · rueda para zoom infinito · arrastrá para mover
        </span>
      </div>
    </div>
  );
}
