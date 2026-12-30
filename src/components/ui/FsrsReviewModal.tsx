import React, { useEffect, useMemo, useState } from 'react';
import {
  loadFsrsDeck,
  previewReviewIntervals,
  saveFsrsDeck,
  scheduleReview,
  type FsrsDeck,
  type ReviewGrade,
} from '../../lib/spacedRepetition';
import { buildFsrsReviewQueue, type RecallCard } from '../../lib/fsrsCards';
import { Modal } from './Primitives';
import RichText from './RichText';
import Icon from './Icon';
import { playClick, playCorrect, playWrong } from '../../lib/sfx';

interface FsrsReviewModalProps {
  open: boolean;
  onClose: () => void;
  onReviewed?: (count: number) => void;
}

const GRADE_META: Array<{ grade: ReviewGrade; label: string; tone: string }> = [
  { grade: 'again', label: 'Otra vez', tone: 'again' },
  { grade: 'hard', label: 'Difícil', tone: 'hard' },
  { grade: 'good', label: 'Bien', tone: 'good' },
  { grade: 'easy', label: 'Fácil', tone: 'easy' },
];

export default function FsrsReviewModal({ open, onClose, onReviewed }: FsrsReviewModalProps) {
  const [deck, setDeck] = useState<FsrsDeck>({});
  const [queue, setQueue] = useState<RecallCard[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    const currentDeck = loadFsrsDeck();
    setDeck(currentDeck);
    setQueue(buildFsrsReviewQueue(currentDeck, 6));
    setIndex(0);
    setRevealed(false);
    setDoneCount(0);
  }, [open]);

  const currentCard = queue[index] ?? null;

  const intervals = useMemo(() => {
    if (!currentCard) return null;
    return previewReviewIntervals(deck, currentCard.id);
  }, [deck, currentCard]);

  const handleGrade = (grade: ReviewGrade) => {
    if (!currentCard) return;
    if (grade === 'again') playWrong();
    else playCorrect();

    const { deck: nextDeck } = scheduleReview(deck, currentCard.id, grade);
    setDeck(nextDeck);
    saveFsrsDeck(nextDeck);

    const nextDone = doneCount + 1;
    setDoneCount(nextDone);
    setRevealed(false);
    setIndex((prev) => prev + 1);
    onReviewed?.(nextDone);
  };

  const handleReveal = () => {
    playClick();
    setRevealed(true);
  };

  const finished = queue.length > 0 && index >= queue.length;

  return (
    <Modal
      open={open}
      title="Repaso activo FSRS"
      onClose={onClose}
      footer={
        <div className="question-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {finished ? 'Cerrar' : 'Salir'}
          </button>
          {!finished && currentCard && !revealed ? (
            <button type="button" className="btn btn-primary" onClick={handleReveal}>
              Mostrar respuesta
            </button>
          ) : null}
        </div>
      }
    >
      {queue.length === 0 ? (
        <div className="fsrs-empty">
          <Icon name="check" size={28} />
          <strong>¡Estás al día con tus repasos!</strong>
          <p>Todas tus anclas de memoria y ejercicios programados están cubiertos por hoy.</p>
        </div>
      ) : finished ? (
        <div className="fsrs-empty">
          <Icon name="trophy" size={28} />
          <strong>Sesión completada ({doneCount} tarjetas)</strong>
          <p>El algoritmo FSRS recalculó la próxima fecha óptima para cada concepto según tu recuerdo.</p>
        </div>
      ) : currentCard ? (
        <div className="fsrs-session">
          <div className="fsrs-meta-row">
            <span>
              {currentCard.source === 'anchor' ? 'Ancla de memoria' : 'Ejercicio'} · {currentCard.worldLabel}
            </span>
            <span>
              Tarjeta {index + 1} de {queue.length}
            </span>
          </div>

          <div className="fsrs-card">
            <div className="fsrs-prompt">
              <RichText text={currentCard.prompt} />
            </div>

            {revealed ? (
              <div className="fsrs-answer-block">
                <div className="fsrs-answer-label">Respuesta</div>
                <div className="fsrs-answer">
                  <RichText text={currentCard.answer} />
                </div>
                {currentCard.rule ? (
                  <div className="fsrs-rule">
                    <strong>Regla clave:</strong> <RichText text={currentCard.rule} />
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="fsrs-hint-text">
                Intentá recordar la respuesta en tu cabeza antes de revelarla.
              </p>
            )}
          </div>

          {revealed && intervals ? (
            <div className="fsrs-grade-grid" role="group" aria-label="Calificar recuerdo">
              {GRADE_META.map(({ grade, label, tone }) => (
                <button
                  key={grade}
                  type="button"
                  className={`fsrs-grade-btn tone-${tone}`}
                  onClick={() => handleGrade(grade)}
                >
                  <strong>{label}</strong>
                  <span>{intervals[grade]}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
