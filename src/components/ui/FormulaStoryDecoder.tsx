import React, { useEffect, useState } from 'react';
import type { SceneFormulaToken, StoryVisualKind } from '../labs/scene3dConfig';

interface FormulaStoryDecoderProps {
  title: string;
  tokens: SceneFormulaToken[];
  howToRead?: string;
  howToLearn?: string;
  onClose?: () => void;
}

function BagScene() {
  const [items, setItems] = useState<number[]>([1, 2, 3]);

  const addNext = () => {
    setItems((prev) => (prev.length >= 8 ? [1, 2, 3] : [...prev, prev.length + 1]));
  };

  return (
    <div className="fsd-toy">
      <div className="fsd-bag-wrap">
        <div className="fsd-bag-brace">{'{'}</div>
        <div className="fsd-bag-tray">
          {items.map((n) => (
            <span key={n} className="fsd-num-chip">
              {n}
            </span>
          ))}
          <span className="fsd-num-dots">…</span>
        </div>
        <div className="fsd-bag-brace">{'}'}</div>
      </div>
      <div className="fsd-toy-bar">
        <button type="button" className="fsd-toy-btn" onClick={addNext}>
          {items.length >= 8 ? 'Empezar de nuevo' : `Meter el ${items.length + 1} adentro`}
        </button>
        <span className="fsd-toy-caption">Siempre entra un número más: nunca se llena.</span>
      </div>
    </div>
  );
}

function BoxesScene() {
  const [nested, setNested] = useState(true);

  return (
    <div className="fsd-toy">
      <div className={`fsd-boxes-stage ${nested ? 'is-nested' : 'is-apart'}`}>
        <div className="fsd-box-big">
          <span className="fsd-box-label">Caja grande · ℕ₀</span>
          <span className="fsd-box-extra">0</span>
        </div>
        <div className="fsd-box-small">
          <span className="fsd-box-label">Caja chica · ℕ</span>
          <strong>1, 2, 3…</strong>
        </div>
      </div>
      <div className="fsd-toy-bar">
        <button type="button" className="fsd-toy-btn" onClick={() => setNested((v) => !v)}>
          {nested ? 'Separar las cajas' : 'Guardar ℕ adentro de ℕ₀'}
        </button>
        <span className="fsd-toy-caption">
          {nested ? 'Todo ℕ entra adentro, y afuera queda el 0.' : 'Separadas para comparar qué trae cada una.'}
        </span>
      </div>
    </div>
  );
}

function ElevatorScene() {
  const floors = [2, 1, 0, -1, -2];
  const [floor, setFloor] = useState(0);
  const idx = floors.indexOf(floor);
  const topPct = (idx / (floors.length - 1)) * 100;

  return (
    <div className="fsd-toy">
      <div className="fsd-elev-stage">
        <div className="fsd-elev-labels">
          {floors.map((f) => (
            <button
              key={f}
              type="button"
              className={`fsd-elev-floor ${f === floor ? 'active' : ''}`}
              onClick={() => setFloor(f)}
            >
              {f > 0 ? `Piso +${f}` : f === 0 ? 'Planta baja 0' : `Subsuelo ${f}`}
            </button>
          ))}
        </div>
        <div className="fsd-elev-shaft">
          <div className="fsd-elev-car" style={{ top: `calc(${topPct}% - ${idx * 8}px)` }}>
            <strong>{floor > 0 ? `+${floor}` : floor}</strong>
          </div>
        </div>
      </div>
      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          <button
            type="button"
            className="fsd-toy-btn"
            disabled={floor >= 2}
            onClick={() => setFloor((f) => Math.min(2, f + 1))}
          >
            Subir
          </button>
          <button
            type="button"
            className="fsd-toy-btn"
            disabled={floor <= -2}
            onClick={() => setFloor((f) => Math.max(-2, f - 1))}
          >
            Bajar
          </button>
        </div>
        <span className="fsd-toy-caption">Solo para en pisos enteros, nunca en el 1,5.</span>
      </div>
    </div>
  );
}

function PizzaScene() {
  const [slices, setSlices] = useState(4);
  const [taken, setTaken] = useState(1);

  const cycleSlices = () => {
    const next = slices === 4 ? 6 : slices === 6 ? 8 : 4;
    setSlices(next);
    setTaken((t) => Math.min(t, next));
  };

  const r = 64;
  const cx = 80;
  const cy = 80;

  return (
    <div className="fsd-toy">
      <div className="fsd-pizza-stage">
        <svg viewBox="0 0 160 160" className="fsd-pizza-svg" aria-hidden="true">
          <circle cx={cx} cy={cy} r={r + 4} className="fsd-pizza-crust" />
          {Array.from({ length: slices }).map((_, i) => {
            const a0 = (i / slices) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / slices) * Math.PI * 2 - Math.PI / 2;
            const mid = (a0 + a1) / 2;
            const isTaken = i < taken;
            const offset = isTaken ? 6 : 0;
            const dx = Math.cos(mid) * offset;
            const dy = Math.sin(mid) * offset;
            const x0 = cx + Math.cos(a0) * r;
            const y0 = cy + Math.sin(a0) * r;
            const x1 = cx + Math.cos(a1) * r;
            const y1 = cy + Math.sin(a1) * r;
            const d = `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
            return (
              <path
                key={i}
                d={d}
                transform={`translate(${dx}, ${dy})`}
                className={`fsd-pizza-piece ${isTaken ? 'taken' : ''}`}
              />
            );
          })}
        </svg>

        <div className="fsd-pizza-frac">
          <div className="fsd-frac-num">
            <strong>{taken}</strong>
            <span>arriba (p): las que agarrás</span>
          </div>
          <div className="fsd-frac-bar" />
          <div className="fsd-frac-den">
            <strong>{slices}</strong>
            <span>abajo (q): en cuántos cortes</span>
          </div>
        </div>
      </div>

      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          <button
            type="button"
            className="fsd-toy-btn"
            onClick={() => setTaken((t) => (t >= slices ? 1 : t + 1))}
          >
            Agarrar otra porción
          </button>
          <button type="button" className="fsd-toy-btn secondary" onClick={cycleSlices}>
            Cortar en {slices === 4 ? 6 : slices === 6 ? 8 : 4}
          </button>
        </div>
      </div>
    </div>
  );
}

const FILTER_CANDIDATES = [
  { label: '3 / 4', ok: true, reason: 'Arriba y abajo son enteros, y 4 no es 0. Entra.' },
  { label: '-2 / 5', ok: true, reason: 'Los negativos también son enteros. Entra.' },
  { label: '5 / 0', ok: false, reason: 'Abajo hay un 0. No se puede dividir por cero.' },
  { label: '1,5 / 2', ok: false, reason: '1,5 tiene coma, no es un entero limpio.' }
];

function FilterScene() {
  const [picked, setPicked] = useState(0);
  const current = FILTER_CANDIDATES[picked];

  return (
    <div className="fsd-toy">
      <div className="fsd-filter-stage">
        <div className="fsd-filter-pills">
          {FILTER_CANDIDATES.map((c, idx) => (
            <button
              key={c.label}
              type="button"
              className={`fsd-cand-btn ${idx === picked ? 'active' : ''}`}
              onClick={() => setPicked(idx)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className={`fsd-gate-result ${current.ok ? 'is-ok' : 'is-no'}`} key={current.label}>
          <span className="fsd-gate-badge">{current.ok ? 'Pasa' : 'Rebota'}</span>
          <strong>{current.label}</strong>
          <p>{current.reason}</p>
        </div>
      </div>
    </div>
  );
}

function ForbidZeroScene() {
  const [tried, setTried] = useState(false);

  return (
    <div className="fsd-toy">
      <div className="fsd-zero-stage">
        <div className={`fsd-zero-card ${tried ? 'is-shake' : ''}`}>
          <span className="fsd-zero-frac">4 / 0</span>
          <strong>{tried ? 'Imposible repartir en 0 partes' : '¿Y si ponemos 0 abajo?'}</strong>
        </div>
        <div className="fsd-zero-ok">
          <span className="fsd-zero-frac">4 / 2 = 2</span>
          <strong>Con cualquier otro entero sí funciona</strong>
        </div>
      </div>
      <div className="fsd-toy-bar">
        <button
          type="button"
          className="fsd-toy-btn danger"
          onClick={() => {
            setTried(false);
            window.setTimeout(() => setTried(true), 20);
          }}
        >
          Probar dividir por 0
        </button>
        <span className="fsd-toy-caption">Por eso siempre escribimos q ≠ 0.</span>
      </div>
    </div>
  );
}

function RopeScene() {
  const center = 5;
  const [radius, setRadius] = useState(2);
  const left = center - radius;
  const right = center + radius;
  const leftPct = (left / 10) * 100;
  const widthPct = ((right - left) / 10) * 100;

  return (
    <div className="fsd-toy">
      <div className="fsd-rope-stage">
        <div className="fsd-rope-track">
          <div className="fsd-rope-span" style={{ left: `${leftPct}%`, width: `${widthPct}%` }} />
          {Array.from({ length: 11 }).map((_, n) => (
            <div
              key={n}
              className={`fsd-rope-tick ${n === center ? 'is-center' : ''} ${n >= left && n <= right ? 'is-in' : ''}`}
            >
              <span className="fsd-rope-dot" />
              <small>{n}</small>
            </div>
          ))}
        </div>
        <p className="fsd-rope-readout">
          Desde el centro <strong>{center}</strong> con cuerda de <strong>{radius}</strong> llegás desde{' '}
          <strong>{left}</strong> hasta <strong>{right}</strong>.
        </p>
      </div>
      <div className="fsd-toy-bar">
        <label className="fsd-rope-slider">
          Largo de la cuerda (r = {radius})
          <input
            type="range"
            min={1}
            max={4}
            step={1}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}

function PowersScene() {
  const [base, setBase] = useState(3);
  const [dim, setDim] = useState<1 | 2 | 3>(2);
  const value = Math.pow(base, dim);

  return (
    <div className="fsd-toy">
      <div className="fsd-powers-stage">
        {dim === 1 ? (
          <div className="fsd-pow-row">
            {Array.from({ length: base }).map((_, i) => (
              <span key={i} className="fsd-pow-block" />
            ))}
          </div>
        ) : dim === 2 ? (
          <div
            className="fsd-pow-grid"
            style={{ gridTemplateColumns: `repeat(${base}, 26px)` }}
          >
            {Array.from({ length: base * base }).map((_, i) => (
              <span key={i} className="fsd-pow-block is-sq" />
            ))}
          </div>
        ) : (
          <div className="fsd-pow-cube-summary">
            <strong>{value} cubitos</strong>
            <span>{base} capas de {base} × {base}</span>
          </div>
        )}
        <div className="fsd-pow-readout">
          <strong>{base}{dim === 1 ? '¹' : dim === 2 ? '²' : '³'} = {value}</strong>
          <span>
            {dim === 1
              ? `Línea de ${base}`
              : dim === 2
                ? `Cuadrado de ${base}×${base} (√${value} = ${base})`
                : `Cubo de ${base}×${base}×${base} (∛${value} = ${base})`}
          </span>
        </div>
      </div>
      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          {([2, 3, 4] as const).map((b) => (
            <button
              key={b}
              type="button"
              className={`fsd-toy-btn ${base === b ? '' : 'secondary'}`}
              onClick={() => setBase(b)}
            >
              Lado {b}
            </button>
          ))}
        </div>
        <div className="fsd-toy-btn-group">
          {([1, 2, 3] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`fsd-toy-btn ${dim === d ? '' : 'secondary'}`}
              onClick={() => setDim(d)}
            >
              a{d === 1 ? '¹' : d === 2 ? '²' : '³'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function TriangleScene() {
  const [picked, setPicked] = useState<'H' | 'CO' | 'CA'>('H');
  const info: Record<'H' | 'CO' | 'CA', { title: string; text: string }> = {
    H: { title: 'Hipotenusa H = 5', text: 'Es el atajo diagonal frente al ángulo de 90°. 3² + 4² = 25 → √25 = 5.' },
    CO: { title: 'Cateto Opuesto CO = 4', text: 'Está enfrente del ángulo α. Mide la altura vertical.' },
    CA: { title: 'Cateto Adyacente CA = 3', text: 'Toca al ángulo α. Es la base apoyada en el piso.' }
  };

  return (
    <div className="fsd-toy">
      <div className="fsd-tri-stage">
        <svg viewBox="0 0 240 150" className="fsd-tri-svg" aria-hidden="true">
          <polygon points="36,126 196,126 196,26" className="fsd-tri-fill" />
          <line x1="36" y1="126" x2="196" y2="26" className={`fsd-tri-edge ${picked === 'H' ? 'active-h' : ''}`} />
          <line x1="196" y1="126" x2="196" y2="26" className={`fsd-tri-edge ${picked === 'CO' ? 'active-co' : ''}`} />
          <line x1="36" y1="126" x2="196" y2="126" className={`fsd-tri-edge ${picked === 'CA' ? 'active-ca' : ''}`} />
          <rect x="180" y="110" width="16" height="16" fill="none" stroke="#64748b" strokeWidth="2" />
          <text x="104" y="66" className="fsd-tri-lbl">H = 5</text>
          <text x="206" y="80" className="fsd-tri-lbl">4</text>
          <text x="112" y="144" className="fsd-tri-lbl">3</text>
        </svg>
        <div className="fsd-tri-copy">
          <strong>{info[picked].title}</strong>
          <p>{info[picked].text}</p>
        </div>
      </div>
      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          {(['H', 'CO', 'CA'] as const).map((side) => (
            <button
              key={side}
              type="button"
              className={`fsd-toy-btn ${picked === side ? '' : 'secondary'}`}
              onClick={() => setPicked(side)}
            >
              Ver {side}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BinomScene() {
  const [split, setSplit] = useState(true);

  return (
    <div className="fsd-toy">
      <div className={`fsd-binom-grid ${split ? 'is-split' : ''}`}>
        <div className="fsd-binom-piece is-a2">a²</div>
        <div className="fsd-binom-piece is-ab">ab</div>
        <div className="fsd-binom-piece is-ab">ab</div>
        <div className="fsd-binom-piece is-b2">b²</div>
      </div>
      <div className="fsd-toy-bar">
        <button type="button" className="fsd-toy-btn" onClick={() => setSplit((v) => !v)}>
          {split ? 'Juntar el cuadrado (a+b)²' : 'Desarmar en 4 piezas'}
        </button>
        <span className="fsd-toy-caption">Por eso (a+b)² = a² + 2ab + b² (siempre están los 2 rectángulos ab).</span>
      </div>
    </div>
  );
}

function ParabolaScene() {
  const [shift, setShift] = useState<-1 | 0 | 1>(-1);
  const label =
    shift < 0
      ? 'Δ > 0: la U cruza el piso en 2 puntos (2 raíces reales).'
      : shift === 0
        ? 'Δ = 0: apenas toca el piso en 1 punto (raíz doble).'
        : 'Δ < 0: flota arriba del piso (0 raíces reales).';

  const yOffset = shift < 0 ? 18 : shift === 0 ? 0 : -24;

  return (
    <div className="fsd-toy">
      <div className="fsd-para-stage">
        <svg viewBox="0 0 280 130" className="fsd-para-svg" aria-hidden="true">
          <line x1="20" y1="92" x2="260" y2="92" stroke="#94a3b8" strokeWidth="2.5" />
          <path
            d={`M 55 ${16 + yOffset} Q 140 ${168 + yOffset} 225 ${16 + yOffset}`}
            fill="none"
            stroke="#2563eb"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ transition: 'd 260ms ease' }}
          />
          {shift < 0 ? (
            <>
              <circle cx="96" cy="92" r="6" fill="#16a34a" />
              <circle cx="184" cy="92" r="6" fill="#16a34a" />
            </>
          ) : shift === 0 ? (
            <circle cx="140" cy="92" r="6" fill="#d97706" />
          ) : null}
        </svg>
        <p className="fsd-para-caption">{label}</p>
      </div>
      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          <button type="button" className={`fsd-toy-btn ${shift === -1 ? '' : 'secondary'}`} onClick={() => setShift(-1)}>
            2 cruces (Δ &gt; 0)
          </button>
          <button type="button" className={`fsd-toy-btn ${shift === 0 ? '' : 'secondary'}`} onClick={() => setShift(0)}>
            1 toque (Δ = 0)
          </button>
          <button type="button" className={`fsd-toy-btn ${shift === 1 ? '' : 'secondary'}`} onClick={() => setShift(1)}>
            Flotando (Δ &lt; 0)
          </button>
        </div>
      </div>
    </div>
  );
}

function CrossingScene() {
  const [mode, setMode] = useState<'cross' | 'parallel' | 'same'>('cross');
  const desc =
    mode === 'cross'
      ? 'Se cruzan en una esquina: 1 sola solución (x, y).'
      : mode === 'parallel'
        ? 'Son paralelas como vías de tren: nunca se tocan (sin solución).'
        : 'Son la misma calle dibujada dos veces: infinitas soluciones.';

  return (
    <div className="fsd-toy">
      <div className="fsd-para-stage">
        <svg viewBox="0 0 280 120" className="fsd-para-svg" aria-hidden="true">
          <line x1="35" y1="95" x2="245" y2="25" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" />
          {mode === 'cross' ? (
            <>
              <line x1="35" y1="28" x2="245" y2="92" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" />
              <circle cx="140" cy="60" r="7" fill="#d97706" />
            </>
          ) : mode === 'parallel' ? (
            <line x1="35" y1="112" x2="245" y2="42" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
          ) : (
            <line x1="35" y1="95" x2="245" y2="25" stroke="#16a34a" strokeWidth="4" strokeDasharray="8 6" strokeLinecap="round" />
          )}
        </svg>
        <p className="fsd-para-caption">{desc}</p>
      </div>
      <div className="fsd-toy-bar">
        <div className="fsd-toy-btn-group">
          <button type="button" className={`fsd-toy-btn ${mode === 'cross' ? '' : 'secondary'}`} onClick={() => setMode('cross')}>
            Se cruzan (1)
          </button>
          <button type="button" className={`fsd-toy-btn ${mode === 'parallel' ? '' : 'secondary'}`} onClick={() => setMode('parallel')}>
            Paralelas (0)
          </button>
          <button type="button" className={`fsd-toy-btn ${mode === 'same' ? '' : 'secondary'}`} onClick={() => setMode('same')}>
            Misma recta (∞)
          </button>
        </div>
      </div>
    </div>
  );
}

function InteractiveVisual({ kind, symbol }: { kind?: StoryVisualKind; symbol: string }) {
  switch (kind) {
    case 'bag':
      return <BagScene />;
    case 'boxes':
      return <BoxesScene />;
    case 'elevator':
      return <ElevatorScene />;
    case 'pizza':
      return <PizzaScene />;
    case 'filter':
    case 'belong':
      return <FilterScene />;
    case 'forbidZero':
      return <ForbidZeroScene />;
    case 'rope':
      return <RopeScene />;
    case 'powers':
      return <PowersScene />;
    case 'triangle':
      return <TriangleScene />;
    case 'binom':
      return <BinomScene />;
    case 'parabola':
      return <ParabolaScene />;
    case 'crossing':
      return <CrossingScene />;
    default:
      return (
        <div className="fsd-toy fsd-fallback-visual">
          <span className="fsd-fallback-symbol">{symbol}</span>
        </div>
      );
  }
}

export default function FormulaStoryDecoder({
  title,
  tokens,
  howToRead,
  howToLearn,
  onClose
}: FormulaStoryDecoderProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [title, tokens.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setActiveIdx((prev) => Math.min(tokens.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tokens.length, onClose]);

  if (tokens.length === 0) return null;
  const safeIdx = Math.min(activeIdx, tokens.length - 1);
  const active = tokens[safeIdx];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === tokens.length - 1;

  return (
    <div
      className="fsd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Explicación paso a paso: ${title}`}
      onClick={onClose}
    >
      <div className="fsd-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="fsd-header">
          <div className="fsd-header-meta">
            <span className="fsd-step-count">
              Paso {safeIdx + 1} de {tokens.length}
            </span>
            <h3>{title}</h3>
          </div>
          {onClose ? (
            <button
              type="button"
              className="fsd-close"
              onClick={onClose}
              aria-label="Cerrar explicación"
            >
              ✕
            </button>
          ) : null}
        </div>

        {/* Selector claro de piezas de la fórmula */}
        <div className="fsd-formula-strip" role="tablist" aria-label="Partes de la fórmula">
          {tokens.map((tok, idx) => {
            const isCurrent = idx === safeIdx;
            const isDone = idx < safeIdx;
            return (
              <button
                key={`${tok.symbol}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                className={`fsd-piece ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                {tok.symbol}
              </button>
            );
          })}
        </div>

        {/* Contenido principal: frase hablada grande + juguete visual interactivo + idea simple */}
        <div className="fsd-main" key={`${title}-${safeIdx}`}>
          <div className="fsd-headline">
            <span className="fsd-headline-sym">{active.symbol}</span>
            <p className="fsd-headline-read">
              Se lee: <strong>«{active.reads ?? active.symbol}»</strong>
            </p>
          </div>

          <InteractiveVisual kind={active.visual} symbol={active.symbol} />

          <div className="fsd-explain">
            <p className="fsd-explain-main">{active.meaning}</p>
            {active.story ? <p className="fsd-explain-story">{active.story}</p> : null}
          </div>

          {isLast && (howToRead || howToLearn) ? (
            <div className="fsd-final-note">
              {howToRead ? (
                <p>
                  <strong>Leela entera:</strong> {howToRead}
                </p>
              ) : null}
              {howToLearn ? (
                <p>
                  <strong>Truco fácil:</strong> {howToLearn}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="fsd-footer">
          <button
            type="button"
            className="fsd-nav-prev"
            disabled={isFirst}
            onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
          >
            Anterior
          </button>

          {isLast ? (
            <button type="button" className="fsd-nav-next is-done" onClick={onClose}>
              Listo, volver al 3D
            </button>
          ) : (
            <button
              type="button"
              className="fsd-nav-next"
              onClick={() => setActiveIdx((prev) => Math.min(tokens.length - 1, prev + 1))}
            >
              Siguiente parte
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
