import React, { useEffect, useState } from 'react';
import { LAB_META } from '../components/labs/LabRenderer';
import { useLearning, lessonUnlocked } from '../state/LearningContext';
import { useCourse } from '../state/CourseContext';
import { worldMasteryStatus } from '../lib/expressSession';
import Icon from '../components/ui/Icon';
import { Bar, Pill, SectionTitle } from '../components/ui/Primitives';
import { playLaser } from '../lib/sfx';

const LAB_ICON: Record<string, 'orbit' | 'scale' | 'compass' | 'chart' | 'cube' | 'nexus' | 'flask' | 'laser'> = {
  numberline: 'orbit',
  balance: 'scale',
  unitcircle: 'compass',
  parabola: 'chart',
  tiles: 'cube',
  systems: 'nexus',
  radicals: 'flask',
  laser3d: 'laser'
};

export default function MapView() {
  const { route, state, openLesson, navigate, pushToast } = useLearning();
  const { activeCourse, activeWorlds, activeLessons, isDefaultUnr } = useCourse();
  const targetWorldId = route.lessonId;
  const [freeExplore, setFreeExplore] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('ratioprima_free_map') === '1';
  });

  const toggleFreeExplore = () => {
    setFreeExplore((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('ratioprima_free_map', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!targetWorldId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`world-${targetWorldId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [targetWorldId]);

  const completed = activeLessons.filter((l) => state.completedLessons.includes(l.id)).length;
  const overall = Math.round((completed / Math.max(1, activeLessons.length)) * 100);

  const handleOpen = (lessonId: string, title: string) => {
    if (isDefaultUnr && !freeExplore && !lessonUnlocked(state, lessonId)) {
      playLaser();
      pushToast({
        title: 'Misión bloqueada',
        detail: `Completá la misión anterior o activá «Modo Libre» para abrir «${title}».`,
        tone: 'warning'
      });
      return;
    }
    openLesson(lessonId);
  };

  return (
    <div className="view map-view">
      <section className="map-hero">
        <div>
          <div className="eyebrow">{activeCourse.institution} · {activeCourse.career}</div>
          <h1>
            {activeCourse.shortTitle} · <span className="gradient-text">{activeWorlds.length} unidades</span>
          </h1>
          <p>{activeCourse.description}</p>
          <div className="map-hero-meta">
            <Pill icon="book" color="#22d3ee">{completed}/{activeLessons.length} misiones</Pill>
            <Pill icon="bolt" color="#a78bfa">{state.xp} XP</Pill>
            <Pill icon="flame" color="#fb923c">{state.streak} {state.streak === 1 ? 'día' : 'días'} de racha</Pill>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('courses')}>
              Cambiar materia / Subir PDF
            </button>
          </div>
        </div>
        <div className="map-progress-card">
          <span className="eyebrow">Progreso total</span>
          <div className="map-progress-value">{overall}%</div>
          <Bar value={overall} color="#22d3ee" height={10} />
          <div className="map-progress-foot">
            <span>{activeLessons.length - completed} {activeLessons.length - completed === 1 ? 'misión restante' : 'misiones restantes'}</span>
            <button className="text-button" onClick={() => navigate('plan')}>Ver plan</button>
          </div>
        </div>
      </section>

      <div className="map-legend">
        <span><i className="legend-dot done" /> Completada</span>
        <span><i className="legend-dot available" /> Disponible</span>
        <span><i className="legend-dot locked" /> Bloqueada</span>
        <span><Icon name="laser" size={14} /> El haz láser marca tu próximo paso</span>
        <button
          type="button"
          className={`chip map-mode-toggle ${freeExplore ? 'active' : ''}`}
          onClick={toggleFreeExplore}
          title="Elegí si querés recorrer las misiones en orden o abrir cualquier tema libremente"
        >
          {freeExplore ? '🧭 Modo Guiado: paso a paso' : '🔓 Modo Libre: abrir todas las misiones'}
        </button>
      </div>

      <div className="map-canvas">
        <svg className="map-spine" viewBox="0 0 120 1600" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="spine-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#fde047" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            d="M60 0 C 15 200, 105 320, 60 500 C 15 680, 105 800, 60 980 C 15 1160, 105 1280, 60 1460 C 40 1540, 55 1570, 60 1600"
            fill="none"
            stroke="url(#spine-gradient)"
            strokeWidth="2"
            strokeDasharray="7 9"
            className="spine-dash"
          />
        </svg>

        {activeWorlds.map((world, worldIndex) => {
          const done = world.lessons.filter((lesson) => state.completedLessons.includes(lesson.id)).length;
          const percent = Math.round((done / world.lessons.length) * 100);
          const conquered = done === world.lessons.length;
          const mastery = worldMasteryStatus(world.lessons.map((l) => l.id), state);
          const side = worldIndex % 2 === 0 ? 'left' : 'right';

          return (
            <section
              key={world.id}
              id={`world-${world.id}`}
              className={`map-world ${side} ${conquered ? 'conquered' : ''} ${targetWorldId === world.id ? 'focused' : ''}`}
              style={{ '--world-color': world.color, '--world-accent': world.accent } as React.CSSProperties}
            >
              <div className="map-world-marker" style={{ color: world.color, background: world.accent }}>
                <Icon name={world.icon} size={24} />
              </div>

              <div className="map-world-head">
                <div className="map-world-top">
                  <span className="world-order">
                    Tema {world.order.toString().padStart(2, '0')} · {({
                      reales: 'pp. 3–9',
                      operaciones: 'pp. 9–16',
                      trigonometria: 'pp. 17–23',
                      algebra: 'pp. 24–29',
                      ecuaciones: 'pp. 30–34',
                      inecuaciones: 'pp. 35–37',
                      sistemas: 'pp. 38–42',
                      simulacros: 'pp. 43–49'
                    } as Record<string, string>)[world.id] ?? ''}
                  </span>
                  <div className="map-world-badges">
                    <span
                      className={`map-mastery-badge status-${mastery.status}`}
                      style={{ color: mastery.color, borderColor: `${mastery.color}55` }}
                    >
                      {mastery.label}
                    </span>
                    <Pill color={world.color}>{conquered ? 'Conquistado' : `${percent}%`}</Pill>
                  </div>
                </div>
                <h2>{world.name}</h2>
                <h3>{world.subtitle}</h3>
                <p>{world.description}</p>
                <div className="map-world-bar">
                  <Bar value={percent} color={world.color} />
                  <span>{done}/{world.lessons.length}</span>
                </div>
              </div>

              <div className="map-nodes">
                {world.lessons.map((lesson, lessonIndex) => {
                  const isDone = state.completedLessons.includes(lesson.id);
                  const unlocked = !isDefaultUnr || freeExplore || lessonUnlocked(state, lesson.id);
                  const best = state.lessonBest[lesson.id];
                  const meta = LAB_META[lesson.lab];
                  return (
                    <button
                      key={lesson.id}
                      className={`map-node ${isDone ? 'done' : ''} ${unlocked ? 'available' : 'locked'} ${unlocked && !isDone ? 'current' : ''}`}
                      aria-disabled={!unlocked}
                      onClick={() => handleOpen(lesson.id, lesson.title)}
                      style={{ '--node-color': world.color } as React.CSSProperties}
                    >
                      <span className="map-node-index">
                        {isDone ? <Icon name="check" size={15} /> : unlocked ? `${world.order}.${lessonIndex + 1}` : <Icon name="lock" size={13} />}
                      </span>
                      <span className="map-node-body">
                        <strong>{lesson.title}</strong>
                        <small>{lesson.tagline}</small>
                        <span className="map-node-tags">
                          <em><Icon name={LAB_ICON[lesson.lab] ?? meta.icon} size={12} /> {meta.name}</em>
                          <em><Icon name="clock" size={12} /> {lesson.minutes} min</em>
                          <em><Icon name="bolt" size={12} /> {lesson.xp} XP</em>
                          {best !== undefined ? <em className="map-node-best">récord {best}%</em> : null}
                        </span>
                      </span>
                      <span className="map-node-arrow">
                        {unlocked ? <Icon name="chevron" size={16} /> : <Icon name="lock" size={15} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="map-finale panel">
        <div className="map-finale-glow" />
        <div className="map-finale-copy">
          <div className="eyebrow">Última estación</div>
          <h2>La Arena te espera</h2>
          <p>
            Cuatro simulacros con el formato del ingreso, corrección inmediata y un examen final
            cronometrado. Cuando llegues, ya vas a haber resuelto más de {activeLessons.reduce((sum, lesson) => sum + lesson.questions.length, 0)} preguntas.
          </p>
        </div>
        <div className="map-finale-actions">
          <button className="btn btn-primary" onClick={() => navigate('exam')}>
            <Icon name="target" size={16} /> Ir a los simulacros
          </button>
          <button className="btn btn-ghost" onClick={() => navigate('dashboard')}>
            <Icon name="home" size={16} /> Volver al panel
          </button>
        </div>
      </section>
    </div>
  );
}
