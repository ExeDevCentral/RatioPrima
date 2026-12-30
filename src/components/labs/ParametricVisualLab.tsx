import React, { useMemo, useState } from 'react';
import { Coordinates, Mafs, Plot, Point, Line, Polygon } from 'mafs';
import { derivative, evaluate } from 'mathjs';
import type { VisualBinding } from '../../data/coursePackSchema';

interface ParametricVisualLabProps {
  binding: VisualBinding;
}

export default function ParametricVisualLab({ binding }: ParametricVisualLabProps) {
  const initialValues = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of binding.sliders) {
      map[s.key] = s.defaultValue;
    }
    return map;
  }, [binding]);

  const [values, setValues] = useState<Record<string, number>>(initialValues);
  const [activeNodeId, setActiveNodeId] = useState<string>(binding.diagramNodes?.[0]?.id ?? '');
  const [yaw, setYaw] = useState(0.65);

  const updateSlider = (key: string, val: number) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const renderPlot2D = () => {
    const expr = binding.expression || 'a * x^2 + b * x + c';
    const x0 = values.x0 ?? 1;

    const evalFn = (x: number): number => {
      try {
        const res = evaluate(expr, { a: 1, b: 0, c: 0, ...values, x });
        return typeof res === 'number' && Number.isFinite(res) ? res : Number.NaN;
      } catch {
        return Number.NaN;
      }
    };

    const y0 = evalFn(x0);
    let slope = 0;
    let derivStr = '';
    if (binding.showDerivative) {
      try {
        const dNode = derivative(expr, 'x');
        derivStr = dNode.toString();
        const sVal = evaluate(derivStr, { a: 1, b: 0, c: 0, ...values, x: x0 });
        if (typeof sVal === 'number' && Number.isFinite(sVal)) slope = sVal;
      } catch {
        const h = 1e-4;
        slope = (evalFn(x0 + h) - evalFn(x0 - h)) / (2 * h);
      }
    }

    const areaPoly: [number, number][] = [];
    let areaEstimate = 0;
    if (binding.showIntegral) {
      const aBound = 0;
      const bBound = 2;
      const steps = 24;
      const dx = (bBound - aBound) / steps;
      areaPoly.push([aBound, 0]);
      for (let i = 0; i <= steps; i += 1) {
        const x = aBound + i * dx;
        const y = evalFn(x);
        if (Number.isFinite(y)) {
          areaPoly.push([x, y]);
          if (i < steps) areaEstimate += y * dx;
        }
      }
      areaPoly.push([bBound, 0]);
    }

    return (
      <div className="param-lab-stage">
        <Mafs height={270} viewBox={{ x: [-5, 5], y: [-4, 6] }}>
          <Coordinates.Cartesian />
          {binding.showIntegral && areaPoly.length > 2 ? (
            <Polygon points={areaPoly} color="#34d399" fillOpacity={0.28} />
          ) : null}
          <Plot.OfX y={evalFn} color="#22d3ee" weight={3} />
          {binding.showDerivative && Number.isFinite(y0) ? (
            <>
              <Line.PointSlope point={[x0, y0]} slope={slope} color="#f59e0b" style="dashed" />
              <Point x={x0} y={y0} color="#f59e0b" />
            </>
          ) : null}
        </Mafs>
        <div className="param-lab-readout">
          <span>f(x) = <code>{expr}</code></span>
          {binding.showDerivative && Number.isFinite(y0) ? (
            <span>
              En x₀ = {x0.toFixed(2)}: f(x₀) = {y0.toFixed(2)} · <strong>pendiente f&apos;(x₀) = {slope.toFixed(2)}</strong>
              {derivStr ? <> (<code>{derivStr}</code>)</> : null}
            </span>
          ) : null}
          {binding.showIntegral ? (
            <span>
              Área acumulada en [0, 2] ≈ <strong>{areaEstimate.toFixed(2)} u²</strong>
            </span>
          ) : null}
        </div>
      </div>
    );
  };

  const renderPhasorWave = () => {
    const A = values.A ?? 1.5;
    const w = values.w ?? 1.5;
    const phi = values.phi ?? 0;
    const period = (2 * Math.PI) / Math.max(0.1, w);

    const points: string[] = [];
    for (let i = 0; i <= 120; i += 1) {
      const t = (i / 120) * 8;
      const y = A * Math.sin(w * t + phi);
      const px = 190 + (t / 8) * 330;
      const py = 110 - y * 28;
      points.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }

    const cx = 85;
    const cy = 110;
    const radius = Math.min(70, A * 24);
    const tipX = cx + radius * Math.cos(phi);
    const tipY = cy - radius * Math.sin(phi);

    return (
      <div className="param-lab-stage">
        <svg viewBox="0 0 540 220" className="param-svg-canvas" role="img" aria-label={binding.title}>
          <rect x="0" y="0" width="540" height="220" rx="14" fill="#0f172a" />
          {/* Círculo fasorial */}
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#334155" strokeWidth="1.5" />
          <line x1={cx - 75} y1={cy} x2={cx + 75} y2={cy} stroke="#334155" strokeDasharray="3 3" />
          <line x1={cx} y1={cy - 75} x2={cx} y2={cy + 75} stroke="#334155" strokeDasharray="3 3" />
          <line x1={cx} y1={cy} x2={tipX} y2={tipY} stroke="#f59e0b" strokeWidth="3" />
          <circle cx={tipX} cy={tipY} r="5" fill="#f59e0b" />
          <line x1={tipX} y1={tipY} x2="190" y2={tipY} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity="0.6" />
          <text x={cx} y="22" textAnchor="middle" fill="#94a3b8" fontSize="11">Fasor (t = 0)</text>

          {/* Onda senoidal */}
          <line x1="190" y1="110" x2="525" y2="110" stroke="#334155" />
          <line x1="190" y1="25" x2="190" y2="195" stroke="#475569" />
          <polyline fill="none" stroke="#22d3ee" strokeWidth="3" points={points.join(' ')} />
          <text x="355" y="22" textAnchor="middle" fill="#94a3b8" fontSize="11">
            y(t) = {A.toFixed(2)} · sin({w.toFixed(2)}t + {phi.toFixed(2)})
          </text>
        </svg>
        <div className="param-lab-readout">
          <span>Amplitud A = <strong>{A.toFixed(2)}</strong></span>
          <span>Frecuencia angular ω = <strong>{w.toFixed(2)} rad/s</strong></span>
          <span>Período T = 2π/ω = <strong>{period.toFixed(2)} s</strong></span>
        </div>
      </div>
    );
  };

  const renderSpace3D = () => {
    const ux = values.ux ?? binding.vectors3d?.[0]?.coords[0] ?? 2;
    const uy = values.uy ?? binding.vectors3d?.[0]?.coords[1] ?? 1;
    const uz = values.uz ?? binding.vectors3d?.[0]?.coords[2] ?? 1;
    const vCoords = binding.vectors3d?.[1]?.coords ?? [-1, 2, 0];
    const [vx, vy, vz] = vCoords;

    const project = (x: number, y: number, z: number): [number, number] => {
      const rx = x * Math.cos(yaw) - y * Math.sin(yaw);
      const ry = x * Math.sin(yaw) + y * Math.cos(yaw);
      const px = 260 + rx * 38;
      const py = 128 - z * 38 + ry * 16;
      return [px, py];
    };

    const origin = project(0, 0, 0);
    const axisX = project(3.5, 0, 0);
    const axisY = project(0, 3.5, 0);
    const axisZ = project(0, 0, 3.5);
    const uTip = project(ux, uy, uz);
    const vTip = project(vx, vy, vz);

    const normU = Math.hypot(ux, uy, uz);
    const normV = Math.hypot(vx, vy, vz);
    const dotUV = ux * vx + uy * vy + uz * vz;
    const angleDeg =
      normU > 1e-6 && normV > 1e-6
        ? (Math.acos(Math.max(-1, Math.min(1, dotUV / (normU * normV)))) * 180) / Math.PI
        : 0;

    return (
      <div className="param-lab-stage">
        <svg viewBox="0 0 520 240" className="param-svg-canvas" role="img" aria-label={binding.title}>
          <rect x="0" y="0" width="520" height="240" rx="14" fill="#0f172a" />
          {/* Ejes */}
          <line x1={origin[0]} y1={origin[1]} x2={axisX[0]} y2={axisX[1]} stroke="#475569" strokeWidth="1.5" />
          <text x={axisX[0] + 6} y={axisX[1]} fill="#94a3b8" fontSize="11">X</text>
          <line x1={origin[0]} y1={origin[1]} x2={axisY[0]} y2={axisY[1]} stroke="#475569" strokeWidth="1.5" />
          <text x={axisY[0] + 6} y={axisY[1]} fill="#94a3b8" fontSize="11">Y</text>
          <line x1={origin[0]} y1={origin[1]} x2={axisZ[0]} y2={axisZ[1]} stroke="#475569" strokeWidth="1.5" />
          <text x={axisZ[0] + 6} y={axisZ[1]} fill="#94a3b8" fontSize="11">Z</text>

          {/* Vector u */}
          <line x1={origin[0]} y1={origin[1]} x2={uTip[0]} y2={uTip[1]} stroke="#22d3ee" strokeWidth="3.5" />
          <circle cx={uTip[0]} cy={uTip[1]} r="5" fill="#22d3ee" />
          <text x={uTip[0] + 8} y={uTip[1] - 4} fill="#22d3ee" fontSize="12" fontWeight="700">
            u({ux}, {uy}, {uz})
          </text>

          {/* Vector v */}
          <line x1={origin[0]} y1={origin[1]} x2={vTip[0]} y2={vTip[1]} stroke="#f59e0b" strokeWidth="3.5" />
          <circle cx={vTip[0]} cy={vTip[1]} r="5" fill="#f59e0b" />
          <text x={vTip[0] + 8} y={vTip[1] - 4} fill="#f59e0b" fontSize="12" fontWeight="700">
            v({vx}, {vy}, {vz})
          </text>
        </svg>
        <div className="param-lab-readout">
          <span>‖u‖ = <strong>{normU.toFixed(2)}</strong></span>
          <span>u · v = <strong>{dotUV.toFixed(2)}</strong></span>
          <span>Ángulo θ = <strong>{angleDeg.toFixed(1)}°</strong></span>
          <label className="param-yaw-control">
            Rotar vista
            <input
              type="range"
              min={-3.14}
              max={3.14}
              step={0.1}
              value={yaw}
              onChange={(e) => setYaw(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    );
  };

  const renderStoryDiagram = () => {
    const nodes = binding.diagramNodes ?? [];
    const active = nodes.find((n) => n.id === activeNodeId) ?? nodes[0];
    return (
      <div className="param-story-stage">
        <div className="param-story-nodes">
          {nodes.map((node, idx) => (
            <button
              key={node.id}
              type="button"
              className={`param-story-node ${active?.id === node.id ? 'active' : ''}`}
              onClick={() => setActiveNodeId(node.id)}
            >
              <span className="param-story-num">{idx + 1}</span>
              <strong>{node.label}</strong>
              {node.formula ? <code>{node.formula}</code> : null}
            </button>
          ))}
        </div>
        {active ? (
          <div className="param-story-detail">
            <h4>{active.label}</h4>
            {active.formula ? <div className="param-story-formula">{active.formula}</div> : null}
            <p>{active.meaning}</p>
          </div>
        ) : null}
      </div>
    );
  };

  const renderSymbolicSteps = () => {
    const expr = binding.expression || 'a * x + b';
    let result = '—';
    try {
      const evaluated = evaluate(expr, { x: 2, ...values });
      result = typeof evaluated === 'number' ? Number(evaluated.toFixed(4)).toString() : String(evaluated);
    } catch {
      result = 'Revisá expresión';
    }
    return (
      <div className="param-symbolic-stage">
        <div className="param-symbolic-expr">
          <span>Expresión del apunte:</span>
          <code>{expr}</code>
        </div>
        <div className="param-symbolic-result">
          Resultado evaluado en tiempo real: <strong>{result}</strong>
        </div>
      </div>
    );
  };

  return (
    <div className="param-visual-lab">
      <div className="param-visual-header">
        <div>
          <span className="badge badge-cyan">Laboratorio adaptable · {binding.primitive}</span>
          <h3>{binding.title}</h3>
          {binding.subtitle ? <p>{binding.subtitle}</p> : null}
        </div>
      </div>

      {binding.primitive === 'plot2d' && renderPlot2D()}
      {binding.primitive === 'phasor_wave' && renderPhasorWave()}
      {binding.primitive === 'space3d' && renderSpace3D()}
      {binding.primitive === 'story_diagram' && renderStoryDiagram()}
      {binding.primitive === 'symbolic_steps' && renderSymbolicSteps()}

      {binding.sliders.length > 0 ? (
        <div className="param-sliders-grid">
          {binding.sliders.map((slider) => (
            <label key={slider.key} className="param-slider-item">
              <div className="param-slider-top">
                <span>{slider.label}</span>
                <strong>
                  {(values[slider.key] ?? slider.defaultValue).toFixed(slider.step < 1 ? 2 : 0)}
                  {slider.unit ? ` ${slider.unit}` : ''}
                </strong>
              </div>
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={values[slider.key] ?? slider.defaultValue}
                onChange={(e) => updateSlider(slider.key, Number(e.target.value))}
              />
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
