import React, { useEffect, useState } from 'react';
import {
  DIAGNOSTIC_QUESTIONS,
  DIAGNOSTIC_TOPIC_LABELS,
  clearDiagnosticResult,
  evaluateDiagnostic,
  loadDiagnosticResult,
  saveDiagnosticResult,
  type DiagnosticResult
} from '../../lib/diagnostic';
import { KaTeXInline } from '../KaTeXView';
import Icon from './Icon';
import { Bar, Modal, Pill } from './Primitives';
import { playClick, playCorrect, playWrong } from '../../lib/sfx';

interface DiagnosticModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (result: DiagnosticResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function DiagnosticModal({ open, onClose, onComplete }: DiagnosticModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<DiagnosticResult | null>(null);

  useEffect(() => {
    if (!open) return;
    const saved = loadDiagnosticResult();
    if (saved) {
      setResult(saved);
      setAnswers(saved.answers ?? {});
      setStepIndex(DIAGNOSTIC_QUESTIONS.length);
    } else {
      setResult(null);
      setAnswers({});
      setStepIndex(0);
    }
  }, [open]);

  const total = DIAGNOSTIC_QUESTIONS.length;
  const currentQuestion = stepIndex < total ? DIAGNOSTIC_QUESTIONS[stepIndex] : null;
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;
  const isCurrentCorrect = currentQuestion ? selectedOption === currentQuestion.correctIndex : false;

  const progressPercent = result
    ? 100
    : Math.round(((stepIndex + (hasAnsweredCurrent ? 1 : 0)) / total) * 100);

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion || hasAnsweredCurrent) return;
    if (optionIndex === currentQuestion.correctIndex) {
      playCorrect();
    } else {
      playWrong();
    }
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
  };

  const handleNext = () => {
    playClick();
    if (stepIndex + 1 < total) {
      setStepIndex((prev) => prev + 1);
      return;
    }
    const evaluated = evaluateDiagnostic(answers);
    saveDiagnosticResult(evaluated);
    setResult(evaluated);
    setStepIndex(total);
  };

  const handleRestart = () => {
    playClick();
    clearDiagnosticResult();
    setResult(null);
    setAnswers({});
    setStepIndex(0);
  };

  const handleStartRecommended = () => {
    if (!result) return;
    playClick();
    onComplete(result);
  };

  const bandColor =
    result?.levelBand === 'nivel-2'
      ? '#34d399'
      : result?.levelBand === 'nivel-1'
        ? '#fbbf24'
        : '#38bdf8';

  return (
    <Modal
      open={open}
      title="Diagnóstico inicial (3 min)"
      onClose={onClose}
      wide
      footer={
        <div className="question-actions" style={{ justifyContent: 'space-between', width: '100%' }}>
          {result ? (
            <>
              <button type="button" className="btn btn-ghost" onClick={handleRestart}>
                <Icon name="refresh" size={14} /> Rehacer diagnóstico
              </button>
              <button type="button" className="btn btn-primary" onClick={handleStartRecommended}>
                Empezar en mi tema recomendado →
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Salir
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!hasAnsweredCurrent}
                onClick={handleNext}
              >
                {stepIndex + 1 < total ? 'Siguiente pregunta →' : 'Ver mi ruta sugerida →'}
              </button>
            </>
          )}
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
              opacity: 0.85
            }}
          >
            <span>
              {result
                ? 'Diagnóstico completado'
                : `Bloque ${stepIndex + 1}/${total} · ${currentQuestion?.topicLabel ?? ''}`}
            </span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
              {result ? `${result.score}/${result.total} (${result.percent}%)` : `${stepIndex + 1}/${total}`}
            </strong>
          </div>
          <Bar value={progressPercent} color={result ? bandColor : '#22d3ee'} height={6} />
        </div>

        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '14px 16px',
                borderRadius: '14px',
                border: `1px solid ${bandColor}55`,
                background: `${bandColor}14`
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <Pill color={bandColor} icon="target">
                  {result.levelLabel}
                </Pill>
                <p style={{ margin: '6px 0 0', fontSize: '14px', lineHeight: 1.5 }}>{result.summary}</p>
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 800,
                  color: bandColor,
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {result.score}/{result.total}
              </div>
            </div>

            <div
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid var(--border, rgba(148,163,184,0.22))',
                background: 'var(--surface-2, rgba(15,23,42,0.35))',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <span style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.72 }}>
                Tu ruta sugerida
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Icon name="laser" size={18} />
                <strong>Primer destino: {result.recommendedTopicLabel}</strong>
              </div>
              {result.weakTopics.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                  {result.weakTopics.map((topic, idx) => (
                    <span
                      key={topic}
                      style={{
                        fontSize: '12px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        border: '1px solid rgba(148,163,184,0.28)',
                        opacity: idx === 0 ? 1 : 0.85,
                        fontWeight: idx === 0 ? 700 : 500
                      }}
                    >
                      {idx + 1}. {DIAGNOSTIC_TOPIC_LABELS[topic]}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '13px', opacity: 0.85 }}>
                  No se detectaron brechas en los 6 bloques base. Te llevamos directo a Ondas Trigonométricas 3D.
                </p>
              )}
            </div>
          </div>
        ) : currentQuestion ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid var(--border, rgba(148,163,184,0.22))',
                background: 'var(--surface-2, rgba(15,23,42,0.35))',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <p style={{ margin: 0, fontSize: '15px', fontWeight: 600, lineHeight: 1.45 }}>
                {currentQuestion.prompt}
              </p>
              {currentQuestion.formulaLatex ? (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: 'rgba(34, 211, 238, 0.08)',
                    border: '1px solid rgba(34, 211, 238, 0.22)',
                    fontSize: '17px',
                    textAlign: 'center'
                  }}
                >
                  <KaTeXInline math={currentQuestion.formulaLatex} />
                </div>
              ) : null}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;
                let borderColor = 'var(--border, rgba(148,163,184,0.25))';
                let background = 'var(--surface-1, rgba(15,23,42,0.25))';
                if (hasAnsweredCurrent) {
                  if (isCorrectOpt) {
                    borderColor = '#34d399';
                    background = 'rgba(52, 211, 153, 0.14)';
                  } else if (isSelected) {
                    borderColor = '#f87171';
                    background = 'rgba(248, 113, 113, 0.14)';
                  }
                }
                return (
                  <button
                    key={`${currentQuestion.id}-opt-${idx}`}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() => handleSelectOption(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: `1.5px solid ${borderColor}`,
                      background,
                      color: 'inherit',
                      cursor: hasAnsweredCurrent ? 'default' : 'pointer',
                      transition: 'border-color 0.15s ease, background 0.15s ease'
                    }}
                  >
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 700,
                        flexShrink: 0,
                        border: '1px solid currentColor',
                        opacity: 0.85
                      }}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span style={{ fontSize: '14px', lineHeight: 1.35 }}>
                      {currentQuestion.optionsAreLatex ? <KaTeXInline math={opt} /> : opt}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasAnsweredCurrent ? (
              <div
                role="status"
                aria-live="polite"
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: `1px solid ${isCurrentCorrect ? 'rgba(52,211,153,0.45)' : 'rgba(251,191,36,0.45)'}`,
                  background: isCurrentCorrect ? 'rgba(52,211,153,0.1)' : 'rgba(251,191,36,0.1)',
                  fontSize: '13.5px',
                  lineHeight: 1.45
                }}
              >
                <strong>{isCurrentCorrect ? '¡Bien! ' : 'Para repasar: '}</strong>
                {currentQuestion.explanation}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
