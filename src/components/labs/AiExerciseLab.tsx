import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KaTeXInline } from '../KaTeXView';
import {
  DIFFICULTY_META,
  EXERCISE_TOPIC_ORDER,
  TOPIC_EXERCISE_BLUEPRINTS,
  insertSymbolAtCursor,
  loadAiExerciseStats,
  recordAttemptStats,
  sanitizeAiLatex,
  saveAiExerciseStats,
  type AiExerciseSessionStats,
  type ExerciseAuditResult,
  type ExerciseDifficulty,
  type GeneratedExercise
} from '../../lib/aiExercise';
import { formatMathInputAsLatex } from '../../lib/spacedRepetition';
import { useLearning, xpForAiVerdict } from '../../state/LearningContext';
import type { Scene3DKind } from './scene3dConfig';

interface AiExerciseLabProps {
  topicKey: Scene3DKind;
  allowTopicPick?: boolean;
  onTopicChange?: (next: Scene3DKind) => void;
  onAskTutor?: (prompt: string) => void;
  compact?: boolean;
}

interface HandwritingPhoto {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataBase64: string;
  previewUrl: string;
  fileName: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_DIMENSION = 1280;
const JPEG_QUALITY = 0.82;

function compressHandwritingImage(file: File): Promise<HandwritingPhoto> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      reject(new Error('Formato no soportado. Subí una foto JPG, PNG o WebP.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;
        if (!naturalWidth || !naturalHeight) {
          reject(new Error('No pudimos leer las dimensiones de la imagen.'));
          return;
        }

        const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(naturalWidth, naturalHeight));
        const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen en el navegador.'));
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        const commaIdx = dataUrl.indexOf(',');
        const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        if (dataBase64.length < 32) {
          reject(new Error('La imagen procesada resultó vacía. Probá con otra foto.'));
          return;
        }
        if (dataBase64.length > 3_400_000) {
          reject(new Error('La foto sigue siendo demasiado pesada. Intentá acercar más el cuaderno.'));
          return;
        }

        resolve({
          mimeType: 'image/jpeg',
          dataBase64,
          previewUrl: dataUrl,
          fileName: file.name || 'cuaderno.jpg'
        });
      } catch {
        reject(new Error('Ocurrió un error al comprimir la foto del cuaderno.'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No pudimos abrir esa imagen. Verificá que sea un archivo válido.'));
    };

    img.src = objectUrl;
  });
}

export default function AiExerciseLab({
  topicKey,
  allowTopicPick = false,
  onTopicChange,
  onAskTutor,
  compact = false
}: AiExerciseLabProps) {
  const { recordAiExerciseAttempt } = useLearning();
  const [selectedTopic, setSelectedTopic] = useState<Scene3DKind>(topicKey);
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('facil');
  const [exercise, setExercise] = useState<GeneratedExercise | null>(null);
  const [userSteps, setUserSteps] = useState<string[]>([]);
  const [finalAnswer, setFinalAnswer] = useState('');
  const [audit, setAudit] = useState<ExerciseAuditResult | null>(null);
  const [lastAwardedXp, setLastAwardedXp] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [activeField, setActiveField] = useState<number>(0); // 0..steps.length-1, steps.length = final
  const [recentStatements, setRecentStatements] = useState<string[]>([]);
  const [stats, setStats] = useState<AiExerciseSessionStats>(() => loadAiExerciseStats());
  const [handwritingPhoto, setHandwritingPhoto] = useState<HandwritingPhoto | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [sessionTarget, setSessionTarget] = useState<10 | 25 | 50 | 100>(25);
  const [sessionDone, setSessionDone] = useState(0);
  const [topicCorrectStreak, setTopicCorrectStreak] = useState(0);
  const [workbookOrder, setWorkbookOrder] = useState(true);
  const [retryQueue, setRetryQueue] = useState<GeneratedExercise[]>([]);

  const fieldRefs = useRef<Array<HTMLInputElement | null>>([]);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const currentTopic = allowTopicPick ? selectedTopic : topicKey;
  const blueprint = TOPIC_EXERCISE_BLUEPRINTS[currentTopic];

  useEffect(() => {
    setSelectedTopic(topicKey);
  }, [topicKey]);

  const generateExercise = useCallback(
    async (targetTopic: Scene3DKind = currentTopic, targetDiff: ExerciseDifficulty = difficulty) => {
      setGenerating(true);
      setErrorMsg(null);
      setAudit(null);
      setLastAwardedXp(null);
      setOpenHints({});
      try {
        const res = await fetch('/api/exercise/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicKey: targetTopic,
            difficulty: targetDiff,
            avoidStatements: recentStatements.slice(-5)
          })
        });
        const data = (await res.json().catch(() => ({}))) as {
          exercise?: GeneratedExercise;
          message?: string;
        };
        if (!res.ok || !data.exercise) {
          setErrorMsg(data.message ?? 'No pudimos crear el ejercicio ahora. Probá de nuevo.');
          return;
        }
        setExercise(data.exercise);
        setUserSteps(data.exercise.steps.map(() => ''));
        setFinalAnswer('');
        setHandwritingPhoto(null);
        if (photoInputRef.current) photoInputRef.current.value = '';
        setActiveField(0);
        setRecentStatements((prev) => [...prev.slice(-4), data.exercise!.statement]);
        window.setTimeout(() => {
          fieldRefs.current[0]?.focus({ preventScroll: false });
        }, 60);
      } catch {
        setErrorMsg('No hubo conexión con el servidor de IA. Intentá nuevamente.');
      } finally {
        setGenerating(false);
      }
    },
    [currentTopic, difficulty, recentStatements]
  );

  // Auto-reset exercise when active topic changes (keep previous topic clean)
  useEffect(() => {
    setExercise(null);
    setAudit(null);
    setLastAwardedXp(null);
    setErrorMsg(null);
    setUserSteps([]);
    setFinalAnswer('');
    setHandwritingPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
    setOpenHints({});
  }, [currentTopic]);

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProcessingPhoto(true);
    setErrorMsg(null);
    try {
      const processed = await compressHandwritingImage(file);
      setHandwritingPhoto(processed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No pudimos cargar la foto del cuaderno.');
      setHandwritingPhoto(null);
      if (photoInputRef.current) photoInputRef.current.value = '';
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleClearPhoto = () => {
    setHandwritingPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleAudit = useCallback(async () => {
    if (!exercise || auditing) return;
    if (!handwritingPhoto && !finalAnswer.trim() && userSteps.every((s) => !s.trim())) {
      setErrorMsg('Escribí al menos un paso, tu respuesta final o subí una foto de tu cuaderno antes de auditar.');
      fieldRefs.current[0]?.focus();
      return;
    }

    setAuditing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/exercise/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseId: exercise.id,
          topicKey: exercise.topicKey,
          exercise: {
            statement: exercise.statement,
            formulaLatex: exercise.formulaLatex,
            steps: exercise.steps.map((s) => ({ label: s.label }))
          },
          userSteps,
          finalAnswer,
          ...(handwritingPhoto
            ? {
                handwritingImage: {
                  mimeType: handwritingPhoto.mimeType,
                  dataBase64: handwritingPhoto.dataBase64
                }
              }
            : {})
        })
      });
      const data = (await res.json().catch(() => ({}))) as {
        audit?: ExerciseAuditResult;
        message?: string;
      };
      if (!res.ok || !data.audit) {
        setErrorMsg(data.message ?? 'No pudimos auditar tu respuesta ahora. Probá de nuevo.');
        return;
      }
      setAudit(data.audit);
      const awardedXp = recordAiExerciseAttempt({
        topicKey: exercise.topicKey,
        topicTitle: blueprint.label,
        verdict: data.audit.verdict,
        score: data.audit.score,
        exerciseId: exercise.id,
        statement: exercise.statement,
        solutionLatex: data.audit.solutionLatex
      });
      setLastAwardedXp(awardedXp);
      setStats((prev) => {
        const next = recordAttemptStats(prev, data.audit!);
        saveAiExerciseStats(next);
        return next;
      });
      setSessionDone((n) => n + 1);
      const passed = data.audit.verdict === 'correcto' || data.audit.score >= 85;
      if (passed) {
        setTopicCorrectStreak((s) => s + 1);
        setRetryQueue((q) => q.filter((item) => item.id !== exercise.id));
      } else {
        setTopicCorrectStreak(0);
        setRetryQueue((q) =>
          q.some((item) => item.id === exercise.id) ? q : [...q.slice(-14), exercise]
        );
      }
      window.setTimeout(() => {
        nextBtnRef.current?.focus({ preventScroll: false });
      }, 80);
    } catch {
      setErrorMsg('Error de red al auditar. Revisá tu conexión e intentá otra vez.');
    } finally {
      setAuditing(false);
    }
  }, [exercise, auditing, finalAnswer, userSteps, handwritingPhoto, blueprint.label, recordAiExerciseAttempt]);

  const stepWorkbookTopic = useCallback(
    (delta: 1 | -1) => {
      if (!allowTopicPick) return;
      const idx = EXERCISE_TOPIC_ORDER.indexOf(currentTopic);
      const nextIdx = (idx + delta + EXERCISE_TOPIC_ORDER.length) % EXERCISE_TOPIC_ORDER.length;
      const nextTopic = EXERCISE_TOPIC_ORDER[nextIdx];
      setSelectedTopic(nextTopic);
      setTopicCorrectStreak(0);
      onTopicChange?.(nextTopic);
    },
    [allowTopicPick, currentTopic, onTopicChange]
  );

  const loadRetryExercise = useCallback(() => {
    if (retryQueue.length === 0) return;
    const [nextRetry, ...rest] = retryQueue;
    setRetryQueue(rest);
    setExercise(nextRetry);
    setUserSteps(nextRetry.steps.map(() => ''));
    setFinalAnswer('');
    setAudit(null);
    setLastAwardedXp(null);
    setErrorMsg(null);
    setOpenHints({});
    setActiveField(0);
    window.setTimeout(() => {
      fieldRefs.current[0]?.focus({ preventScroll: false });
    }, 50);
  }, [retryQueue]);

  // Global keyboard shortcuts inside this view (Enter tras auditar -> siguiente, Alt+N nuevo, Alt+H pista, Alt+K no sé, Alt+←/→ tema)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        if (!generating) void generateExercise();
      } else if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        if (exercise && activeField >= 0 && activeField < exercise.steps.length) {
          e.preventDefault();
          setOpenHints((prev) => ({ ...prev, [activeField]: !prev[activeField] }));
        }
      } else if (e.altKey && (e.key === 'k' || e.key === 'K')) {
        if (exercise && activeField >= 0 && activeField < exercise.steps.length) {
          e.preventDefault();
          setUserSteps((prev) => prev.map((v, i) => (i === activeField ? 'no sé' : v)));
          setOpenHints((prev) => ({ ...prev, [activeField]: true }));
        }
      } else if (e.altKey && e.key === 'ArrowRight' && allowTopicPick) {
        e.preventDefault();
        stepWorkbookTopic(1);
      } else if (e.altKey && e.key === 'ArrowLeft' && allowTopicPick) {
        e.preventDefault();
        stepWorkbookTopic(-1);
      } else if (
        e.key === 'Enter' &&
        audit &&
        !generating &&
        !auditing &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        void generateExercise();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, activeField, generating, auditing, audit, allowTopicPick, generateExercise, stepWorkbookTopic]);

  const handleFieldKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
    if (!exercise) return;
    const finalIdx = exercise.steps.length;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleAudit();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (idx < finalIdx) {
        fieldRefs.current[idx + 1]?.focus();
      } else {
        void handleAudit();
      }
    }
  };

  const insertSymbol = (sym: string) => {
    if (!exercise) return;
    const finalIdx = exercise.steps.length;
    const targetIdx = Math.max(0, Math.min(finalIdx, activeField));
    const el = fieldRefs.current[targetIdx];
    const start = el?.selectionStart ?? null;
    const end = el?.selectionEnd ?? null;

    if (targetIdx < finalIdx) {
      const current = userSteps[targetIdx] ?? '';
      const { nextValue, nextCursor } = insertSymbolAtCursor(current, sym, start, end);
      setUserSteps((prev) => prev.map((v, i) => (i === targetIdx ? nextValue : v)));
      window.setTimeout(() => {
        el?.focus();
        el?.setSelectionRange(nextCursor, nextCursor);
      }, 0);
    } else {
      const { nextValue, nextCursor } = insertSymbolAtCursor(finalAnswer, sym, start, end);
      setFinalAnswer(nextValue);
      window.setTimeout(() => {
        el?.focus();
        el?.setSelectionRange(nextCursor, nextCursor);
      }, 0);
    }
  };

  const activeValue = useMemo(() => {
    if (!exercise) return '';
    return activeField < exercise.steps.length ? userSteps[activeField] ?? '' : finalAnswer;
  }, [exercise, activeField, userSteps, finalAnswer]);

  const activeLatexPreview = useMemo(() => {
    const trimmed = activeValue.trim();
    if (!trimmed) return '';
    const normalized = trimmed
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[.!?…]+$/g, '')
      .trim();
    if (!normalized) return '';
    if (/^(no\s+se|nose|ni\s+idea|no\s+entiendo|ayuda|\?)$/i.test(normalized)) return '';
    return formatMathInputAsLatex(trimmed) ?? '';
  }, [activeValue]);

  const markStepUnknown = (idx: number) => {
    setUserSteps((prev) => prev.map((v, i) => (i === idx ? 'no sé' : v)));
    setOpenHints((prev) => ({ ...prev, [idx]: true }));
    if (exercise && idx < exercise.steps.length) {
      fieldRefs.current[idx + 1]?.focus();
    }
  };

  const feedbackForStep = (idx: number) =>
    audit?.stepFeedback.find((f) => f.stepIndex === idx) ?? null;

  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const sessionPercent = Math.min(100, Math.round((sessionDone / sessionTarget) * 100));
  const topicIdx = EXERCISE_TOPIC_ORDER.indexOf(currentTopic);
  const nextTopicKey =
    topicIdx >= 0 && topicIdx < EXERCISE_TOPIC_ORDER.length - 1
      ? EXERCISE_TOPIC_ORDER[topicIdx + 1]
      : null;

  return (
    <div className={`ai-ex-root ${compact ? 'is-compact' : 'is-wide'}`}>
      <div className="ai-ex-head">
        <div className="ai-ex-topic-meta">
          <span className="ai-ex-pages">
            Cuadernillo {topicIdx + 1}/{EXERCISE_TOPIC_ORDER.length} · {blueprint.pages}
          </span>
          {!allowTopicPick ? <strong>{blueprint.label}</strong> : null}
        </div>
        {stats.total > 0 ? (
          <div className="ai-ex-stats" aria-label="Resumen de práctica">
            <span>{stats.total} hechos</span>
            <span>{accuracy}%</span>
            {stats.streak >= 2 ? <span className="ai-ex-streak">🔥 {stats.streak}</span> : null}
          </div>
        ) : null}
      </div>

      {/* Barra de sesión rápida en PC (10 / 25 / 50 / 100) + orden del cuadernillo */}
      <div className="ai-ex-sprint-bar">
        <div className="ai-ex-sprint-left">
          <span className="ai-ex-sprint-count">
            Sesión: <strong>{sessionDone}/{sessionTarget}</strong>
          </span>
          <div className="ai-ex-sprint-track" aria-hidden="true">
            <span style={{ width: `${sessionPercent}%` }} />
          </div>
          <div className="ai-ex-target-group" role="group" aria-label="Meta de ejercicios">
            {([10, 25, 50, 100] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`ai-ex-target-btn ${sessionTarget === t ? 'active' : ''}`}
                onClick={() => setSessionTarget(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="ai-ex-sprint-right">
          {retryQueue.length > 0 ? (
            <button
              type="button"
              className="ai-ex-retry-btn"
              onClick={loadRetryExercise}
              title="Volver a resolver ejercicios donde tuviste dudas o errores"
            >
              Repasar errores ({retryQueue.length})
            </button>
          ) : null}
          {allowTopicPick ? (
            <button
              type="button"
              className={`ai-ex-order-btn ${workbookOrder ? 'active' : ''}`}
              onClick={() => setWorkbookOrder((v) => !v)}
              title="Sugiere avanzar al próximo tema del cuadernillo cada 3 aciertos seguidos"
            >
              {workbookOrder ? 'Orden cuadernillo: Sí' : 'Orden cuadernillo: Libre'}
            </button>
          ) : null}
        </div>
      </div>

      {allowTopicPick && workbookOrder && topicCorrectStreak >= 3 && nextTopicKey ? (
        <div className="ai-ex-advance-banner">
          <span>
            ¡Llevás <strong>{topicCorrectStreak} aciertos seguidos</strong> en {blueprint.label}! Podés seguir practicando o avanzar al siguiente tema del cuadernillo.
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => stepWorkbookTopic(1)}
          >
            Ir a {TOPIC_EXERCISE_BLUEPRINTS[nextTopicKey].label} →
          </button>
        </div>
      ) : null}

      {allowTopicPick ? (
        <label className="ai-ex-topic-picker">
          <span>Tema del cuadernillo</span>
          <select
            value={currentTopic}
            onChange={(e) => {
              const next = e.target.value as Scene3DKind;
              setSelectedTopic(next);
              onTopicChange?.(next);
            }}
          >
            {EXERCISE_TOPIC_ORDER.map((key) => {
              const bp = TOPIC_EXERCISE_BLUEPRINTS[key];
              return (
                <option key={key} value={key}>
                  {bp.label} ({bp.pages})
                </option>
              );
            })}
          </select>
        </label>
      ) : null}

      <div className="ai-ex-controls">
        <div className="ai-ex-diff-group" role="group" aria-label="Elegir dificultad">
          {(['facil', 'medio', 'examen'] as ExerciseDifficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              className={`ai-ex-diff-btn ${difficulty === d ? 'active' : ''}`}
              title={DIFFICULTY_META[d].desc}
              onClick={() => setDifficulty(d)}
            >
              {DIFFICULTY_META[d].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary ai-ex-gen-btn"
          disabled={generating}
          onClick={() => void generateExercise()}
        >
          {generating ? 'Creando…' : exercise ? 'Otro ejercicio' : 'Crear ejercicio'}
        </button>
      </div>

      {errorMsg ? (
        <div className="ai-ex-error" role="alert">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Cerrar aviso">
            ✕
          </button>
        </div>
      ) : null}

      {!exercise && !generating ? (
        <div className="ai-ex-empty">
          <p className="ai-ex-empty-title">La IA inventa el ejercicio. Vos resolvés con teclado y Tab. La IA audita cada paso.</p>
          <p className="ai-ex-empty-sub">{blueprint.focusExamples}</p>
          <button
            type="button"
            className="btn btn-primary ai-ex-start-btn"
            onClick={() => void generateExercise()}
          >
            Empezar con {DIFFICULTY_META[difficulty].label.toLowerCase()} →
          </button>
          <span className="ai-ex-kbd-hint">
            <kbd>Tab</kbd> cambiar paso · <kbd>Enter</kbd> avanzar / auditar · <kbd>Alt+N</kbd> nuevo
          </span>
        </div>
      ) : null}

      {generating ? (
        <div className="ai-ex-loading" aria-live="polite">
          <span className="ai-ex-spinner" aria-hidden="true" />
          <span>Preparando un ejercicio de {blueprint.label}…</span>
        </div>
      ) : null}

      {exercise && !generating ? (
        <div className="ai-ex-work">
          <div className="ai-ex-statement-card">
            <div className="ai-ex-statement-top">
              <span className="ai-ex-badge-diff">{DIFFICULTY_META[exercise.difficulty].label}</span>
              <span className="ai-ex-badge-ai">Creado por IA</span>
            </div>
            <p className="ai-ex-statement">{exercise.statement}</p>
            {exercise.formulaLatex ? (
              <div className="ai-ex-formula">
                <KaTeXInline math={sanitizeAiLatex(exercise.formulaLatex)} />
              </div>
            ) : null}
          </div>

          <div className="ai-ex-sym-bar" role="group" aria-label="Símbolos rápidos">
            {blueprint.quickSymbols.map((sym) => (
              <button
                key={sym}
                type="button"
                tabIndex={-1}
                className="ai-ex-sym-btn"
                title={`Insertar ${sym}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertSymbol(sym);
                }}
              >
                {sym}
              </button>
            ))}
          </div>

          <form
            className="ai-ex-form"
            onSubmit={(e) => {
              e.preventDefault();
              void handleAudit();
            }}
          >
            {exercise.steps.map((step, idx) => {
              const fb = feedbackForStep(idx);
              const isMistake = audit?.firstMistakeStep === idx;
              const hintOpen = Boolean(openHints[idx]);
              return (
                <div
                  key={`${exercise.id}-s-${idx}`}
                  className={`ai-ex-step ${activeField === idx ? 'is-focused' : ''} ${
                    fb ? (fb.ok ? 'is-ok' : 'is-bad') : ''
                  } ${isMistake ? 'is-first-mistake' : ''}`}
                >
                  <div className="ai-ex-step-head">
                    <label htmlFor={`${exercise.id}-in-${idx}`}>
                      {fb ? (
                        <span className={`ai-ex-step-mark ${fb.ok ? 'ok' : 'bad'}`}>
                          {fb.ok ? '✓' : '✗'}
                        </span>
                      ) : null}
                      {step.label}
                    </label>
                    <div className="ai-ex-step-tools">
                      <button
                        type="button"
                        tabIndex={-1}
                        className="ai-ex-dontknow-btn"
                        title="Marcar 'no sé' para ver la pista y que la IA te explique este paso desde cero"
                        onClick={() => markStepUnknown(idx)}
                      >
                        No sé
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        className="ai-ex-hint-btn"
                        onClick={() => setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                      >
                        {hintOpen ? 'Ocultar pista' : 'Pista'}
                      </button>
                    </div>
                  </div>
                  <input
                    id={`${exercise.id}-in-${idx}`}
                    ref={(el) => {
                      fieldRefs.current[idx] = el;
                    }}
                    type="text"
                    className="ai-ex-input"
                    value={userSteps[idx] ?? ''}
                    placeholder={step.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    onFocus={() => setActiveField(idx)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUserSteps((prev) => prev.map((v, i) => (i === idx ? val : v)));
                    }}
                    onKeyDown={(e) => handleFieldKeyDown(e, idx)}
                  />
                  {hintOpen ? <p className="ai-ex-hint-text">{step.hint}</p> : null}
                  {fb?.comment ? (
                    <p className={`ai-ex-fb-text ${fb.ok ? 'ok' : 'bad'}`}>{fb.comment}</p>
                  ) : null}
                </div>
              );
            })}

            <div
              className={`ai-ex-step is-final ${
                activeField === exercise.steps.length ? 'is-focused' : ''
              } ${
                audit
                  ? audit.verdict === 'correcto'
                    ? 'is-ok'
                    : audit.verdict === 'casi'
                      ? 'is-close'
                      : 'is-bad'
                  : ''
              }`}
            >
              <div className="ai-ex-step-head">
                <label htmlFor={`${exercise.id}-final`}>{exercise.finalLabel}</label>
                <div className="ai-ex-step-tools">
                  <button
                    type="button"
                    tabIndex={-1}
                    className="ai-ex-dontknow-btn"
                    title="Si no te sale todavía, la IA te explica el paso a paso completo"
                    onClick={() => setFinalAnswer('no sé')}
                  >
                    No sé
                  </button>
                  <span className="ai-ex-enter-tag">Enter audita</span>
                </div>
              </div>
              <input
                id={`${exercise.id}-final`}
                ref={(el) => {
                  fieldRefs.current[exercise.steps.length] = el;
                }}
                type="text"
                className="ai-ex-input"
                value={finalAnswer}
                placeholder={exercise.finalPlaceholder}
                autoComplete="off"
                spellCheck={false}
                onFocus={() => setActiveField(exercise.steps.length)}
                onChange={(e) => setFinalAnswer(e.target.value)}
                onKeyDown={(e) => handleFieldKeyDown(e, exercise.steps.length)}
              />
            </div>

            {activeLatexPreview ? (
              <div className="ai-ex-preview">
                <span>Vista previa:</span>
                <KaTeXInline math={activeLatexPreview} />
              </div>
            ) : null}

            <div
              className="ai-ex-photo-box"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px dashed var(--border, rgba(148,163,184,0.32))',
                background: 'var(--surface-2, rgba(15,23,42,0.22))'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <strong style={{ fontSize: '13px' }}>Foto de cuaderno (opcional)</strong>
                  <span style={{ fontSize: '12px', opacity: 0.78 }}>
                    ¿Resolviste en papel? Subí una foto nítida y la IA audita tu desarrollo manuscrito.
                  </span>
                </div>
                <label
                  className="btn btn-ghost"
                  style={{
                    cursor: processingPhoto ? 'wait' : 'pointer',
                    fontSize: '12.5px',
                    padding: '6px 12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{processingPhoto ? 'Procesando foto…' : handwritingPhoto ? 'Cambiar foto' : 'Subir foto de cuaderno'}</span>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    disabled={processingPhoto || auditing}
                    onChange={(e) => void handlePhotoChange(e)}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {handwritingPhoto ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--border, rgba(148,163,184,0.25))',
                    background: 'var(--surface-1, rgba(15,23,42,0.35))'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <img
                      src={handwritingPhoto.previewUrl}
                      alt="Vista previa de tu cuaderno"
                      style={{
                        width: '64px',
                        height: '48px',
                        objectFit: 'cover',
                        borderRadius: '6px',
                        border: '1px solid rgba(148,163,184,0.3)',
                        flexShrink: 0
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {handwritingPhoto.fileName}
                      </div>
                      <div style={{ fontSize: '11.5px', opacity: 0.75 }}>
                        Lista para auditar (comprimida a ≤1280px)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleClearPhoto}
                    style={{ fontSize: '12px', padding: '5px 10px', flexShrink: 0 }}
                  >
                    Quitar foto
                  </button>
                </div>
              ) : null}
            </div>

            <div className="ai-ex-actions">
              <button
                type="submit"
                className="btn btn-primary ai-ex-audit-btn"
                disabled={auditing || processingPhoto}
              >
                {auditing
                  ? 'Auditando con IA…'
                  : handwritingPhoto
                    ? audit
                      ? 'Volver a auditar foto'
                      : 'Auditar foto de cuaderno con IA'
                    : audit
                      ? 'Volver a auditar'
                      : 'Auditar y aprender con IA'}
              </button>
              <span className="ai-ex-kbd-hint">
                Si te trabás, tocá <strong>No sé</strong> y la IA te explica ese paso desde cero · <kbd>Tab</kbd> paso · <kbd>Enter</kbd> auditar · <kbd>Alt+N</kbd> otro
              </span>
            </div>
          </form>

          {audit ? (
            <section className={`ai-ex-audit-card verdict-${audit.verdict}`} aria-live="polite">
              <div className="ai-ex-audit-head">
                <strong>{audit.headline}</strong>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    className="ai-ex-xp-badge"
                    style={{
                      fontFamily: 'var(--mono)',
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      border: '1px solid currentColor',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    +{lastAwardedXp ?? xpForAiVerdict(audit.verdict)} XP
                  </span>
                  <span className="ai-ex-score">{audit.score}/100</span>
                </div>
              </div>

              <div className="ai-ex-takeaway">
                <span className="ai-ex-mini-label">Lo que aprendiste</span>
                <p>{audit.lessonTakeaway}</p>
              </div>

              {audit.solutionLatex ? (
                <div className="ai-ex-solution">
                  <span className="ai-ex-mini-label">Resolución modelo</span>
                  <div className="ai-ex-solution-math">
                    {sanitizeAiLatex(audit.solutionLatex)
                      .split(/\s*\\implies\s*|\s*\\Longrightarrow\s*/)
                      .filter((part) => part.trim().length > 0)
                      .map((part, idx) => (
                        <div key={`sol-${idx}`} className="ai-ex-solution-line">
                          {idx > 0 ? <span className="ai-ex-sol-arrow" aria-hidden="true">⇒</span> : null}
                          <KaTeXInline math={part.trim()} />
                        </div>
                      ))}
                  </div>
                </div>
              ) : null}

              <p className="ai-ex-next-tip">{audit.nextChallengeTip}</p>

              <div className="ai-ex-audit-footer">
                <button
                  ref={nextBtnRef}
                  type="button"
                  className="btn btn-primary"
                  disabled={generating}
                  onClick={() => void generateExercise()}
                >
                  Hacer otro ejercicio →
                </button>
                {onAskTutor ? (
                  <button
                    type="button"
                    className="focus-link-inline"
                    onClick={() =>
                      onAskTutor(
                        `En el ejercicio "${exercise.statement}", respondí "${finalAnswer || userSteps.join(' / ')}". Explicame mejor: ${audit.lessonTakeaway}`
                      )
                    }
                  >
                    Preguntar duda en el chat →
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
