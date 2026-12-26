import React, { useMemo, useRef, useState } from 'react';
import { ALL_LESSONS } from '../data/curriculum';
import Math3DScene, { SCENE_META, SCENE_ORDER, sceneForLesson, type Scene3DKind } from '../components/labs/Math3DScene';
import MathTutorChat from '../components/MathTutorChat';
import { evaluateMathExpression, toExactFraction } from '../lib/tutorAi';
import Icon from '../components/ui/Icon';
import { Pill } from '../components/ui/Primitives';
import { FormulaCard } from '../components/ui/RichText';

export default function Cinema3DTutorView() {
  const [activeScene, setActiveScene] = useState<Scene3DKind>('righttriangle3d');
  const [calcInput, setCalcInput] = useState('3/4 + 1/2');
  const [pendingPrompt, setPendingPrompt] = useState<{ id: number; text: string } | null>(null);
  const chatSectionRef = useRef<HTMLElement | null>(null);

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
    <div className="view cinema-view">
      <div className="cinema-header">
        <div>
          <span className="eyebrow">Estudio Principal · Despacio, visual y claro</span>
          <h1>
            Constructor Láser 3D <span className="gradient-text">&amp; Chat Matemático</span>
          </h1>
          <p className="cinema-subtitle">
            Mirá cómo cada figura nace despacio con láser mientras seguís la fórmula de costado.
            Abajo, preguntá cualquier duda exclusivamente de matemática.
          </p>
        </div>
        <div className="preset-row">
          <Pill icon="laser" color="#22d3ee">{SCENE_META[activeScene].shortLabel}</Pill>
          <Pill icon="lock" color="#34d399">Chat solo matemática</Pill>
        </div>
      </div>

      <div className="cinema-scene-strip" role="tablist" aria-label="Elegir creación láser 3D">
        {SCENE_ORDER.map((kind) => (
          <button
            key={kind}
            type="button"
            role="tab"
            aria-selected={activeScene === kind}
            className={`chip cinema-scene-chip ${activeScene === kind ? 'active' : ''}`}
            onClick={() => setActiveScene(kind)}
          >
            {SCENE_META[kind].shortLabel}
          </button>
        ))}
      </div>

      <section className="panel cinema-stage-panel">
        <Math3DScene
          lesson={sceneLesson}
          cinema
          onKindChange={setActiveScene}
          onAskTutor={(prompt) => handleAskFromScene(prompt)}
        />
      </section>

      <div className="cinema-bottom-grid">
        <section ref={chatSectionRef} className="panel cinema-chat-panel">
          <div className="cinema-panel-head">
            <div>
              <span className="eyebrow">Tutor paso a paso</span>
              <h3>Chat exclusivo de Matemática</h3>
            </div>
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

        <aside className="panel cinema-guide-panel">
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
                      <strong style={{ color: '#34d399' }}>
                        {Number.isInteger(calcResult) ? calcResult : Number(calcResult.toFixed(5))}
                      </strong>
                    </div>
                    {calcFraction ? (
                      <div>
                        <span>Fracción exacta:</span>{' '}
                        <strong style={{ color: '#22d3ee' }}>{calcFraction}</strong>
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
                <span className="eyebrow">Ayuda memoria · Siempre a mano</span>
                <h4>Las 3 razones: SOH · CAH · TOA</h4>
                <FormulaCard formula="\operatorname{sen}\alpha = \frac{CO}{H}" label="SOH" />
                <FormulaCard formula="\cos\alpha = \frac{CA}{H}" label="CAH" />
                <FormulaCard formula="\tan\alpha = \frac{CO}{CA}" label="TOA" />
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => handleAskFromScene('¿Cómo diferencio seno, coseno y tangente?')}
                >
                  <Icon name="bulb" size={14} /> Explicarme fácil en el chat
                </button>
              </div>
            ) : (
              <div className="tutor-sohcahtoa">
                <span className="eyebrow">Ayuda memoria · Escena activa</span>
                <h4>{SCENE_META[activeScene].shortLabel}</h4>
                <FormulaCard formula={SCENE_META[activeScene].masterFormula} label="Fórmula guía" />
                <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: 0 }}>{SCENE_META[activeScene].plainSummary}</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => handleAskFromScene(`Explicame esta escena 3D: ${SCENE_META[activeScene].title}`)}
                >
                  <Icon name="bulb" size={14} /> Explicarme esta escena en el chat
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
