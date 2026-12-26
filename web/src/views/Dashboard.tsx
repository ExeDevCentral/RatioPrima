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
import { Bar, Pill, ProgressRing, SectionTitle, StatTile } from '../components/ui/Primitives';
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
    <div className="view dashboard dashboard-clean">
      {/* ZONA 1: Tu estudio de hoy + 3 pasos cortos + 4 métricas clave */}
      <section className="panel dashboard-today-zone">
        <div className="hero-focus-clean">
          <div className="hero-copy">
            <div className="eyebrow">
              Tu paso de hoy · Día {planDay} de 60 · ~{lesson.minutes} min
            </div>
            <h1>
              {lesson.title}
              <br />
              <span className="gradient-text">{world?.name ?? 'RatioPrima · Ingreso 2027'}</span>
            </h1>
            <p>
              <RichText text={lesson.tagline} />
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => openLesson(recommended)}>
                <Icon name="play" size={16} />
                Continuar misión
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('cinema')}>
                <Icon name="laser" size={16} />
                Ir a Láser 3D + Chat
              </button>
            </div>
          </div>

          <div className="stat-row dashboard-stats-compact">
            <StatTile icon="flame" label="Racha" value={`${streak} ${streak === 1 ? 'día' : 'días'}`} color="#fb923c" />
            <StatTile icon="target" label="Precisión" value={`${accuracyPercent(state)}%`} color="#34d399" />
            <StatTile icon="book" label="Misiones" value={`${completed}/${ALL_LESSONS.length}`} color="#a78bfa" />
            <StatTile
              icon="clock"
              label="Repasos FSRS"
              value={dueCount > 0 ? `${dueCount} hoy` : 'Al día'}
              color="#22d3ee"
            />
          </div>
        </div>

        <div className="express-strip">
          <div className="express-strip-head">
            <span className="eyebrow">
              Ruta Express · {express.totalMinutes} min · {express.doneCount}/{express.blocks.length} hechos
            </span>
          </div>
          <div className="express-blocks-grid">
            {express.blocks.map((block) => {
              const isNext = !block.done && block.id === express.nextBlock.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  className={`express-block ${block.done ? 'done' : ''} ${isNext ? 'next' : ''}`}
                  onClick={() => runExpressAction(block.action)}
                >
                  <div className="express-block-top">
                    <span className="express-block-step">
                      {block.done ? '✓' : `0${block.step}`}
                    </span>
                    <span className="express-block-time">
                      <Icon name="clock" size={12} /> {block.minutes} min
                    </span>
                  </div>
                  <strong>{block.title}</strong>
                  <small>{block.subtitle}</small>
                  <span className="express-block-cta">
                    {block.ctaLabel} <Icon name="chevron" size={13} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ZONA 2: Creación Láser 3D del tema actual con Fórmula de Costado */}
      <section className="panel dashboard-laser-zone">
        <SectionTitle
          eyebrow="Estudio visual · Cámara lenta"
          title="Entendelo visualmente antes de memorizar"
          description="El láser dibuja cada pieza despacio mientras seguís la fórmula viva al costado."
          right={
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('cinema')}>
              <Icon name="laser" size={14} /> Abrir Estudio Láser 3D completo
            </button>
          }
        />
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

      {/* ZONA 3: Tu Mundo actual + Próximos 4 días del Plan 60 días */}
      <div className="dashboard-grid bottom">
        <section className="panel current-world-panel">
          <SectionTitle
            eyebrow={`Mundo ${world?.order.toString().padStart(2, '0') ?? '01'} de 8`}
            title={world?.name ?? 'Tu mundo actual'}
            description={world?.subtitle ?? 'Avanzá misión por misión sin perder el hilo.'}
            right={
              <ProgressRing value={worldPercent} size={56} stroke={5} color={world?.color ?? '#22d3ee'}>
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
            <Bar value={worldPercent} color={world?.color ?? '#22d3ee'} height={8} />
          </div>
          <div className="current-world-actions">
            <button className="btn btn-primary" onClick={() => navigate('map', world?.id)}>
              <Icon name="map" size={15} /> Explorar los 8 Mundos en el Mapa
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('progress')}>
              <Icon name="star" size={15} /> Ver logros
            </button>
          </div>
        </section>

        <section className="panel">
          <SectionTitle
            eyebrow="Tu hoja de ruta"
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
