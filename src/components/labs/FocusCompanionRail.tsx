import React, { useMemo, useState } from 'react';
import { KaTeXInline } from '../KaTeXView';
import MathTutorChat from '../MathTutorChat';
import AiExerciseLab from './AiExerciseLab';
import {
  getSceneSymbols,
  KID_SYMBOLS,
  SCENE_KID_PROMPTS,
  type KidSymbolEntry
} from '../../data/sceneSymbols';
import { MATH_SYMBOLS, searchSymbols } from '../../data/symbols';
import type { Scene3DKind, SceneBuildStep } from './scene3dConfig';
import { accentForTheme, getActiveDocumentTheme, type AppTheme } from '../../lib/mathPalette';
import { useEffect } from 'react';

export type FocusTab = 'explain' | 'exercise' | 'chat' | 'symbols';

interface FocusCompanionRailProps {
  kind: Scene3DKind;
  sceneTitle: string;
  sceneSummary: string;
  masterFormula: string;
  liveLatex: string;
  lessonTitle: string;
  buildSteps: SceneBuildStep[];
  buildStep: number;
  onSelectStep: (idx: number) => void;
  onReplay: () => void;
  slidersSlot: React.ReactNode;
  readoutSlot?: React.ReactNode;
  activeTab?: FocusTab;
  onTabChange?: (next: FocusTab) => void;
  fullscreen?: boolean;
  externalPrompt?: { id: number; text: string } | null;
}

export default function FocusCompanionRail({
  kind,
  sceneTitle,
  sceneSummary,
  masterFormula,
  liveLatex,
  lessonTitle,
  buildSteps,
  buildStep,
  onSelectStep,
  onReplay,
  slidersSlot,
  readoutSlot,
  activeTab,
  onTabChange,
  fullscreen = false,
  externalPrompt = null
}: FocusCompanionRailProps) {
  const [internalTab, setInternalTab] = useState<FocusTab>('explain');
  const tab = activeTab ?? internalTab;
  const setTab = (next: FocusTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [selectedSymbolKey, setSelectedSymbolKey] = useState<string | null>(null);
  const [symQuery, setSymQuery] = useState('');
  const [chatPrompt, setChatPrompt] = useState<{ id: number; text: string } | null>(null);
  const [theme, setTheme] = useState<AppTheme>(() => getActiveDocumentTheme());

  useEffect(() => {
    if (externalPrompt) setChatPrompt(externalPrompt);
  }, [externalPrompt]);

  useEffect(() => {
    const sync = () => setTheme(getActiveDocumentTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const topicSymbols = useMemo(() => getSceneSymbols(kind), [kind]);
  const activeStep = buildSteps[buildStep] ?? buildSteps[0];
  const stepAccent = activeStep?.laserColor ? accentForTheme(activeStep.laserColor, theme) : undefined;
  const kidPrompts = SCENE_KID_PROMPTS[kind] ?? [];

  const allKidList = useMemo(() => Object.values(KID_SYMBOLS), []);
  const filteredKid = useMemo(() => {
    const q = symQuery.trim().toLowerCase();
    if (!q) return allKidList;
    return allKidList.filter(
      (s) =>
        s.token.toLowerCase().includes(q) ||
        s.reads.toLowerCase().includes(q) ||
        s.simple.toLowerCase().includes(q)
    );
  }, [allKidList, symQuery]);

  const filteredUnr = useMemo(() => {
    if (!symQuery.trim()) return [...MATH_SYMBOLS];
    return searchSymbols(symQuery);
  }, [symQuery]);

  const activeSymbol: KidSymbolEntry | null = useMemo(() => {
    if (!selectedSymbolKey) return null;
    return topicSymbols.find((s) => s.token === selectedSymbolKey) ?? null;
  }, [selectedSymbolKey, topicSymbols]);

  const askAbout = (text: string) => {
    setChatPrompt({ id: Date.now(), text });
    setTab('chat');
  };

  const canPrev = buildStep > 0;
  const canNext = buildStep < buildSteps.length - 1;

  return (
    <aside
      className={`focus-rail ${fullscreen ? 'is-fullscreen' : ''}`}
      aria-label="Explicación, ejercicios, preguntas y símbolos"
    >
      {!fullscreen ? (
        <div className="focus-rail-tabs" role="tablist" aria-label="Panel de aprendizaje">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'explain'}
            className={`focus-rail-tab ${tab === 'explain' ? 'active' : ''}`}
            onClick={() => setTab('explain')}
          >
            Explicación
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'exercise'}
            className={`focus-rail-tab ${tab === 'exercise' ? 'active' : ''}`}
            onClick={() => setTab('exercise')}
          >
            Ejercitar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'chat'}
            className={`focus-rail-tab ${tab === 'chat' ? 'active' : ''}`}
            onClick={() => setTab('chat')}
          >
            Preguntar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'symbols'}
            className={`focus-rail-tab ${tab === 'symbols' ? 'active' : ''}`}
            onClick={() => setTab('symbols')}
          >
            Símbolos
          </button>
        </div>
      ) : null}

      <div className={`focus-rail-body ${fullscreen ? 'is-fullscreen' : ''}`}>
        {tab === 'explain' && (
          <div className="focus-explain">
            {/* Progreso simple del tema: 1 paso a la vez */}
            <div
              className="focus-step-header"
              style={stepAccent ? ({ '--card-accent': stepAccent } as React.CSSProperties) : undefined}
            >
              <span className="focus-step-counter" style={{ color: stepAccent }}>
                Paso {buildStep + 1} de {Math.max(1, buildSteps.length)}
              </span>
              <div className="focus-step-dots" role="group" aria-label="Elegir paso">
                {buildSteps.map((st, idx) => {
                  const dotCol = st.laserColor ? accentForTheme(st.laserColor, theme) : 'var(--cyan)';
                  return (
                    <button
                      key={st.title}
                      type="button"
                      className={`focus-step-dot ${idx === buildStep ? 'active' : ''} ${idx < buildStep ? 'done' : ''}`}
                      style={
                        idx === buildStep
                          ? { background: dotCol }
                          : idx < buildStep
                            ? { background: dotCol, opacity: 0.42 }
                            : undefined
                      }
                      onClick={() => onSelectStep(idx)}
                      aria-label={`Ir al paso ${idx + 1}: ${st.title}`}
                      title={st.title}
                    />
                  );
                })}
              </div>
            </div>

            {activeStep ? (
              <div
                className="focus-step-main is-colored"
                style={{ '--card-accent': stepAccent } as React.CSSProperties}
              >
                <div className="focus-step-badge-row">
                  <span
                    className="focus-step-swatch"
                    style={{ background: stepAccent }}
                    aria-hidden="true"
                  />
                  <h2>{activeStep.title}</h2>
                </div>
                <div className="focus-formula-box is-colored">
                  <KaTeXInline math={activeStep.formula} />
                </div>
                <p className="focus-kid-text">{activeStep.kidText}</p>
              </div>
            ) : (
              <div className="focus-step-main">
                <h2>{sceneTitle}</h2>
                <div className="focus-formula-box">
                  <KaTeXInline math={masterFormula} />
                </div>
                <p className="focus-kid-text">{sceneSummary}</p>
              </div>
            )}

            {/* Valores en vivo de lo que se está moviendo */}
            <div className="focus-live-box">
              <span className="focus-mini-label">En vivo ahora</span>
              <div className="focus-live-math">
                <KaTeXInline math={liveLatex} />
              </div>
            </div>

            {readoutSlot ? <div className="focus-readout-slot">{readoutSlot}</div> : null}

            {/* Controles interactivos para jugar y ver qué cambia */}
            {slidersSlot ? (
              <div className="focus-play-box">
                <span className="focus-mini-label">Probá mover esto</span>
                {slidersSlot}
              </div>
            ) : null}

            {/* Siglas y símbolos del tema — 1 toque para ver qué significan */}
            <div className="focus-sym-peek">
              <div className="focus-sym-peek-head">
                <span className="focus-mini-label">¿Qué significa cada símbolo?</span>
                <button type="button" className="focus-link-inline" onClick={() => setTab('symbols')}>
                  Ver todos
                </button>
              </div>
              <div className="focus-sym-row">
                {topicSymbols.map((sym) => {
                  const isOpen = activeSymbol?.token === sym.token;
                  const accent = accentForTheme(sym.accent ?? '#fbbf24', theme);
                  return (
                    <button
                      key={sym.token}
                      type="button"
                      className={`focus-sym-chip ${isOpen ? 'active' : ''}`}
                      style={{ '--sym-color': accent } as React.CSSProperties}
                      title={sym.reads}
                      aria-label={`${sym.token}: ${sym.reads}`}
                      onClick={() => setSelectedSymbolKey(isOpen ? null : sym.token)}
                    >
                      <span className="focus-sym-dot" style={{ background: accent }} aria-hidden="true" />
                      {sym.latex ? <KaTeXInline math={sym.latex} /> : sym.token}
                    </button>
                  );
                })}
              </div>
              {activeSymbol ? (
                <div
                  className="focus-sym-popover"
                  style={{ '--sym-color': accentForTheme(activeSymbol.accent ?? '#fbbf24', theme) } as React.CSSProperties}
                >
                  <div className="focus-sym-popover-head">
                    <span className="focus-sym-big" style={{ color: accentForTheme(activeSymbol.accent ?? '#fbbf24', theme) }}>
                      {activeSymbol.latex ? <KaTeXInline math={activeSymbol.latex} /> : activeSymbol.token}
                    </span>
                    <strong>{activeSymbol.reads}</strong>
                  </div>
                  <p>{activeSymbol.simple}</p>
                  <small>{activeSymbol.example}</small>
                </div>
              ) : (
                <p className="focus-sym-hint">Tocá cualquier letra o símbolo para ver qué significa en fácil.</p>
              )}
            </div>

            {/* Navegación semi-guiada: Anterior · Repetir · Siguiente + Preguntar */}
            <div className="focus-step-nav">
              <div className="focus-step-nav-row">
                <button
                  type="button"
                  className="btn btn-ghost focus-nav-btn"
                  disabled={!canPrev}
                  onClick={() => onSelectStep(buildStep - 1)}
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  className="btn btn-ghost focus-nav-btn"
                  onClick={onReplay}
                  title="Volver a dibujar este tema despacio"
                >
                  ↻ Repetir
                </button>
                <button
                  type="button"
                  className="btn btn-primary focus-nav-btn"
                  disabled={!canNext}
                  onClick={() => onSelectStep(buildStep + 1)}
                >
                  Siguiente →
                </button>
              </div>
              <button
                type="button"
                className="focus-ask-trigger"
                onClick={() =>
                  askAbout(
                    activeStep
                      ? `Explicame despacio y fácil para un chico de 12 años el paso "${activeStep.title}" de ${sceneTitle}`
                      : `Explicame despacio qué muestra ${sceneTitle}`
                  )
                }
              >
                ¿Te quedó una duda? Preguntar en el chat →
              </button>
            </div>
          </div>
        )}

        {tab === 'exercise' && (
          <div className={fullscreen ? 'focus-primer-inner is-exercise' : ''}>
            {fullscreen ? (
              <div className="focus-primer-head">
                <div>
                  <h2>Ejercitar · {sceneTitle}</h2>
                  <p>La IA inventa ejercicios de este tema, resolvés con Tab y Enter, y te corrige cada paso.</p>
                </div>
                <button
                  type="button"
                  className="focus-primer-back"
                  onClick={() => setTab('explain')}
                >
                  ← Ver animación 3D/2D
                </button>
              </div>
            ) : null}
            <AiExerciseLab topicKey={kind} compact={!fullscreen} onAskTutor={askAbout} />
          </div>
        )}

        {tab === 'chat' && (
          <div className={`focus-chat-wrap ${fullscreen ? 'focus-primer-inner is-chat' : ''}`}>
            {fullscreen ? (
              <div className="focus-primer-head">
                <div>
                  <h2>Preguntar al Tutor IA</h2>
                  <p>Activá «En fácil: Sí» para que te traduzca cualquier palabra difícil del ingreso.</p>
                </div>
                <button
                  type="button"
                  className="focus-primer-back"
                  onClick={() => setTab('explain')}
                >
                  ← Ver animación 3D/2D
                </button>
              </div>
            ) : null}
            {kidPrompts.length > 0 ? (
              <div className="focus-chat-suggestions">
                <span className="focus-mini-label">Preguntas rápidas de este tema</span>
                <div className="focus-prompt-list">
                  {kidPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="focus-prompt-btn"
                      onClick={() => setChatPrompt({ id: Date.now(), text: p })}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <MathTutorChat
              activeScene={kind}
              compact={!fullscreen}
              autoFocus={fullscreen}
              context={{
                lessonTitle,
                activeFormula: activeStep?.formula ?? masterFormula,
                buildStepTitle: activeStep?.title,
                buildStepFormula: activeStep?.formula
              }}
              externalPrompt={chatPrompt}
            />
          </div>
        )}

        {tab === 'symbols' && (
          <div className={`focus-symbols-wrap ${fullscreen ? 'focus-primer-inner is-symbols' : ''}`}>
            {fullscreen ? (
              <div className="focus-primer-head">
                <div>
                  <h2>Diccionario de símbolos y siglas</h2>
                  <p>Buscá cualquier letra o signo del cuadernillo para leer qué significa en palabras simples.</p>
                </div>
                <button
                  type="button"
                  className="focus-primer-back"
                  onClick={() => setTab('explain')}
                >
                  ← Ver animación 3D/2D
                </button>
              </div>
            ) : null}
            <input
              type="search"
              className="focus-sym-search"
              value={symQuery}
              onChange={(e) => setSymQuery(e.target.value)}
              placeholder="Buscar símbolo o sigla (ej: CO, ⊂, π, sen)..."
              aria-label="Buscar símbolo o sigla matemática"
            />

            {!symQuery.trim() ? (
              <section className="focus-sym-group">
                <span className="focus-mini-label">De este tema</span>
                <div className="focus-sym-list">
                  {topicSymbols.map((entry) => {
                    const accent = accentForTheme(entry.accent ?? '#fbbf24', theme);
                    return (
                      <div
                        key={entry.token}
                        className="focus-sym-card is-colored"
                        style={{ '--sym-color': accent } as React.CSSProperties}
                      >
                        <div className="focus-sym-card-head">
                          <span className="focus-sym-glyph" style={{ color: accent }}>
                            {entry.latex ? <KaTeXInline math={entry.latex} /> : entry.token}
                          </span>
                          <strong>{entry.reads}</strong>
                        </div>
                        <p>{entry.simple}</p>
                        <small>{entry.example}</small>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="focus-sym-group">
              <span className="focus-mini-label">
                {symQuery.trim() ? 'Resultados' : 'Todas las siglas y letras'}
              </span>
              <div className="focus-sym-list">
                {filteredKid.map((entry) => {
                  const accent = accentForTheme(entry.accent ?? '#fbbf24', theme);
                  return (
                    <div
                      key={entry.token}
                      className="focus-sym-card is-colored"
                      style={{ '--sym-color': accent } as React.CSSProperties}
                    >
                      <div className="focus-sym-card-head">
                        <span className="focus-sym-glyph" style={{ color: accent }}>
                          {entry.latex ? <KaTeXInline math={entry.latex} /> : entry.token}
                        </span>
                        <strong>{entry.reads}</strong>
                      </div>
                      <p>{entry.simple}</p>
                    </div>
                  );
                })}
                {filteredUnr.map((s) => (
                  <div key={`unr-${s.symbol}`} className="focus-sym-card">
                    <div className="focus-sym-card-head">
                      <span className="focus-sym-glyph">{s.symbol}</span>
                      <strong>{s.reads}</strong>
                    </div>
                    <small>{s.example}</small>
                  </div>
                ))}
                {filteredKid.length === 0 && filteredUnr.length === 0 ? (
                  <p className="focus-sym-hint">No encontramos ese símbolo. Probá preguntarle al tutor en la pestaña Preguntar.</p>
                ) : null}
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}
