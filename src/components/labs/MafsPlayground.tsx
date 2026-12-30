import React, { useState } from 'react';
import { Coordinates, Mafs, Plot, Line, useMovablePoint, Theme } from 'mafs';
import 'mafs/core.css';
import KaTeXView from '../KaTeXView';

type Mode = 'line' | 'parabola' | 'trig';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function fmtSigned(n: number): string {
  const v = round1(n);
  if (v === 0) return '';
  return v > 0 ? ` + ${v}` : ` - ${Math.abs(v)}`;
}

export default function MafsPlayground() {
  const [mode, setMode] = useState<Mode>('trig');
  const [opening, setOpening] = useState<number>(0.5);

  const p1 = useMovablePoint([-2, -1], { color: Theme.blue });
  const p2 = useMovablePoint([2, 3], { color: Theme.indigo });
  const vertex = useMovablePoint([1, -1], { color: Theme.blue });
  const trigControl = useMovablePoint([1.5, 2], {
    color: Theme.blue,
    constrain: ([x, y]) => [Math.max(0.4, Math.min(4, x)), Math.max(-3.5, Math.min(3.5, y))]
  });

  const dx = p2.x - p1.x;
  const slope = Math.abs(dx) < 0.05 ? null : (p2.y - p1.y) / dx;
  const intercept = slope === null ? null : p1.y - slope * p1.x;

  const h = round1(vertex.x);
  const k = round1(vertex.y);
  const a = round1(opening);

  const amp = round1(trigControl.y);
  const freq = round1(Math.PI / (2 * Math.max(0.4, trigControl.x)));

  let formulaLatex = '';
  let insight = '';

  if (mode === 'line') {
    if (slope === null || intercept === null) {
      formulaLatex = `x = ${round1(p1.x)}`;
      insight = 'Recta vertical: los dos puntos comparten la misma coordenada x (pendiente indefinida).';
    } else {
      formulaLatex = `f(x) = ${round1(slope)}x${fmtSigned(intercept)}`;
      insight = `Pendiente m = ${round1(slope)} (${slope > 0 ? 'creciente' : slope < 0 ? 'decreciente' : 'horizontal'}) · Ordenada al origen b = ${round1(intercept)}.`;
    }
  } else if (mode === 'parabola') {
    const hTerm = h === 0 ? 'x' : h > 0 ? `(x - ${h})` : `(x + ${Math.abs(h)})`;
    formulaLatex = `f(x) = ${a}${hTerm}^{2}${fmtSigned(k)}`;
    insight = `Vértice en (${h}, ${k}) · Concavidad ${a >= 0 ? 'hacia arriba' : 'hacia abajo'}. Arrastrá el punto azul para mover el vértice.`;
  } else {
    formulaLatex = `f(x) = ${amp}\\sin(${freq}x)`;
    insight = `Amplitud A = ${Math.abs(amp)} · Frecuencia ω = ${freq}. Arrastrá el punto para estirar o comprimir la onda.`;
  }

  return (
    <section className="panel mafs-playground">
      <div className="mafs-head">
        <div>
          <div className="eyebrow">Laboratorio interactivo · Mafs</div>
          <h3>Tocá y arrastrá la gráfica para ver cambiar la fórmula</h3>
        </div>
        <div className="preset-row" role="tablist" aria-label="Tipo de función">
          <button
            type="button"
            className={`chip ${mode === 'trig' ? 'active' : ''}`}
            onClick={() => setMode('trig')}
          >
            Onda seno · pp. 17–23
          </button>
          <button
            type="button"
            className={`chip ${mode === 'parabola' ? 'active' : ''}`}
            onClick={() => setMode('parabola')}
          >
            Parábola · pp. 30–34
          </button>
          <button
            type="button"
            className={`chip ${mode === 'line' ? 'active' : ''}`}
            onClick={() => setMode('line')}
          >
            Recta · pp. 38–42
          </button>
        </div>
      </div>

      <div className="mafs-formula-strip">
        <KaTeXView math={formulaLatex} block />
        <p className="mafs-insight">{insight}</p>
      </div>

      {mode === 'parabola' ? (
        <label className="mafs-slider-row">
          <span>Apertura <strong>a = {a}</strong></span>
          <input
            type="range"
            min={-2}
            max={2}
            step={0.1}
            value={opening}
            onChange={(e) => {
              const next = Number(e.target.value);
              setOpening(Math.abs(next) < 0.1 ? (next >= 0 ? 0.1 : -0.1) : next);
            }}
          />
        </label>
      ) : null}

      <div className="mafs-canvas-wrap">
        <Mafs height={400} viewBox={{ x: [-4.2, 4.2], y: [-3.2, 3.2] }} zoom={{ min: 0.5, max: 2.5 }}>
          <Coordinates.Cartesian />
          {mode === 'line' ? (
            <>
              <Line.ThroughPoints point1={p1.point} point2={p2.point} color={Theme.blue} />
              {p1.element}
              {p2.element}
            </>
          ) : null}
          {mode === 'parabola' ? (
            <>
              <Plot.OfX y={(x) => a * (x - vertex.x) ** 2 + vertex.y} color={Theme.blue} />
              {vertex.element}
            </>
          ) : null}
          {mode === 'trig' ? (
            <>
              <Plot.OfX y={(x) => trigControl.y * Math.sin(freq * x)} color={Theme.blue} />
              {trigControl.element}
            </>
          ) : null}
        </Mafs>
      </div>
    </section>
  );
}
