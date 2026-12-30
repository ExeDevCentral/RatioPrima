import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_LESSONS } from '../data/curriculum';
import Math3DScene, { SCENE_META, SCENE_ORDER, sceneForLesson, type Scene3DKind } from '../components/labs/Math3DScene';
import MathTutorChat from '../components/MathTutorChat';
import { evaluateMathExpression, toExactFraction } from '../lib/tutorAi';
import { FormulaCard } from '../components/ui/RichText';

export default function Cinema3DTutorView({ initialScene = 'sets3d' }: { initialScene?: Scene3DKind }) {
  const [activeScene, setActiveScene] = useState<Scene3DKind>(initialScene);
  const [calcInput, setCalcInput] = useState('3/4 + 1/2');
  const [pendingPrompt, setPendingPrompt] = useState<{ id: number; text: string } | null>(null);
  const chatSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setActiveScene(initialScene);
  }, [initialScene]);

  const sceneLesson = useMemo(() => {
    const exact = ALL_LESSONS.find((l) => sceneForLesson(l) === activeScene);
    const base = exact ?? ALL_LESSONS[0];
    return { ...base, scene3d: activeScene };
  }, [activeScene]);

  const calcResult = useMemo(() => evaluateMathExpression(calcInput), [calcInput]);
  const calcFraction = useMemo(() => (calcResult !== null ? toExactFraction(calcResult) : null), [calcResult]);

  const handleAskFromScene = (prompt: string) => {
    setPendingPrompt({ id: Date.now(), text: prompt });
    chatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="view cinema-view cinema-minimal">
      <header className="cinema-header-minimal">
        <div>
          <span className="eyebrow">Estudio visual 3D · {SCENE_META[activeScene].shortLabel}</span>
          <h1>{SCENE_META[activeScene].title}</h1>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={() => chatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          Ir al tutor matemático ↓
        </button>
      </header>

      <nav className="cinema-scene-tabs" role="tablist" aria-label="Elegir creación láser 3D">
        {SCENE_ORDER.map((kind) => (
          <button
            key={kind}
            type="button"
            role="tab"
            aria-selected={activeScene === kind}
            className={`cinema-tab-btn ${activeScene === kind ? 'active' : ''}`}
            onClick={() => setActiveScene(kind)}
          >
            {SCENE_META[kind].shortLabel}
          </button>
        ))}
      </nav>

      <section className="cinema-stage-open" aria-label="Visor 3D en grande">
        <Math3DScene
          lesson={sceneLesson}
          cinema
          onKindChange={setActiveScene}
          onAskTutor={(prompt) => handleAskFromScene(prompt)}
        />
      </section>

      <div className="cinema-bottom-grid cinema-bottom-open">
        <section ref={chatSectionRef} className="dash-rule-section cinema-chat-open">
          <div className="cinema-panel-head">
            <span className="eyebrow">Tutor paso a paso</span>
            <h3>Chat exclusivo de matemática</h3>
          </div>
          <MathTutorChat
            activeScene={activeScene}
            context={{
              lessonTitle: sceneLesson.title,
              activeFormula: SCENE_META[activeScene].masterFormula
            }}
            externalPrompt={pendingPrompt}
          />
        </section>

        <aside className="dash-rule-section cinema-guide-open">
          <div className="tutor-guide-wrap">
            <div className="tutor-calc-box">
              <span className="eyebrow">Calculadora verificadora</span>
              <h4>Probá cuentas en vivo</h4>
              <input
                type="text"
                className="tutor-input"
                value={calcInput}
                onChange={(e) => setCalcInput(e.target.value)}
                placeholder="Ej: sqrt(144) + 2^3"
                aria-label="Expresión matemática para calcular"
              />
              <div className="tutor-calc-res">
                {calcResult !== null ? (
                  <div className="tutor-calc-values">
                    <div>
                      <span>Decimal:</span>{' '}
                      <strong style={{ color: 'var(--green)' }}>
                        {Number.isInteger(calcResult) ? calcResult : Number(calcResult.toFixed(5))}
                      </strong>
                    </div>
                    {calcFraction ? (
                      <div>
                        <span>Fracción exacta:</span>{' '}
                        <strong style={{ color: 'var(--cyan)' }}>{calcFraction}</strong>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <span style={{ color: '#fb7185' }}>Expresión inválida o división por cero</span>
                )}
              </div>
            </div>

            {activeScene === 'righttriangle3d' || activeScene === 'helix3d' ? (
              <div className="tutor-sohcahtoa">
                <span className="eyebrow">Referencia rápida</span>
                <h4>Razones trigonométricas</h4>
                <FormulaCard formula="\operatorname{sen}\alpha = \frac{CO}{H}" label="SOH" />
                <FormulaCard formula="\cos\alpha = \frac{CA}{H}" label="CAH" />
                <FormulaCard formula="\tan\alpha = \frac{CO}{CA}" label="TOA" />
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => handleAskFromScene('¿Cómo diferencio seno, coseno y tangente?')}
                >
                  Explicarme fácil en el chat
                </button>
              </div>
            ) : (
              <div className="tutor-sohcahtoa">
                <span className="eyebrow">Escena activa</span>
                <h4>{SCENE_META[activeScene].shortLabel}</h4>
                <FormulaCard formula={SCENE_META[activeScene].masterFormula} label="Fórmula guía" />
                <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>{SCENE_META[activeScene].plainSummary}</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => handleAskFromScene(`Explicame esta escena 3D: ${SCENE_META[activeScene].title}`)}
                >
                  Explicarme esta escena en el chat
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
