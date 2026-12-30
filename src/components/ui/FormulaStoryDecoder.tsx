import React, { useEffect, useState } from 'react';
import type { SceneFormulaToken, StoryVisualKind } from '../labs/scene3dConfig';

interface FormulaStoryDecoderProps {
  title: string;
  tokens: SceneFormulaToken[];
  howToRead?: string;
  howToLearn?: string;
  onClose?: () => void;
}

function StorySceneIllustration({ kind, symbol }: { kind?: StoryVisualKind; symbol: string }) {
  switch (kind) {
    case 'boxes':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <rect x="24" y="16" width="312" height="158" rx="20" className="fsd-svg-outer" />
          <text x="42" y="42" className="fsd-svg-tag">Caja grande (todos los números)</text>
          <rect x="56" y="54" width="248" height="104" rx="16" className="fsd-svg-mid" />
          <text x="74" y="80" className="fsd-svg-tag">Caja mediana · ℤ (con negativos y 0)</text>
          <rect x="96" y="94" width="168" height="48" rx="12" className="fsd-svg-inner" />
          <text x="180" y="124" textAnchor="middle" className="fsd-svg-big">ℕ: 1, 2, 3…</text>
        </svg>
      );
    case 'elevator':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <line x1="115" y1="20" x2="115" y2="170" className="fsd-svg-axis" />
          <line x1="100" y1="95" x2="265" y2="95" className="fsd-svg-ground" />
          <text x="95" y="40" textAnchor="end" className="fsd-svg-tag">Piso +2</text>
          <text x="95" y="68" textAnchor="end" className="fsd-svg-tag">Piso +1</text>
          <text x="95" y="100" textAnchor="end" className="fsd-svg-big-sm">Planta baja 0</text>
          <text x="95" y="132" textAnchor="end" className="fsd-svg-tag">Subsuelo -1</text>
          <text x="95" y="160" textAnchor="end" className="fsd-svg-tag">Subsuelo -2</text>
          <g className="fsd-svg-car">
            <rect x="148" y="64" width="110" height="58" rx="12" className="fsd-svg-car-box" />
            <text x="203" y="91" textAnchor="middle" className="fsd-svg-big">ℤ</text>
            <text x="203" y="111" textAnchor="middle" className="fsd-svg-sub">sin decimales</text>
          </g>
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <g transform="translate(118, 95)">
            <circle cx="0" cy="0" r="64" className="fsd-svg-outer" />
            <line x1="-64" y1="0" x2="64" y2="0" className="fsd-svg-axis" />
            <line x1="0" y1="-64" x2="0" y2="64" className="fsd-svg-axis" />
            <path d="M0 0 L0 -64 A64 64 0 0 1 64 0 Z" className="fsd-svg-slice" />
          </g>
          <text x="228" y="66" className="fsd-svg-big">1</text>
          <line x1="214" y1="78" x2="256" y2="78" className="fsd-svg-rope" />
          <text x="228" y="106" className="fsd-svg-big">4</text>
          <text x="268" y="64" className="fsd-svg-tag">← p (las que agarrás)</text>
          <text x="268" y="104" className="fsd-svg-tag">← q (en cuántos cortes)</text>
          <text x="214" y="148" className="fsd-svg-sub">1 porción de 4 iguales</text>
        </svg>
      );
    case 'filter':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <rect x="26" y="34" width="112" height="122" rx="14" className="fsd-svg-outer" />
          <text x="82" y="64" textAnchor="middle" className="fsd-svg-tag">Candidatos</text>
          <text x="82" y="96" textAnchor="middle" className="fsd-svg-big-sm">3/4  ✓</text>
          <text x="82" y="130" textAnchor="middle" className="fsd-svg-muted">5/0  ✗</text>

          <line x1="180" y1="22" x2="180" y2="168" className="fsd-svg-gate" />
          <rect x="150" y="74" width="60" height="36" rx="10" className="fsd-svg-inner" />
          <text x="180" y="97" textAnchor="middle" className="fsd-svg-big-sm">|</text>

          <rect x="222" y="34" width="112" height="122" rx="14" className="fsd-svg-mid" />
          <text x="278" y="64" textAnchor="middle" className="fsd-svg-tag">Reglas</text>
          <text x="278" y="96" textAnchor="middle" className="fsd-svg-sub">enteros</text>
          <text x="278" y="122" textAnchor="middle" className="fsd-svg-sub">abajo ≠ 0</text>
        </svg>
      );
    case 'belong':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <rect x="168" y="24" width="166" height="142" rx="20" className="fsd-svg-outer" />
          <text x="251" y="54" textAnchor="middle" className="fsd-svg-tag">Club de Enteros ℤ</text>
          <text x="251" y="104" textAnchor="middle" className="fsd-svg-big">-3, 0, 4, 7…</text>
          <text x="251" y="138" textAnchor="middle" className="fsd-svg-sub">entran acá adentro</text>

          <g className="fsd-svg-dot-hop">
            <rect x="30" y="68" width="82" height="50" rx="12" className="fsd-svg-inner" />
            <text x="71" y="99" textAnchor="middle" className="fsd-svg-big-sm">p = -3</text>
          </g>
          <path d="M116 93 L160 93" className="fsd-svg-arrow" />
          <text x="138" y="82" textAnchor="middle" className="fsd-svg-big-sm">∈ </text>
        </svg>
      );
    case 'forbidZero':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <circle cx="112" cy="95" r="56" className="fsd-svg-danger-ring" />
          <line x1="72" y1="55" x2="152" y2="135" className="fsd-svg-danger-slash" />
          <text x="112" y="103" textAnchor="middle" className="fsd-svg-big">÷ 0</text>
          <text x="196" y="76" className="fsd-svg-big-sm">q nunca es 0</text>
          <text x="196" y="104" className="fsd-svg-sub">No podés cortar una</text>
          <text x="196" y="126" className="fsd-svg-sub">pizza en 0 pedazos.</text>
        </svg>
      );
    case 'rope':
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <line x1="28" y1="106" x2="332" y2="106" className="fsd-svg-axis" />
          <line x1="88" y1="106" x2="272" y2="106" className="fsd-svg-rope" />
          <circle cx="88" cy="106" r="7" className="fsd-svg-dot-pass" />
          <circle cx="180" cy="106" r="9" className="fsd-svg-dot-center" />
          <circle cx="272" cy="106" r="7" className="fsd-svg-dot-pass" />
          <text x="180" y="64" textAnchor="middle" className="fsd-svg-big-sm">centro c</text>
          <text x="134" y="92" textAnchor="middle" className="fsd-svg-tag">← r pasos</text>
          <text x="226" y="92" textAnchor="middle" className="fsd-svg-tag">r pasos →</text>
          <text x="88" y="142" textAnchor="middle" className="fsd-svg-big-sm">c - r</text>
          <text x="272" y="142" textAnchor="middle" className="fsd-svg-big-sm">c + r</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 360 190" className="fsd-svg" aria-hidden="true">
          <rect x="44" y="34" width="272" height="122" rx="18" className="fsd-svg-outer" />
          <text x="180" y="106" textAnchor="middle" className="fsd-svg-big">{symbol}</text>
        </svg>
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
      aria-label={`Aprender paso a paso: ${title}`}
      onClick={onClose}
    >
      <div className="fsd-modal" onClick={(e) => e.stopPropagation()}>
        {/* Cabecera serena: sin reloj ni apuro */}
        <div className="fsd-top">
          <div className="fsd-top-copy">
            <span className="fsd-step-pill">
              Parte {safeIdx + 1} de {tokens.length} · A tu ritmo
            </span>
            <h3>{title}</h3>
          </div>
          {onClose ? (
            <button
              type="button"
              className="fsd-close-btn"
              onClick={onClose}
              aria-label="Cerrar explicación"
            >
              ✕
            </button>
          ) : null}
        </div>

        {/* Barra de progreso serena (sin temporizador) */}
        <div className="fsd-progress-dots" role="tablist" aria-label="Elegir parte de la fórmula">
          {tokens.map((tok, idx) => {
            const isCurrent = idx === safeIdx;
            const isDone = idx < safeIdx;
            return (
              <button
                key={`${tok.symbol}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                className={`fsd-token-chip ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                <code>{tok.symbol}</code>
              </button>
            );
          })}
        </div>

        {/* Escenario central amplio: ilustración grande arriba + explicación grande abajo */}
        <div className="fsd-body" key={`${title}-${safeIdx}`}>
          <div className="fsd-illustration-stage">
            <StorySceneIllustration kind={active.visual} symbol={active.symbol} />
          </div>

          <div className="fsd-reading-block">
            <div className="fsd-spoken-row">
              <span className="fsd-symbol-hero">{active.symbol}</span>
              <div className="fsd-spoken-copy">
                <span className="fsd-micro-label">Cómo se lee en voz alta</span>
                <strong>«{active.reads ?? active.symbol}»</strong>
              </div>
            </div>

            <p className="fsd-meaning-lg">{active.meaning}</p>

            {active.story ? (
              <div className="fsd-story-box">
                <span className="fsd-micro-label">Imaginá este ejemplo</span>
                <p>{active.story}</p>
              </div>
            ) : null}
          </div>
        </div>

        {/* Resumen completo solo al final (o siempre discreto) para no sobrecargar */}
        {isLast && (howToRead || howToLearn) ? (
          <div className="fsd-summary-card">
            {howToRead ? (
              <div>
                <span className="fsd-micro-label">Ahora leela entera</span>
                <p>{howToRead}</p>
              </div>
            ) : null}
            {howToLearn ? (
              <div className="fsd-summary-tip">
                <span className="fsd-micro-label">Truco para acordarte siempre</span>
                <p>{howToLearn}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Navegación clara y tranquila al ritmo del estudiante */}
        <div className="fsd-nav-footer">
          <button
            type="button"
            className="btn btn-ghost fsd-nav-btn"
            disabled={isFirst}
            onClick={() => setActiveIdx((prev) => Math.max(0, prev - 1))}
          >
            ← Anterior
          </button>

          <span className="fsd-pace-hint">Tomate tu tiempo para leer</span>

          {isLast ? (
            <button
              type="button"
              className="btn btn-primary fsd-nav-btn"
              onClick={onClose}
            >
              ¡Entendí! Volver al 3D ✓
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary fsd-nav-btn"
              onClick={() => setActiveIdx((prev) => Math.min(tokens.length - 1, prev + 1))}
            >
              Entendí, seguir →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
