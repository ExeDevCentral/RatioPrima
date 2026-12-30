import React, { useEffect, useMemo, useState } from 'react';
import { ALL_LESSONS } from '../data/curriculum';
import Math3DScene, { SCENE_META, SCENE_ORDER, sceneForLesson, type Scene3DKind } from '../components/labs/Math3DScene';
import Icon from '../components/ui/Icon';

interface FocusStudyViewProps {
  initialScene?: Scene3DKind;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
  theme: 'paper' | 'graphite';
  onToggleTheme: () => void;
  onOpenPractice: () => void;
}

export default function FocusStudyView({
  initialScene,
  onOpenMenu,
  onOpenSearch,
  theme,
  onToggleTheme,
  onOpenPractice
}: FocusStudyViewProps) {
  const defaultScene: Scene3DKind = initialScene ?? SCENE_ORDER[0];
  const [activeScene, setActiveScene] = useState<Scene3DKind>(defaultScene);
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);

  useEffect(() => {
    if (initialScene) setActiveScene(initialScene);
  }, [initialScene]);

  const currentIndex = Math.max(0, SCENE_ORDER.indexOf(activeScene));
  const totalTopics = SCENE_ORDER.length;

  const sceneLesson = useMemo(() => {
    const exact = ALL_LESSONS.find((l) => sceneForLesson(l) === activeScene);
    const base = exact ?? ALL_LESSONS[0];
    return { ...base, scene3d: activeScene };
  }, [activeScene]);

  const goPrev = () => {
    const prevIdx = (currentIndex - 1 + totalTopics) % totalTopics;
    setActiveScene(SCENE_ORDER[prevIdx]);
    setTopicMenuOpen(false);
  };

  const goNext = () => {
    const nextIdx = (currentIndex + 1) % totalTopics;
    setActiveScene(SCENE_ORDER[nextIdx]);
    setTopicMenuOpen(false);
  };

  return (
    <div className="focus-shell">
      <header className="focus-topbar">
        <div className="focus-topbar-left">
          <button
            type="button"
            className="focus-top-btn"
            onClick={onOpenMenu}
            aria-label="Abrir menú de secciones"
            title="Ir a Mapa, Practicar, Simulacros o Progreso"
          >
            <Icon name="menu" size={16} />
            <span>Menú</span>
          </button>

          <div className="focus-topic-switcher">
            <button
              type="button"
              className="focus-arrow-btn"
              onClick={goPrev}
              aria-label="Tema anterior"
              title="Tema anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className="focus-topic-btn"
              onClick={() => setTopicMenuOpen((v) => !v)}
              aria-expanded={topicMenuOpen}
              aria-haspopup="listbox"
            >
              <span className="focus-topic-index">
                {currentIndex + 1}/{totalTopics}
              </span>
              <strong>{SCENE_META[activeScene].shortLabel}</strong>
              <span className="focus-caret" aria-hidden="true">▾</span>
            </button>
            <button
              type="button"
              className="focus-arrow-btn"
              onClick={goNext}
              aria-label="Siguiente tema"
              title="Siguiente tema"
            >
              ›
            </button>

            {topicMenuOpen ? (
              <>
                <div className="focus-topic-scrim" onClick={() => setTopicMenuOpen(false)} />
                <div className="focus-topic-dropdown" role="listbox" aria-label="Elegir un tema">
                  {SCENE_ORDER.map((kind, idx) => (
                    <button
                      key={kind}
                      type="button"
                      role="option"
                      aria-selected={kind === activeScene}
                      className={`focus-topic-option ${kind === activeScene ? 'active' : ''}`}
                      onClick={() => {
                        setActiveScene(kind);
                        setTopicMenuOpen(false);
                      }}
                    >
                      <span className="focus-topic-opt-num">{idx + 1}</span>
                      <span className="focus-topic-opt-copy">
                        <strong>{SCENE_META[kind].shortLabel}</strong>
                        <small>{SCENE_META[kind].subtitle}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div className="focus-topbar-right">
          <button
            type="button"
            className="focus-top-btn subtle"
            onClick={onOpenPractice}
            title="Practicar ejercicios paso a paso"
          >
            Practicar
          </button>
          <button
            type="button"
            className="focus-icon-btn"
            onClick={onOpenSearch}
            aria-label="Buscar tema o símbolo"
            title="Buscar (Ctrl+K)"
          >
            <Icon name="compass" size={15} />
          </button>
          <button
            type="button"
            className="focus-icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'graphite' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={theme === 'graphite' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'graphite' ? '☀' : '☾'}
          </button>
          <button
            type="button"
            className="btn btn-primary focus-next-btn"
            onClick={goNext}
          >
            Siguiente tema →
          </button>
        </div>
      </header>

      <main className="focus-main">
        <Math3DScene
          key={activeScene}
          lesson={sceneLesson}
          focusStudio
          onKindChange={setActiveScene}
        />
      </main>
    </div>
  );
}
