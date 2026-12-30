import React from 'react';
import { ALL_LESSONS, getLesson, getWorldOfLesson } from '../data/curriculum';
import { PLAN_60 } from '../data/plan';
import {
  accuracyPercent,
  recommendedLesson
} from '../lib/gamification';
import { useLearning } from '../state/LearningContext';
import { buildExpressSession, type ExpressBlockAction } from '../lib/expressSession';
import { getDueItemIds, loadFsrsDeck } from '../lib/spacedRepetition';
import { openMathTutor } from '../lib/tutorBridge';
import Math3DScene from '../components/labs/Math3DScene';
import Icon from '../components/ui/Icon';
import { Bar, ProgressRing, SectionTitle } from '../components/ui/Primitives';
import RichText from '../components/ui/RichText';

const DAY_LABELS: Record<string, string> = {
  lesson: 'Lección',
  practice: 'Práctica',
  review: 'Repaso',
  exam: 'Examen',
  rest: 'Descanso'
};

export default function Dashboard() {
  const { state, streak, planDay, openLesson, navigate } = useLearning();
  const recommended = recommendedLesson(state);
  const lesson = getLesson(recommended) ?? ALL_LESSONS[0];
  const world = getWorldOfLesson(lesson.id);

  const completed = state.completedLessons.length;
  const overall = Math.round((completed / Math.max(1, ALL_LESSONS.length)) * 100);
  const worldDone = world
    ? world.lessons.filter((item) => state.completedLessons.includes(item.id)).length
    : 0;
  const worldPercent = world ? Math.round((worldDone / Math.max(1, world.lessons.length)) * 100) : 0;

  const nextDays = PLAN_60.filter((day) => day.day >= planDay).slice(0, 4);
  const express = buildExpressSession(state);
  const fsrsDeck = loadFsrsDeck();
  const dueCount = getDueItemIds(fsrsDeck).length;

  const runExpressAction = (action: ExpressBlockAction) => {
    if (action.type === 'lesson') {
      openLesson(action.lessonId);
    } else {
      navigate(action.view);
    }
  };

  return (
    <div className="view dashboard dashboard-minimal">
      {/* Encabezado editorial compacto + barra plana de métricas */}
      <header className="dash-masthead">
        <div className="dash-masthead-copy">
          <div className="eyebrow">
            Día {planDay} de 60 · {world?.name ?? 'Ingreso 2027'} · ~{lesson.minutes} min
          </div>
          <h1>{lesson.title}</h1>
          <p className="dash-tagline">
            <RichText text={lesson.tagline} />
          </p>
          <div className="hero-actions dash-actions">
            <button className="btn btn-primary" onClick={() => openLesson(recommended)}>
              <Icon name="play" size={15} />
              Continuar misión
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('cinema')}>
              Estudio 3D completo
            </button>
          </div>
        </div>

        <div className="dash-ledger" role="group" aria-label="Resumen de progreso">
          <button
            type="button"
            className="dash-ledger-item"
            onClick={() => navigate('progress')}
            aria-label="Ver racha y progreso"
          >
            <span className="dash-ledger-value">{streak} d</span>
            <span className="dash-ledger-label">Racha</span>
          </button>
          <button
            type="button"
            className="dash-ledger-item"
            onClick={() => navigate('progress')}
            aria-label="Ver precisión y auditoría"
          >
            <span className="dash-ledger-value">{accuracyPercent(state)}%</span>
            <span className="dash-ledger-label">Precisión</span>
          </button>
          <button
            type="button"
            className="dash-ledger-item"
            onClick={() => navigate('map')}
            aria-label="Explorar misiones en el mapa"
          >
            <span className="dash-ledger-value">
              {completed}/{ALL_LESSONS.length}
            </span>
            <span className="dash-ledger-label">Misiones</span>
          </button>
          <button
            type="button"
            className="dash-ledger-item"
            onClick={() => window.dispatchEvent(new CustomEvent('ratioprima:open-fsrs'))}
            aria-label="Abrir sesión de repaso FSRS"
          >
            <span className="dash-ledger-value">
              {dueCount > 0 ? `${dueCount}` : 'Repasar'}
            </span>
            <span className="dash-ledger-label">
              {dueCount > 0 ? 'Repasos hoy' : 'Repasos FSRS'}
            </span>
          </button>
        </div>
      </header>

      {/* ESCENARIO 3D PROTAGONISTA — visible en grande sin hacer scroll */}
      <section className="dash-stage-section" aria-label="Escenario láser 3D interactivo">
        <Math3DScene
          lesson={lesson}
          onAskTutor={(prompt, kind) =>
            openMathTutor({
              tab: 'tutor',
              prompt,
              scene: kind,
              context: {
                lessonTitle: lesson.title,
                activeFormula: lesson.formulas[0]
              }
            })
          }
        />
      </section>

      {/* RUTA EXPRESS — 3 columnas abiertas separadas por líneas finas */}
      <section className="express-strip-open" aria-label="Ruta express de 12 minutos">
        <div className="express-strip-head">
          <span className="eyebrow">
            Ruta express · {express.totalMinutes} min · {express.doneCount}/{express.blocks.length} hechos
          </span>
        </div>
        <div className="express-blocks-open">
          {express.blocks.map((block) => {
            const isNext = !block.done && block.id === express.nextBlock.id;
            return (
              <button
                key={block.id}
                type="button"
                className={`express-open-item ${block.done ? 'done' : ''} ${isNext ? 'next' : ''}`}
                onClick={() => runExpressAction(block.action)}
              >
                <div className="express-open-meta">
                  <span className="express-open-num">
                    {block.done ? '✓' : `0${block.step}`}
                  </span>
                  <span className="express-open-time">{block.minutes} min</span>
                </div>
                <strong>{block.title}</strong>
                <small>{block.subtitle}</small>
                <span className="express-open-cta">{block.ctaLabel} →</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* MUNDO ACTUAL + PRÓXIMOS 4 DÍAS */}
      <div className="dashboard-grid bottom dash-bottom-open">
        <section className="dash-rule-section current-world-panel">
          <SectionTitle
            eyebrow={`Mundo ${world?.order.toString().padStart(2, '0') ?? '01'} de 8`}
            title={world?.name ?? 'Tu mundo actual'}
            description={world?.subtitle ?? 'Avanzá misión por misión sin perder el hilo.'}
            right={
              <ProgressRing value={worldPercent} size={50} stroke={4} color="var(--cyan)">
                <span className="ring-small">{worldPercent}%</span>
              </ProgressRing>
            }
          />
          <p className="current-world-desc">{world?.description}</p>
          <div className="current-world-progress">
            <div className="hero-weekly-row">
              <span>Progreso en este mundo: {worldDone}/{world?.lessons.length ?? 4}</span>
              <strong>Mapa total: {overall}%</strong>
            </div>
            <Bar value={worldPercent} color="var(--cyan)" height={4} />
          </div>
          <div className="current-world-actions">
            <button className="btn btn-primary" onClick={() => navigate('map', world?.id)}>
              Explorar los 8 mundos
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('progress')}>
              Ver progreso
            </button>
          </div>
        </section>

        <section className="dash-rule-section">
          <SectionTitle
            eyebrow="Hoja de ruta"
            title="Próximos 4 días"
            right={
              <button className="text-button" onClick={() => navigate('plan')}>
                Plan completo
              </button>
            }
          />
          <div className="next-days">
            {nextDays.map((day) => (
              <div key={day.day} className={`next-day ${day.day === planDay ? 'today' : ''}`}>
                <div className="next-day-number">{day.day}</div>
                <div>
                  <span className={`day-type type-${day.type}`}>{DAY_LABELS[day.type]}</span>
                  <strong>{day.title}</strong>
                  <small>{day.focus}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
