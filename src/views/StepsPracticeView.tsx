import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHALLENGE_EXERCISES,
  FOUNDATION_EXERCISES,
  SIMPLE_EXERCISES,
  reviewAnswerWithAI,
  type AIReviewResult,
  type StepExercise,
  type StepSeriesId
} from '../data/stepExercises';
import { useLearning } from '../state/LearningContext';
import { auditLearningProfile, canAdvanceFromSeries, nextExerciseSeries, seriesProgress, seriesUnlocked } from '../lib/exerciseAudit';
import { analyzeAnswerDiff } from '../lib/expressSession';
import {
  formatMathInputAsLatex,
  loadFsrsDeck,
  previewReviewIntervals,
  saveFsrsDeck,
  scheduleReview,
  type FsrsDeck,
  type ReviewGrade
} from '../lib/spacedRepetition';
import KaTeXView from '../components/KaTeXView';
import AiExerciseLab from '../components/labs/AiExerciseLab';
import GuidedAnimationStudio, { type StudioTopic } from '../components/labs/GuidedAnimationStudio';
import Icon from '../components/ui/Icon';
import { Bar, Pill, SectionTitle } from '../components/ui/Primitives';
import RichText, { FormulaCard } from '../components/ui/RichText';
import MemoryAnchorCard from '../components/ui/MemoryAnchorCard';
import { openMathTutor } from '../lib/tutorBridge';
import { burstConfetti } from '../lib/fx';
import { playClick, playLaser } from '../lib/sfx';

const KEYPAD_KEYS = ['7', '8', '9', '/', '4', '5', '6', '-', '1', '2', '3', '.', '0'];

function studioTopicForExercise(topic: string): StudioTopic {
  const t = topic.toLowerCase();
  if (t.includes('trig') || t.includes('seno') || t.includes('coseno') || t.includes('ángulo')) return 'trig';
  if (t.includes('sistema')) return 'systems';
  if (t.includes('inecuac') || t.includes('desigual') || t.includes('interval')) return 'inequalities';
  if (t.includes('distribut') || t.includes('polinom') || t.includes('factor') || t.includes('binom') || t.includes('álgebra')) return 'algebra';
  if (t.includes('ecuac') || t.includes('despej')) return 'equations';
  if (t.includes('fracci') || t.includes('potenc') || t.includes('raíz') || t.includes('raiz') || t.includes('negativ') || t.includes('signo') || t.includes('operac') || t.includes('sumar') || t.includes('restar') || t.includes('multiplic')) return 'operations';
  if (t.includes('lógic') || t.includes('conjunto')) return 'logic';
  return 'operations';
}

export default function StepsPracticeView() {
  const { recordQuestion, pushToast, state, navigate } = useLearning();
  const [practiceMode, setPracticeMode] = useState<'ai' | 'fixed'>('ai');
  const [series, setSeries] = useState<StepSeriesId>('zero');
  const [index, setIndex] = useState(0);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [verdicts, setVerdicts] = useState<Record<string, AIReviewResult>>({});
  const [scanning, setScanning] = useState(false);
  const [helpStage, setHelpStage] = useState<0 | 1 | 2>(0);
  const [focusMode, setFocusMode] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [revealedSteps, setRevealedSteps] = useState(1);
  const [fsrsDeck, setFsrsDeck] = useState<FsrsDeck>(() => loadFsrsDeck());
  const [ratedGrade, setRatedGrade] = useState<Record<string, { grade: ReviewGrade; label: string }>>({});
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const list: StepExercise[] = useMemo(
    () =>
      series === 'zero'
        ? FOUNDATION_EXERCISES
        : series === 'simple'
          ? SIMPLE_EXERCISES
          : CHALLENGE_EXERCISES,
    [series]
  );

  const exercise = list[index] ?? list[0];
  const currentInput = inputs[exercise.id] ?? '';
  const storedStat = state.questionStats[exercise.id];
  const currentReview = verdicts[exercise.id];
  const answerDiff = useMemo(
    () => (currentReview && !currentReview.isCorrect ? analyzeAnswerDiff(exercise, currentInput) : null),
    [currentReview, exercise, currentInput]
  );
  const liveLatexPreview = useMemo(() => formatMathInputAsLatex(currentInput), [currentInput]);
  const fsrsPreview = useMemo(() => previewReviewIntervals(fsrsDeck, exercise.id), [fsrsDeck, exercise.id]);

  const handleFsrsRate = (grade: ReviewGrade) => {
    playClick();
    const { deck, intervalLabel } = scheduleReview(fsrsDeck, exercise.id, grade);
    setFsrsDeck(deck);
    saveFsrsDeck(deck);
    setRatedGrade((prev) => ({ ...prev, [exercise.id]: { grade, label: intervalLabel } }));
    pushToast({
      title: `Repaso programado en ${intervalLabel}`,
      detail: 'FSRS ajustó la próxima fecha óptima para este ejercicio.',
      tone: 'info'
    });
  };

  const savedSeriesProgress = useMemo(() => seriesProgress(series, state.questionStats), [series, state.questionStats]);
  const solvedCount = savedSeriesProgress.solved;
  const attemptedCount = useMemo(
    () => list.filter((ex) => (state.questionStats[ex.id]?.attempts ?? 0) > 0).length,
    [list, state.questionStats]
  );
  const audit = useMemo(() => auditLearningProfile(state.questionStats), [state.questionStats]);
  const nextSeries = nextExerciseSeries(series);
  const canAdvance = canAdvanceFromSeries(series, state.questionStats);
  const isSeriesComplete = attemptedCount === list.length;
  const seriesLabel = (id: StepSeriesId) => id === 'zero' ? 'Nivel 0' : id === 'simple' ? 'Nivel 1' : 'Nivel 2';

  useEffect(() => {
    setHelpStage(0);
    setScanning(false);
    setRevealedSteps(1);
    setShowAnimation(false);
    const id = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 40);
    return () => window.clearTimeout(id);
  }, [exercise.id, series]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  const switchSeries = (nextSeries: StepSeriesId) => {
    if (nextSeries === series) return;
    if (!seriesUnlocked(series, state.questionStats) || !seriesUnlocked(nextSeries, state.questionStats)) {
      pushToast({
        title: 'Completá primero esta etapa',
        detail: 'Para pasar de nivel necesitás resolver al menos 8 de los 10 ejercicios.',
        tone: 'warning'
      });
      return;
    }
    playClick();
    setSeries(nextSeries);
    setIndex(0);
  };

  const setAnswerText = (val: string) => {
    setInputs((prev) => ({ ...prev, [exercise.id]: val }));
    setVerdicts((prev) => {
      if (!prev[exercise.id]) return prev;
      const next = { ...prev };
      delete next[exercise.id];
      return next;
    });
  };

  const appendKey = (key: string) => {
    playClick();
    setAnswerText(currentInput + key);
    inputRef.current?.focus();
  };

  const backspaceKey = () => {
    playClick();
    setAnswerText(currentInput.slice(0, -1));
    inputRef.current?.focus();
  };

  const goNext = () => {
    if (index < list.length - 1) {
      if (!currentReview) {
        pushToast({ title: 'Auditoría pendiente', detail: 'Revisá tu respuesta antes de pasar al próximo ejercicio.', tone: 'warning' });
        return;
      }
      playClick();
      setIndex((i) => i + 1);
    } else if (index === list.length - 1 && !seriesProgress(series, state.questionStats).unlocked) {
      pushToast({ title: 'Primero completá esta etapa', detail: 'Auditar los 10 ejercicios habilita el siguiente nivel.', tone: 'warning' });
    }
  };

  const goPrev = () => {
    if (index > 0) {
      playClick();
      setIndex((i) => i - 1);
    }
  };

  const runAnswerAudit = () => {
    if (scanning) return;
    if (!currentInput.trim()) {
      pushToast({
        title: 'Escribí tu respuesta',
        detail: 'Usá el teclado o la botonera numérica para ingresar un resultado.',
        tone: 'warning'
      });
      inputRef.current?.focus();
      return;
    }

    playLaser();
    setScanning(true);
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);

    scanTimerRef.current = window.setTimeout(() => {
      const result = reviewAnswerWithAI(exercise, currentInput);
      const previousCorrect = state.questionStats[exercise.id]?.correct ?? 0;
      const isNewAuditedAnswer = verdicts[exercise.id]?.normalizedInput !== result.normalizedInput;
      setVerdicts((prev) => ({ ...prev, [exercise.id]: result }));
      if (!result.isCorrect) {
        setHelpStage((prev) => (prev === 0 ? 1 : prev));
      }
      setScanning(false);
      if (isNewAuditedAnswer) {
        recordQuestion(
          {
            id: exercise.id,
            prompt: exercise.prompt,
            options: [exercise.canonicalAnswer, '0', '1', '-1'],
            correct: 0,
            explanation: result.diagnosis,
            difficulty: series === 'simple' ? 1 : 2
          },
          result.isCorrect,
          result.isCorrect && previousCorrect === 0 ? exercise.xp : 0
        );
      }

      if (result.isCorrect && previousCorrect === 0) {
        const nextSolved = list.filter(
          (ex) => ex.id === exercise.id || (state.questionStats[ex.id]?.correct ?? 0) > 0
        ).length;
        if (nextSolved === list.length) {
          burstConfetti();
          pushToast({
            title: `Etapa ${seriesLabel(series)} completada`,
            detail: 'Resolviste todos los ejercicios. Revisá tu auditoría y avanzá cuando estés listo.',
            tone: 'success'
          });
        }
      }
    }, 340);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (currentReview?.isCorrect && index < list.length - 1) {
        goNext();
      } else {
        runAnswerAudit();
      }
    }
  };

  const resetSeries = () => {
    playLaser();
    setInputs((prev) => {
      const next = { ...prev };
      for (const ex of list) delete next[ex.id];
      return next;
    });
    setVerdicts((prev) => {
      const next = { ...prev };
      for (const ex of list) delete next[ex.id];
      return next;
    });
    setIndex(0);
  };

  return (
    <div className={`view steps-view ${focusMode && practiceMode === 'fixed' ? 'is-focus-mode' : ''}`}>
      <div className="practice-mode-switch" role="tablist" aria-label="Modo de práctica">
        <button
          type="button"
          role="tab"
          aria-selected={practiceMode === 'ai'}
          className={`practice-mode-btn ${practiceMode === 'ai' ? 'active' : ''}`}
          onClick={() => {
            playClick();
            setPracticeMode('ai');
          }}
        >
          <strong>Ejercitar con IA</strong>
          <small>Crea ejercicios del cuadernillo, resolvés con Tab y audita cada paso</small>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={practiceMode === 'fixed'}
          className={`practice-mode-btn ${practiceMode === 'fixed' ? 'active' : ''}`}
          onClick={() => {
            playClick();
            setPracticeMode('fixed');
          }}
        >
          <strong>Práctica fija Nivel 0→2</strong>
          <small>30 ejercicios guiados con repaso espaciado FSRS</small>
        </button>
      </div>

      {practiceMode === 'ai' ? (
        <section className="panel ai-ex-wide-shell">
          <div className="ai-ex-wide-intro">
            <div className="eyebrow">Entrenamiento rápido · Ingreso 2027</div>
            <h1>
              Ejercitar <span className="gradient-text">con IA</span>
            </h1>
            <p>
              Elegí un tema en el orden del cuadernillo. La IA inventa ejercicios nuevos, resolvés paso a paso con{' '}
              <kbd>Tab</kbd> y <kbd>Enter</kbd>, y la IA audita tu procedimiento para mostrarte exactamente qué corregir.
            </p>
          </div>
          <AiExerciseLab
            topicKey="sets3d"
            allowTopicPick
            onAskTutor={(prompt) =>
              openMathTutor({
                tab: 'tutor',
                prompt,
                context: { lessonTitle: 'Ejercitar con IA' }
              })
            }
          />
        </section>
      ) : (
        <>
      {!focusMode ? (
        <section className="panel steps-hero">
        <div className="steps-hero-copy">
          <div className="eyebrow">Práctica guiada · Nivel 0 a Nivel 2</div>
          <h1>
            Aprendé haciendo <span className="gradient-text">paso a paso</span>
          </h1>
          <p>
            Intentá resolver primero por tu cuenta. El corrector verifica equivalencias (fracciones, decimales y
            despejes) y detecta errores clásicos al instante sin salir de tu navegador.
          </p>
        </div>

        <div className="steps-series-tabs">
          <button
            type="button"
            className={`series-tab ${series === 'zero' ? 'active' : ''}`}
            onClick={() => switchSeries('zero')}
          >
            <Icon name="orbit" size={16} />
            <div>
              <strong>Nivel 0 · Desde Cero</strong>
              <small>10 ejercicios sin base previa</small>
            </div>
          </button>
          <button
            type="button"
            className={`series-tab ${series === 'simple' ? 'active' : ''} ${!seriesUnlocked('zero', state.questionStats) ? 'locked' : ''}`}
            onClick={() => switchSeries('simple')}
            aria-disabled={!seriesUnlocked('zero', state.questionStats)}
          >
            <Icon name="bolt" size={16} />
            <div>
              <strong>Nivel 1 · Básico</strong>
              <small>{seriesProgress('simple', state.questionStats).solved}/10 resueltos · 8 desbloquean</small>
            </div>
          </button>
          <button
            type="button"
            className={`series-tab ${series === 'challenge' ? 'active' : ''} ${!seriesUnlocked('simple', state.questionStats) ? 'locked' : ''}`}
            onClick={() => switchSeries('challenge')}
            aria-disabled={!seriesUnlocked('simple', state.questionStats)}
          >
            <Icon name="brain" size={16} />
            <div>
              <strong>Nivel 2 · Desafío</strong>
              <small>{seriesProgress('challenge', state.questionStats).solved}/10 resueltos · 8 desbloquean</small>
            </div>
          </button>
        </div>
      </section>
      ) : null}

      <section className="panel steps-progress-panel">
        <div className="steps-progress-head">
          <span>
            Ejercicio <strong>{index + 1}</strong> de {list.length} ·{' '}
            <em style={{ color: '#34d399' }}>{solvedCount}/10 resueltos</em>
            {nextSeries ? <small className="series-unlock-hint"> · {canAdvance ? 'Siguiente nivel disponible' : `Resolvé ${Math.max(0, 8 - solvedCount)} más para avanzar`}</small> : null}
          </span>
          <div className="preset-row">
            <Pill icon="bolt" color="#fde047">+{exercise.xp} XP</Pill>
            <button
              type="button"
              className={`chip ${focusMode ? 'active' : ''}`}
              onClick={() => {
                playClick();
                setFocusMode((v) => !v);
              }}
              aria-pressed={focusMode}
              title="Ocultar encabezados para concentrarte en el ejercicio"
            >
              <Icon name="target" size={13} /> {focusMode ? 'Salir de enfoque' : 'Modo enfoque'}
            </button>
            <button type="button" className="chip" onClick={resetSeries} title="Reiniciar serie">
              <Icon name="refresh" size={13} /> Reiniciar
            </button>
          </div>
        </div>
        <Bar value={(solvedCount / list.length) * 100} color="#34d399" height={6} />
        <div className="steps-dots" role="tablist" aria-label="Selector de ejercicios">
          {list.map((ex, i) => {
            const stat = state.questionStats[ex.id];
            const cls = stat?.correct ? 'ok' : stat?.attempts ? 'err' : '';
            return (
              <button
                key={ex.id}
                type="button"
                disabled={i > index && !currentReview}
                className={`step-dot ${i === index ? 'current' : ''} ${cls}`}
                onClick={() => {
                  if (i > index && (state.questionStats[exercise.id]?.attempts ?? 0) === 0) {
                    pushToast({ title: 'Resolvé este ejercicio antes de seguir', detail: 'La ruta se recorre en orden para construir las bases paso a paso.', tone: 'warning' });
                    return;
                  }
                  setIndex(i);
                }}
                title={`Ejercicio ${i + 1}: ${ex.topic}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        {isSeriesComplete ? (
          <div className="exercise-audit-inline">
            <strong>Resumen de tu recorrido</strong>
            <span>Fortalezas: {audit.strengths.length ? audit.strengths.join(', ') : 'aún sin datos suficientes'}.</span>
            <span>Para reforzar: {audit.weaknesses.length ? audit.weaknesses.join(', ') : 'sin debilidades concluyentes'}.</span>
            <span>
              En el historial: {audit.correct} {audit.correct === 1 ? 'acierto' : 'aciertos'} · {audit.incorrect}{' '}
              {audit.incorrect === 1 ? 'error' : 'errores'} · {audit.coveredTopics} temas practicados
            </span>
            {nextSeries ? <button type="button" className="btn btn-primary btn-sm" disabled={!canAdvance} onClick={() => switchSeries(nextSeries)}>{canAdvance ? `Avanzar a ${seriesLabel(nextSeries)}` : 'Resolvé 8 de 10 para avanzar'} <Icon name="arrow" size={14} /></button> : null}
          </div>
        ) : null}
      </section>

      <div className="steps-workspace">
        <section className="panel steps-card">
          <div className="steps-card-top">
            <div className="preset-row">
              <Pill color={series === 'zero' ? '#22d3ee' : series === 'simple' ? '#34d399' : '#a78bfa'}>
                {series === 'zero'
                  ? 'Nivel 0 · Desde Cero'
                  : series === 'simple'
                    ? 'Nivel 1 · Básico'
                    : 'Nivel 2 · Desafío'}
              </Pill>
              <Pill color="#22d3ee">{exercise.topic}</Pill>
            </div>
            <span className="steps-kbd-hint">Presioná <kbd>Enter</kbd> para verificar o avanzar</span>
          </div>

          <h2 className="steps-prompt">
            <RichText text={exercise.prompt} />
          </h2>

          <div className={`steps-input-wrap ${scanning ? 'scanning' : ''} ${currentReview ? currentReview.tone : ''}`}>
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              className="steps-input"
              value={currentInput}
              onChange={(e) => setAnswerText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={exercise.placeholder}
              aria-label="Escribí tu respuesta matemática"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={runAnswerAudit}
              disabled={scanning}
            >
              <Icon name="spark" size={16} />
              {scanning ? 'Verificando...' : 'Verificar respuesta'}
            </button>
            {scanning ? <div className="ai-scan-beam" aria-hidden="true" /> : null}
          </div>

          {liveLatexPreview ? (
            <div className="math-live-preview" aria-live="polite">
              <span>Notación en vivo:</span>
              <KaTeXView math={liveLatexPreview} />
            </div>
          ) : null}

          <div className="steps-help-controls">
            <button
              type="button"
              className={`chip ${helpStage >= 1 ? 'active' : ''}`}
              onClick={() => {
                playClick();
                setHelpStage((prev) => (prev === 0 ? 1 : 0));
              }}
              aria-expanded={helpStage >= 1}
            >
              <Icon name="bulb" size={14} />
              {helpStage >= 1 ? 'Ocultar ayuda' : 'Pista conceptual'}
            </button>
            {helpStage === 1 ? (
              <button
                type="button"
                className="chip"
                onClick={() => {
                  playClick();
                  setHelpStage(2);
                }}
              >
                <Icon name="book" size={14} /> Ver ejemplo paso a paso
              </button>
            ) : null}
            <button
              type="button"
              className={`chip ${showAnimation ? 'active' : ''}`}
              onClick={() => {
                playClick();
                setShowAnimation((prev) => !prev);
              }}
              aria-expanded={showAnimation}
            >
              <Icon name="play" size={14} />
              {showAnimation ? 'Ocultar animación (10s)' : 'Ver animación visual (10s)'}
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                playClick();
                openMathTutor({
                  tab: 'tutor',
                  prompt: `Dame una pista fácil sobre "${exercise.topic}" sin darme la respuesta`,
                  context: { lessonTitle: exercise.topic }
                });
              }}
            >
              <Icon name="brain" size={14} />
              Consultar al Tutor (sin spoiler)
            </button>
          </div>

          {helpStage >= 1 ? (
            <div className="steps-guide-box step-reveal">
              <div className="steps-guide-head">
                <Icon name="bulb" size={14} />
                <strong>Pista conceptual</strong>
              </div>
              <p>{exercise.hint}</p>
              {helpStage >= 2 ? (
                <>
                  <div className="steps-guide-head" style={{ marginTop: 10 }}>
                    <Icon name="book" size={14} />
                    <strong>Cómo resolverlo (ejemplo similar)</strong>
                  </div>
                  <p>{exercise.guide}</p>
                  <div className="steps-mini-example">{exercise.miniExample}</div>
                </>
              ) : null}
            </div>
          ) : null}

          <div className="math-keypad" aria-label="Teclado numérico rápido">
            {KEYPAD_KEYS.map((k) => (
              <button key={k} type="button" className="keypad-btn" onClick={() => appendKey(k)}>
                {k}
              </button>
            ))}
            <button type="button" className="keypad-btn wide" onClick={backspaceKey}>
              ⌫ Borrar
            </button>
            <button
              type="button"
              className="keypad-btn wide"
              onClick={() => {
                setHelpStage((prev) => (prev < 2 ? ((prev + 1) as 1 | 2) : 0));
                playClick();
              }}
            >
              <Icon name="bulb" size={14} /> {helpStage === 0 ? 'Pista' : helpStage === 1 ? 'Ejemplo' : 'Ocultar'}
            </button>
          </div>

          <div className="steps-nav-row">
            <button type="button" className="btn btn-ghost" onClick={goPrev} disabled={index === 0}>
              ← Anterior
            </button>
            <span className="steps-counter">
              {attemptedCount}/10 intentados
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={goNext}
              disabled={index >= list.length - 1}
            >
              Siguiente →
            </button>
          </div>
        </section>

        <section className="panel ai-review-panel">
          <SectionTitle
            eyebrow="Tutor local"
            title="Diagnóstico paso a paso"
            description="Verifica equivalencias y te explica el porqué de cada paso sin adivinar."
          />

          {scanning ? (
            <div className="ai-loading-box">
              <div className="ai-pulse-orb" />
              <p>Verificando tu respuesta y los pasos...</p>
            </div>
          ) : currentReview ? (
            <div key={`${exercise.id}-${currentReview.normalizedInput}`} className={`ai-verdict-card ${currentReview.tone}`}>
              <div className="ai-verdict-head">
                <span className="ai-verdict-badge">
                  <Icon name={currentReview.isCorrect ? 'check' : 'brain'} size={16} />
                  {currentReview.headline}
                </span>
                {currentReview.isCorrect ? (
                  <Pill icon="bolt" color="#fde047">+{exercise.xp} XP</Pill>
                ) : null}
              </div>
              <p className="ai-verdict-body">{currentReview.diagnosis}</p>

              {answerDiff ? (
                <div className={`ai-diff-strip kind-${answerDiff.kind}`}>
                  <div className="ai-diff-top">
                    <span className="ai-diff-badge">{answerDiff.badge}</span>
                    {answerDiff.deltaText ? <span className="ai-diff-delta">{answerDiff.deltaText}</span> : null}
                  </div>
                  <div className="ai-diff-compare">
                    <div className="ai-diff-box user">
                      <small>Tu respuesta</small>
                      <strong>{answerDiff.userDisplay}</strong>
                    </div>
                    <span className="ai-diff-arrow" aria-hidden="true">→</span>
                    <div className="ai-diff-box expected">
                      <small>Esperado</small>
                      <strong>{answerDiff.expectedDisplay}</strong>
                    </div>
                  </div>
                  <p className="ai-diff-detail">{answerDiff.detail}</p>
                  <button
                    type="button"
                    className="chip ai-diff-lab-btn"
                    onClick={() => {
                      playClick();
                      navigate('lab');
                    }}
                  >
                    <Icon name="flask" size={13} /> Ver intuición en Laboratorio
                  </button>
                </div>
              ) : null}

              <div className="ai-steps-list">
                {exercise.steps.slice(0, revealedSteps).map((st, idx) => {
                  const isFinal = idx === exercise.steps.length - 1;
                  return (
                    <article
                      key={st.title}
                      className={`ai-step-item ${isFinal ? 'is-final' : ''}`}
                    >
                      <div className="ai-step-num">{idx + 1}</div>
                      <div className="ai-step-copy">
                        <strong>{st.title}</strong>
                        <p>{st.detail}</p>
                        {st.latex ? <FormulaCard formula={st.latex} /> : null}
                      </div>
                    </article>
                  );
                })}
                {revealedSteps < exercise.steps.length ? (
                  <div className="faded-reveal-row">
                    <button
                      type="button"
                      className="chip active"
                      onClick={() => {
                        playClick();
                        setRevealedSteps((prev) => Math.min(exercise.steps.length, prev + 1));
                      }}
                    >
                      Revelar paso {revealedSteps + 1} de {exercise.steps.length}
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        playClick();
                        setRevealedSteps(exercise.steps.length);
                      }}
                    >
                      Ver todos los pasos
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="fsrs-rating-bar">
                <div className="fsrs-rating-head">
                  <span>¿Qué tan fácil te resultó? (Repaso espaciado FSRS)</span>
                  {ratedGrade[exercise.id] ? (
                    <em className="fsrs-scheduled-tag">Próximo repaso: {ratedGrade[exercise.id].label}</em>
                  ) : null}
                </div>
                <div className="fsrs-rating-buttons">
                  {(
                    [
                      { id: 'again', label: 'Otra vez' },
                      { id: 'hard', label: 'Difícil' },
                      { id: 'good', label: 'Bien' },
                      { id: 'easy', label: 'Fácil' }
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`fsrs-rate-btn tone-${item.id} ${ratedGrade[exercise.id]?.grade === item.id ? 'selected' : ''}`}
                      onClick={() => handleFsrsRate(item.id)}
                    >
                      <strong>{item.label}</strong>
                      <small>{fsrsPreview[item.id]}</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="ai-idle-box">
              <Icon name="brain" size={28} />
              <strong>Listo para verificar</strong>
              <p>
                Probá resolverlo primero y presioná <kbd>Enter</kbd>. Si te trabás, tocá{' '}
                <strong>Pista conceptual</strong> para destrabar el razonamiento sin ver la respuesta.
              </p>
            </div>
          )}
        </section>
      </div>

      {showAnimation ? (
        <section className="panel step-reveal">
          <SectionTitle
            eyebrow="Abstracción visual · Ciclo de 10s"
            title={`Animación guiada para: ${exercise.topic}`}
            description="Mirá la animación paso a paso para fijar la intuición geométrica y volvé arriba a responder."
            right={
              <button
                type="button"
                className="chip"
                onClick={() => {
                  playClick();
                  setShowAnimation(false);
                }}
              >
                Cerrar
              </button>
            }
          />
          <GuidedAnimationStudio initialTopic={studioTopicForExercise(exercise.topic)} />
        </section>
      ) : null}

      <MemoryAnchorCard key={exercise.topic} worldOrTopic={exercise.topic} compact />
        </>
      )}
    </div>
  );
}
