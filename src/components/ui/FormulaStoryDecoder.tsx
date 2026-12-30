import React, { useEffect, useState } from 'react';
import type { SceneFormulaToken, StoryVisualKind } from '../labs/scene3dConfig';

interface FormulaStoryDecoderProps {
  title: string;
  tokens: SceneFormulaToken[];
  howToRead?: string;
  howToLearn?: string;
  autoPlay?: boolean;
  onClose?: () => void;
}

const STEP_DURATION_MS = 3200;

function StoryMiniIllustration({ kind }: { kind?: StoryVisualKind }) {
  switch (kind) {
    case 'boxes':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <rect x="6" y="8" width="76" height="48" rx="10" className="fsd-svg-outer" />
          <rect x="18" y="16" width="52" height="32" rx="8" className="fsd-svg-mid" />
          <rect x="30" y="24" width="28" height="16" rx="5" className="fsd-svg-inner" />
          <text x="44" y="35" textAnchor="middle" className="fsd-svg-label">ℕ⊂ℤ</text>
        </svg>
      );
    case 'elevator':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <line x1="22" y1="8" x2="22" y2="56" className="fsd-svg-axis" />
          <text x="12" y="17" className="fsd-svg-mini">+2</text>
          <text x="14" y="34" className="fsd-svg-mini">0</text>
          <text x="12" y="52" className="fsd-svg-mini">-2</text>
          <rect x="34" y="18" width="38" height="24" rx="6" className="fsd-svg-car" />
          <text x="53" y="34" textAnchor="middle" className="fsd-svg-label">ℤ</text>
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <circle cx="44" cy="32" r="22" className="fsd-svg-outer" />
          <path d="M44 32 L44 10 A22 22 0 0 1 66 32 Z" className="fsd-svg-slice" />
          <line x1="22" y1="32" x2="66" y2="32" className="fsd-svg-axis" />
          <line x1="44" y1="10" x2="44" y2="54" className="fsd-svg-axis" />
          <text x="68" y="20" className="fsd-svg-mini">p/q</text>
        </svg>
      );
    case 'filter':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <line x1="44" y1="8" x2="44" y2="56" className="fsd-svg-gate" />
          <circle cx="20" cy="24" r="6" className="fsd-svg-dot-pass" />
          <circle cx="20" cy="44" r="6" className="fsd-svg-dot-muted" />
          <path d="M28 24 L62 24" className="fsd-svg-arrow" />
          <text x="69" y="28" className="fsd-svg-mini">✓</text>
        </svg>
      );
    case 'belong':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <circle cx="54" cy="32" r="22" className="fsd-svg-outer" />
          <circle cx="20" cy="32" r="6" className="fsd-svg-dot-hop" />
          <path d="M26 32 C34 18, 42 18, 48 28" className="fsd-svg-arrow" fill="none" />
          <text x="58" y="36" textAnchor="middle" className="fsd-svg-label">∈ ℤ</text>
        </svg>
      );
    case 'forbidZero':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <circle cx="44" cy="32" r="21" className="fsd-svg-danger-ring" />
          <line x1="29" y1="17" x2="59" y2="47" className="fsd-svg-danger-slash" />
          <text x="44" y="37" textAnchor="middle" className="fsd-svg-label">÷ 0</text>
        </svg>
      );
    case 'rope':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <line x1="10" y1="36" x2="78" y2="36" className="fsd-svg-axis" />
          <line x1="22" y1="36" x2="66" y2="36" className="fsd-svg-rope" />
          <circle cx="44" cy="36" r="5" className="fsd-svg-dot-pass" />
          <text x="44" y="22" textAnchor="middle" className="fsd-svg-mini">centro c</text>
          <text x="22" y="52" textAnchor="middle" className="fsd-svg-mini">c-r</text>
          <text x="66" y="52" textAnchor="middle" className="fsd-svg-mini">c+r</text>
        </svg>
      );
    case 'cube':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <polygon points="44,10 70,22 70,46 44,58 18,46 18,22" className="fsd-svg-outer" />
          <polyline points="18,22 44,34 70,22" className="fsd-svg-axis" fill="none" />
          <line x1="44" y1="34" x2="44" y2="58" className="fsd-svg-axis" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <polygon points="18,50 70,50 70,14" className="fsd-svg-outer" />
          <rect x="61" y="41" width="9" height="9" className="fsd-svg-mid" />
          <text x="40" y="28" className="fsd-svg-mini">H</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 88 64" className="fsd-svg" aria-hidden="true">
          <path d="M10 34 Q27 10, 44 34 T78 34" className="fsd-svg-rope" fill="none" />
          <circle cx="44" cy="34" r="5" className="fsd-svg-dot-pass" />
        </svg>
      );
  }
}

export default function FormulaStoryDecoder({
  title,
  tokens,
  howToRead,
  howToLearn,
  autoPlay = true,
  onClose
}: FormulaStoryDecoderProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);

  useEffect(() => {
    setActiveIdx(0);
    setPlaying(autoPlay);
  }, [title, tokens.length, autoPlay]);

  useEffect(() => {
    if (!playing || tokens.length <= 1) return;
    const timer = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % tokens.length);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [playing, activeIdx, tokens.length]);

  if (tokens.length === 0) return null;
  const active = tokens[Math.min(activeIdx, tokens.length - 1)];

  const pickToken = (idx: number) => {
    setActiveIdx(idx);
    setPlaying(false);
  };

  return (
    <div className="fsd-card" role="region" aria-label={`Traductor animado de ${title}`}>
      {/* Barra de progreso estilo Stories (1 segmento por bloque de la fórmula) */}
      <div className="fsd-story-bars" aria-hidden="true">
        {tokens.map((tok, idx) => (
          <button
            key={`${tok.symbol}-${idx}`}
            type="button"
            tabIndex={-1}
            className={`fsd-story-bar ${idx < activeIdx ? 'done' : ''} ${idx === activeIdx ? 'active' : ''} ${idx === activeIdx && playing ? 'playing' : ''}`}
            onClick={() => pickToken(idx)}
          >
            <span style={idx === activeIdx && playing ? { animationDuration: `${STEP_DURATION_MS}ms` } : undefined} />
          </button>
        ))}
      </div>

      <div className="fsd-head">
        <div className="fsd-head-left">
          <span className="fsd-badge">Modo cuento · {activeIdx + 1}/{tokens.length}</span>
          <strong>Tocá o pasá por encima de cada pieza</strong>
        </div>
        <div className="fsd-head-actions">
          <button
            type="button"
            className={`fsd-ctrl-btn ${playing ? 'is-playing' : ''}`}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pausar animación' : 'Reproducir cuento'}
          >
            {playing ? '⏸ Pausar' : '▶ Reproducir'}
          </button>
          <button
            type="button"
            className="fsd-ctrl-btn icon"
            onClick={() => pickToken((activeIdx - 1 + tokens.length) % tokens.length)}
            aria-label="Pieza anterior"
          >
            ‹
          </button>
          <button
            type="button"
            className="fsd-ctrl-btn icon"
            onClick={() => pickToken((activeIdx + 1) % tokens.length)}
            aria-label="Siguiente pieza"
          >
            ›
          </button>
          {onClose ? (
            <button
              type="button"
              className="fsd-ctrl-btn icon"
              onClick={onClose}
              aria-label="Cerrar traductor"
            >
              ✕
            </button>
          ) : null}
        </div>
      </div>

      {/* Selector horizontal interactivo de cada bloque de la fórmula */}
      <div className="fsd-token-rail" role="tablist" aria-label="Piezas de la fórmula">
        {tokens.map((tok, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={`${tok.symbol}-${idx}`}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`fsd-token-pill ${isCurrent ? 'active' : ''}`}
              onClick={() => pickToken(idx)}
              onMouseEnter={() => {
                if (!playing) setActiveIdx(idx);
              }}
            >
              <code>{tok.symbol}</code>
            </button>
          );
        })}
      </div>

      {/* Escena animada + subtítulo hablado estilo reel educativo */}
      <div className="fsd-stage" key={`${title}-${activeIdx}`}>
        <div className="fsd-visual-box">
          <StoryMiniIllustration kind={active.visual} />
        </div>
        <div className="fsd-copy">
          <div className="fsd-reads-line">
            <span className="fsd-pill-code">{active.symbol}</span>
            {active.reads ? (
              <span className="fsd-reads-spoken">Se lee: <strong>«{active.reads}»</strong></span>
            ) : null}
          </div>
          <p className="fsd-meaning">{active.meaning}</p>
          {active.story ? (
            <p className="fsd-story-quote">{active.story}</p>
          ) : null}
        </div>
      </div>

      {howToRead || howToLearn ? (
        <div className="fsd-footer">
          {howToRead ? (
            <div className="fsd-foot-line">
              <span>Frase completa:</span> {howToRead}
            </div>
          ) : null}
          {howToLearn ? (
            <div className="fsd-foot-tip">
              <span>Truco:</span> {howToLearn}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
