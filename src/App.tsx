import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { LearningProvider, useLearning, type ViewName } from './state/LearningContext';
import { CourseProvider, useCourse } from './state/CourseContext';
import FocusStudyView from './views/FocusStudyView';
import CommandPalette from './components/ui/CommandPalette';
import DiagnosticModal from './components/ui/DiagnosticModal';
import FsrsReviewModal from './components/ui/FsrsReviewModal';
import SelfHelpModal from './components/ui/SelfHelpModal';
import Icon, { type IconName } from './components/ui/Icon';
import { Bar, Modal, ProgressRing } from './components/ui/Primitives';
import SymbolsDrawer, { type AssistantTab } from './components/ui/SymbolsDrawer';
import { LEVEL_TITLES } from './lib/gamification';
import type { DiagnosticResult } from './lib/diagnostic';
import { ASK_TUTOR_EVENT, type AskTutorEventDetail } from './lib/tutorBridge';
import type { QuickSearchItem } from './lib/quickSearch';
import type { Scene3DKind } from './components/labs/scene3dConfig';
import type { TutorContext } from './lib/tutorAi';

const Dashboard = lazy(() => import('./views/Dashboard'));
const MapView = lazy(() => import('./views/MapView'));
const LessonView = lazy(() => import('./views/LessonView'));
const PracticeView = lazy(() => import('./views/PracticeView'));
const ExamView = lazy(() => import('./views/ExamView'));
const ProgressView = lazy(() => import('./views/ProgressView'));
const PlanView = lazy(() => import('./views/PlanView'));
const LabView = lazy(() => import('./views/LabView'));
const StepsPracticeView = lazy(() => import('./views/StepsPracticeView'));
const Cinema3DTutorView = lazy(() => import('./views/Cinema3DTutorView'));
const MathWorkbench = lazy(() => import('./components/MathWorkbench'));
const CourseStudioView = lazy(() => import('./views/CourseStudioView'));
const WelcomeView = lazy(() => import('./views/WelcomeView'));

interface NavItem {
  view: ViewName;
  label: string;
  icon: IconName;
  hint: string;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { view: 'welcome', label: 'Inicio / Guía', icon: 'compass', hint: 'Presentación y primeros pasos' },
  { view: 'dashboard', label: 'Hoy', icon: 'home', hint: 'Tu paso del día' },
  { view: 'courses', label: 'Materias / PDF', icon: 'book', hint: 'Subí tu material o cambiá carrera' },
  { view: 'cinema', label: 'Láser 3D + Chat', icon: 'laser', hint: 'Fórmula de costado y tutor' },
  { view: 'map', label: 'Mapa de unidades', icon: 'map', hint: 'Tus temas en orden exacto' },
  { view: 'exercises', label: 'Practicar', icon: 'route', hint: 'Sprint 10–100 verificados' },
  { view: 'exam', label: 'Simulacros', icon: 'trophy', hint: 'Parciales e ingreso' }
];

const EXTRA_NAV_ITEMS: NavItem[] = [
  { view: 'lab', label: 'Simuladores 2D & Mafs', icon: 'flask', hint: 'Gráficas y bancos clásicos' },
  { view: 'practice', label: 'Chequeo rápido', icon: 'target', hint: '10 preguntas cortas' },
  { view: 'plan', label: 'Plan 60 días', icon: 'calendar', hint: 'Semana a semana' },
  { view: 'progress', label: 'Progreso y logros', icon: 'chart', hint: 'Estadísticas y rachas' }
];

const MOBILE_ITEMS: NavItem[] = [
  { view: 'dashboard', label: 'Hoy', icon: 'home', hint: 'Hoy' },
  { view: 'cinema', label: 'Láser 3D', icon: 'laser', hint: 'Láser 3D' },
  { view: 'map', label: 'Mapa', icon: 'map', hint: 'Mapa' },
  { view: 'exercises', label: 'Practicar', icon: 'route', hint: 'Practicar' },
  { view: 'exam', label: 'Simulacros', icon: 'trophy', hint: 'Simulacros' }
];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'compact' : ''}`}>
      <div className="brand-mark">
        <span>R</span>
        <span>P</span>
      </div>
      {!compact ? (
        <div className="brand-copy">
          <strong>Ratio<span>Prima</span></strong>
          <small>Estudio Láser 3D · Matemática</small>
        </div>
      ) : null}
    </div>
  );
}

function SideNav({
  collapsed,
  onToggleCollapse,
  onOpenDiagnostic
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenDiagnostic: () => void;
}) {
  const { route, navigate, level, state } = useLearning();
  const { activeCourse } = useCourse();
  const [moreOpen, setMoreOpen] = useState(false);
  const extraActive = EXTRA_NAV_ITEMS.some((item) => route.view === item.view);
  return (
    <aside className={`side-nav ${collapsed ? 'collapsed' : ''}`}>
      <div className="side-nav-top">
        <div className="side-brand-row">
          <Brand compact={collapsed} />
          <button
            type="button"
            className="side-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expandir menú lateral' : 'Contraer menú para ver más grande'}
            aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
          >
            {collapsed ? '»' : '«'}
          </button>
        </div>
        {!collapsed ? (
          <>
            <button
              type="button"
              className="side-active-course"
              onClick={() => navigate('courses')}
              title="Cambiar de carrera/materia o subir un PDF nuevo"
            >
              <span className="side-active-course-tag">Materia activa</span>
              <strong>{activeCourse.shortTitle}</strong>
              <small>{activeCourse.units.length} unidades · cambiar →</small>
            </button>
            <div className="side-level">
              <div className="side-level-row">
                <span>Nivel {level.level}</span>
                <em>{level.title}</em>
              </div>
              <Bar value={level.percent} color="#22d3ee" height={5} />
              <div className="side-level-xp">{state.xp} XP · {level.remaining > 0 ? `faltan ${level.remaining}` : 'máximo'}</div>
            </div>
          </>
        ) : null}
      </div>

      <nav className="side-links" aria-label="Navegación principal">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const active = route.view === item.view || (route.view === 'lesson' && item.view === 'map');
          return (
            <button
              key={item.view}
              className={`side-link ${active ? 'active' : ''}`}
              onClick={() => navigate(item.view)}
              title={`${item.label} — ${item.hint}`}
            >
              <span className="side-link-icon"><Icon name={item.icon} size={18} /></span>
              {!collapsed ? (
                <>
                  <span className="side-link-copy">
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </span>
                  <span className="side-link-arrow"><Icon name="chevron" size={13} /></span>
                </>
              ) : null}
            </button>
          );
        })}

        {!collapsed ? (
          <div className="side-more-group">
            <button
              type="button"
              className={`side-more-toggle ${moreOpen || extraActive ? 'open' : ''}`}
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen || extraActive}
            >
              <span>Más herramientas</span>
              <span className="side-more-caret">{moreOpen || extraActive ? '−' : '+'}</span>
            </button>
            {moreOpen || extraActive ? (
              <div className="side-more-list">
                {EXTRA_NAV_ITEMS.map((item) => {
                  const active = route.view === item.view;
                  return (
                    <button
                      key={item.view}
                      className={`side-link compact-extra ${active ? 'active' : ''}`}
                      onClick={() => navigate(item.view)}
                      title={`${item.label} — ${item.hint}`}
                    >
                      <span className="side-link-icon"><Icon name={item.icon} size={15} /></span>
                      <span className="side-link-copy">
                        <strong>{item.label}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </nav>

      <div className="side-nav-bottom">
        <button
          type="button"
          className="side-link"
          onClick={onOpenDiagnostic}
          title="Diagnóstico 3 min — detectá tu nivel y tema ideal"
        >
          <span className="side-link-icon"><Icon name="target" size={18} /></span>
          {!collapsed ? (
            <>
              <span className="side-link-copy">
                <strong>Diagnóstico 3 min</strong>
                <small>Tu ruta personalizada</small>
              </span>
              <span className="side-link-arrow"><Icon name="arrow" size={13} /></span>
            </>
          ) : null}
        </button>
        <button
          type="button"
          className={`side-link legacy ${route.view === 'workbench' ? 'active' : ''}`}
          onClick={() => navigate('workbench')}
          title="Modo avanzado — REPL y demostraciones"
        >
          <span className="side-link-icon"><Icon name="flask" size={18} /></span>
          {!collapsed ? (
            <>
              <span className="side-link-copy">
                <strong>Modo avanzado</strong>
                <small>REPL y demostraciones</small>
              </span>
              <span className="side-link-arrow"><Icon name="arrow" size={13} /></span>
            </>
          ) : null}
        </button>
        {!collapsed ? (
          <div className="side-foot">
            <Icon name="laser" size={13} />
            <span>RatioPrima · aprender pensando</span>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function TopHUD({
  onOpenDrawer,
  onOpenSearch,
  onOpenDiagnostic,
  onOpenSelfHelp,
  theme,
  onToggleTheme
}: {
  onOpenDrawer: (tab: AssistantTab) => void;
  onOpenSearch: () => void;
  onOpenDiagnostic: () => void;
  onOpenSelfHelp: () => void;
  theme: 'paper' | 'graphite';
  onToggleTheme: () => void;
}) {
  const { state, level, streak, planDay, navigate, toggleSound, toggleLaser } = useLearning();
  const dailyPercent = Math.min(100, Math.round((state.daily.xp / Math.max(1, state.daily.goal)) * 100));

  return (
    <header className="top-hud">
      <div className="top-hud-mobile">
        <div className="top-hud-mobile-left">
          <Brand compact />
          <span className="top-hud-day">Día {planDay}</span>
        </div>
        <div className="top-hud-mobile-actions">
          <button
            type="button"
            className="icon-button"
            onClick={onOpenSearch}
            aria-label="Buscar en RatioPrima"
            title="Buscar (Ctrl+K)"
          >
            <Icon name="compass" size={15} />
          </button>
          <button
            type="button"
            className="hud-chat-btn mobile"
            onClick={() => onOpenDrawer('tutor')}
            aria-label="Abrir chat exclusivo de matemática"
          >
            <Icon name="brain" size={14} />
            <span>Chat Mate</span>
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onOpenDrawer('dictionary')}
            aria-label="Abrir diccionario y símbolos"
            title="Diccionario"
          >
            <span aria-hidden="true" style={{ fontWeight: 700 }}>∈</span>
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onToggleTheme}
            aria-label={theme === 'graphite' ? 'Cambiar a modo claro Cuaderno' : 'Cambiar a modo oscuro Láser'}
            title={theme === 'graphite' ? 'Modo Cuaderno' : 'Modo Láser'}
          >
            {theme === 'graphite' ? '☀' : '☾'}
          </button>
        </div>
      </div>

      <div className="top-hud-left">
        <button className="hud-chip hud-xp" onClick={() => navigate('progress')} title="Ver progreso">
          <span className="hud-icon"><Icon name="bolt" size={15} /></span>
          <span className="hud-text"><strong>Nivel {level.level}</strong><small>{state.xp} XP · {level.title}</small></span>
        </button>
        <button className="hud-chip hud-streak" onClick={() => navigate('progress')} title="Racha de días">
          <span className="hud-icon"><Icon name="flame" size={15} /></span>
          <span className="hud-text"><strong>{streak} {streak === 1 ? 'día' : 'días'}</strong><small>racha</small></span>
        </button>
        <button className="hud-goal" onClick={() => navigate('exercises')} title={`Meta diaria: ${state.daily.xp}/${state.daily.goal} XP`}>
          <ProgressRing value={dailyPercent} size={38} stroke={4} color="#34d399">
            <span className="hud-goal-value">{dailyPercent}%</span>
          </ProgressRing>
          <span className="hud-goal-copy">
            <strong>Meta diaria</strong>
            <small>{state.daily.xp}/{state.daily.goal} XP</small>
          </span>
        </button>
      </div>

      <div className="top-hud-right">
        <button
          type="button"
          className="hud-selfhelp-btn"
          onClick={onOpenSelfHelp}
          title="Kit de Auto-Ayuda: protocolo SOS, machete rápido, Pomodoro y checklist"
          aria-label="Abrir Kit de Auto-Ayuda"
        >
          <span>¿Te trabaste? Ayuda</span>
        </button>
        <button
          type="button"
          className="hud-symbols-btn"
          onClick={onOpenDiagnostic}
          title="Diagnóstico inicial de 3 minutos (6 preguntas)"
          aria-label="Abrir Diagnóstico 3 min"
        >
          <Icon name="target" size={14} />
          <span>Diagnóstico 3 min</span>
        </button>
        <button
          type="button"
          className="hud-search-btn"
          onClick={onOpenSearch}
          title="Buscar misiones, símbolos o diccionario (Ctrl+K)"
          aria-label="Buscar en RatioPrima"
        >
          <Icon name="compass" size={14} />
          <span>Buscar</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          type="button"
          className="hud-chat-btn"
          onClick={() => onOpenDrawer('tutor')}
          title="Abrir Chat Exclusivo de Matemática"
          aria-label="Abrir Chat Matemático"
        >
          <Icon name="brain" size={15} />
          <span>Chat Matemático</span>
        </button>

        <button
          type="button"
          className="hud-symbols-btn"
          onClick={() => onOpenDrawer('dictionary')}
          title="Diccionario con historia y símbolos (Pág. 2)"
          aria-label="Abrir diccionario y símbolos"
        >
          <span className="hud-symbols-glyph" aria-hidden="true">∈ ∀</span>
          <span>Diccionario</span>
        </button>

        <div className="hud-toggles">
          <button
            className={`icon-button ${state.settings.laser ? 'on' : ''}`}
            onClick={toggleLaser}
            title={state.settings.laser ? 'Ocultar haces láser' : 'Mostrar haces láser'}
            aria-label={state.settings.laser ? 'Ocultar haces láser' : 'Mostrar haces láser'}
            aria-pressed={state.settings.laser}
          >
            <Icon name="laser" size={16} />
          </button>
          <button
            className={`icon-button ${state.settings.sound ? 'on' : ''}`}
            onClick={toggleSound}
            title={state.settings.sound ? 'Silenciar' : 'Activar sonido'}
            aria-label={state.settings.sound ? 'Silenciar efectos de sonido' : 'Activar efectos de sonido'}
            aria-pressed={state.settings.sound}
          >
            <Icon name={state.settings.sound ? 'sound' : 'mute'} size={16} />
          </button>
          <button
            type="button"
            className="chip theme-toggle-chip"
            onClick={onToggleTheme}
            title={theme === 'graphite' ? 'Cambiar a modo claro Cuaderno' : 'Cambiar a modo oscuro Láser'}
            aria-label={theme === 'graphite' ? 'Cambiar a modo claro Cuaderno' : 'Cambiar a modo oscuro Láser'}
          >
            {theme === 'graphite' ? '☀ Modo Cuaderno' : '☾ Modo Láser'}
          </button>
        </div>
      </div>
    </header>
  );
}

function MobileNav() {
  const { route, navigate } = useLearning();
  const [moreOpen, setMoreOpen] = useState(false);
  const extraActive = EXTRA_NAV_ITEMS.some((item) => route.view === item.view);

  return (
    <>
      {moreOpen ? (
        <div className="mobile-more-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="mobile-more-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Más herramientas">
            <div className="mobile-more-head">
              <strong>Más herramientas</strong>
              <button type="button" className="icon-button" onClick={() => setMoreOpen(false)} aria-label="Cerrar menú">✕</button>
            </div>
            <div className="mobile-more-list">
              {EXTRA_NAV_ITEMS.map((item) => {
                const active = route.view === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    className={`mobile-more-item ${active ? 'active' : ''}`}
                    onClick={() => {
                      navigate(item.view);
                      setMoreOpen(false);
                    }}
                  >
                    <Icon name={item.icon} size={17} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className={`mobile-more-item ${route.view === 'workbench' ? 'active' : ''}`}
                onClick={() => {
                  navigate('workbench');
                  setMoreOpen(false);
                }}
              >
                <Icon name="flask" size={17} />
                <span>
                  <strong>Modo avanzado</strong>
                  <small>REPL y demostraciones</small>
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <nav className="mobile-nav" aria-label="Navegación móvil">
        {MOBILE_ITEMS.map((item) => {
          const active = route.view === item.view || (route.view === 'lesson' && item.view === 'map');
          return (
            <button
              key={item.view}
              type="button"
              className={`mobile-link ${active ? 'active' : ''}`}
              onClick={() => {
                setMoreOpen(false);
                navigate(item.view);
              }}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-link ${moreOpen || extraActive ? 'active' : ''}`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-label="Más herramientas"
        >
          <Icon name="menu" size={19} />
          <span>Más</span>
        </button>
      </nav>
    </>
  );
}

function Toasts() {
  const { toasts } = useLearning();
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tone}`}>
          <span className="toast-icon">
            <Icon name={toast.tone === 'xp' ? 'bolt' : toast.tone === 'warning' ? 'bulb' : toast.tone === 'success' ? 'check' : 'star'} size={16} />
          </span>
          <div>
            <strong>{toast.title}</strong>
            {toast.detail ? <span>{toast.detail}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function LevelUpModal() {
  const { levelUp, level, dismissLevelUp, navigate } = useLearning();
  const title = levelUp ? LEVEL_TITLES[levelUp - 1] ?? 'Leyenda' : '';
  return (
    <Modal
      open={levelUp !== null}
      title="¡Subiste de nivel!"
      onClose={dismissLevelUp}
      footer={
        <div className="question-actions">
          <button className="btn btn-ghost" onClick={dismissLevelUp}>Seguir estudiando</button>
          <button className="btn btn-primary" onClick={() => { dismissLevelUp(); navigate('progress'); }}>
            <Icon name="chart" size={15} /> Ver progreso
          </button>
        </div>
      }
    >
      <div className="levelup-body">
        <div className="levelup-orb">
          <span>Nv.</span>
          <strong>{levelUp ?? level.level}</strong>
        </div>
        <h3>{title}</h3>
        <p>Tu constancia está dando frutos. Nuevos desafíos, nuevas misiones y más XP te esperan.</p>
        <div className="levelup-stats">
          <span><Icon name="bolt" size={14} /> {level.level} · nivel actual</span>
          <span><Icon name="star" size={14} /> {Number(level.percent.toFixed(1))}% al siguiente</span>
        </div>
      </div>
    </Modal>
  );
}

function ViewFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        minHeight: '260px',
        opacity: 0.78,
        fontSize: '14px'
      }}
    >
      <span className="ai-ex-spinner" aria-hidden="true" />
      <span>Cargando vista…</span>
    </div>
  );
}

function RoutedView({
  cinemaScene,
  onOpenDiagnostic,
  onOpenSelfHelp
}: {
  cinemaScene: Scene3DKind;
  onOpenDiagnostic: () => void;
  onOpenSelfHelp: () => void;
}) {
  const { route, navigate } = useLearning();
  let viewNode: React.ReactNode;
  switch (route.view) {
    case 'welcome':
      viewNode = (
        <WelcomeView
          onOpenDiagnostic={onOpenDiagnostic}
          onOpenSelfHelp={onOpenSelfHelp}
        />
      );
      break;
    case 'map':
      viewNode = <MapView />;
      break;
    case 'lesson':
      viewNode = <LessonView />;
      break;
    case 'practice':
      viewNode = <PracticeView />;
      break;
    case 'steps':
    case 'exercises':
      viewNode = <StepsPracticeView />;
      break;
    case 'cinema':
      viewNode = <Cinema3DTutorView initialScene={cinemaScene} />;
      break;
    case 'exam':
      viewNode = <ExamView />;
      break;
    case 'progress':
      viewNode = <ProgressView />;
      break;
    case 'plan':
      viewNode = <PlanView />;
      break;
    case 'lab':
      viewNode = <LabView />;
      break;
    case 'workbench':
      viewNode = <MathWorkbench onBack={() => navigate('dashboard')} />;
      break;
    case 'courses':
      viewNode = <CourseStudioView />;
      break;
    case 'dashboard':
    default:
      viewNode = <Dashboard />;
      break;
  }
  return <Suspense fallback={<ViewFallback />}>{viewNode}</Suspense>;
}

function Splash() {
  return (
    <div className="splash">
      <div className="splash-orb">
        <div className="splash-ring" />
        <Brand compact />
      </div>
      <p>Cargando tu estudio láser 3D…</p>
      <div className="splash-bar"><span /></div>
    </div>
  );
}

function Shell() {
  const { ready, route, navigate, openLesson, pushToast } = useLearning();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<AssistantTab>('tutor');
  const [drawerQuery, setDrawerQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [fsrsOpen, setFsrsOpen] = useState(false);
  const [diagnosticOpen, setDiagnosticOpen] = useState(false);
  const [selfHelpOpen, setSelfHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cinemaScene, setCinemaScene] = useState<Scene3DKind>('sets3d');
  const [tutorScene, setTutorScene] = useState<Scene3DKind>('sets3d');
  const [tutorContext, setTutorContext] = useState<TutorContext | undefined>(undefined);
  const [externalPrompt, setExternalPrompt] = useState<{ id: number; text: string } | null>(null);
  const [manualCollapse, setManualCollapse] = useState<boolean | null>(null);
  const [theme, setTheme] = useState<'paper' | 'graphite'>(() => {
    if (typeof window === 'undefined') return 'graphite';
    const saved = window.localStorage.getItem('ratioprima_theme_v2');
    return saved === 'paper' ? 'paper' : 'graphite';
  });
  const mainRef = useRef<HTMLElement | null>(null);
  const viewKey = useMemo(() => `${route.view}-${route.lessonId ?? ''}`, [route]);
  const autoCollapse = route.view === 'lesson' || route.view === 'cinema';
  const sidebarCollapsed = manualCollapse ?? autoCollapse;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('ratioprima_theme_v2', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    const onOpenFsrs = () => setFsrsOpen(true);
    window.addEventListener('keydown', onShortcut);
    window.addEventListener('ratioprima:open-fsrs', onOpenFsrs);
    return () => {
      window.removeEventListener('keydown', onShortcut);
      window.removeEventListener('ratioprima:open-fsrs', onOpenFsrs);
    };
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<AskTutorEventDetail>).detail ?? {};
      if (detail.scene) setTutorScene(detail.scene);
      if (detail.context) setTutorContext(detail.context);
      setDrawerTab(detail.tab ?? 'tutor');
      setDrawerQuery('');
      setDrawerOpen(true);
      if (detail.prompt) {
        setExternalPrompt({ id: Date.now(), text: detail.prompt });
      }
    };
    window.addEventListener(ASK_TUTOR_EVENT, handler);
    return () => window.removeEventListener(ASK_TUTOR_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    const raf = requestAnimationFrame(resetScroll);
    mainRef.current?.focus({ preventScroll: true });
    return () => cancelAnimationFrame(raf);
  }, [ready, viewKey]);

  const openDrawer = (tab: AssistantTab) => {
    setDrawerTab(tab);
    setDrawerQuery('');
    setDrawerOpen(true);
  };

  const handleSearchSelect = (item: QuickSearchItem) => {
    setSearchOpen(false);
    if (item.kind === 'view' && item.view) {
      navigate(item.view);
    } else if (item.kind === 'scene' && item.scene) {
      setCinemaScene(item.scene);
      navigate('cinema');
    } else if (item.kind === 'fsrs') {
      setFsrsOpen(true);
    } else if (item.kind === 'lesson' && item.lessonId) {
      openLesson(item.lessonId);
    } else if (item.kind === 'symbol') {
      setDrawerTab('symbols');
      setDrawerQuery(item.symbol ?? '');
      setDrawerOpen(true);
    } else if (item.kind === 'dictionary') {
      setDrawerTab('dictionary');
      setDrawerQuery(item.title);
      setDrawerOpen(true);
    }
  };

  if (!ready) return <Splash />;

  const isFocusRoute = route.view === 'dashboard' || route.view === 'cinema';

  const closeMenuAndGo = (view: ViewName) => {
    setMenuOpen(false);
    navigate(view);
  };

  const handleDiagnosticComplete = (result: DiagnosticResult) => {
    setCinemaScene(result.recommendedScene);
    setDiagnosticOpen(false);
    navigate('cinema');
    pushToast({
      title: `Ruta lista · ${result.levelLabel}`,
      detail: `Arrancamos por ${result.recommendedTopicLabel}`,
      tone: 'success'
    });
  };

  if (isFocusRoute) {
    return (
      <div className="focus-root">
        <FocusStudyView
          initialScene={route.view === 'cinema' ? cinemaScene : undefined}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'graphite' ? 'paper' : 'graphite'))}
          onOpenPractice={() => navigate('exercises')}
        />

        {menuOpen ? (
          <div className="focus-menu-backdrop" onClick={() => setMenuOpen(false)} role="presentation">
            <nav className="focus-menu-drawer" aria-label="Menú de RatioPrima" onClick={(e) => e.stopPropagation()}>
              <div className="focus-menu-head">
                <Brand />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Cerrar menú"
                >
                  ✕
                </button>
              </div>
              <div className="focus-menu-section">
                <span className="focus-mini-label">Estudiar</span>
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const active = route.view === item.view;
                  return (
                    <button
                      key={item.view}
                      type="button"
                      className={`focus-menu-link ${active ? 'active' : ''}`}
                      onClick={() => closeMenuAndGo(item.view)}
                    >
                      <Icon name={item.icon} size={17} />
                      <span>
                        <strong>{item.view === 'dashboard' ? 'Modo Foco 3D (Inicio)' : item.label}</strong>
                        <small>{item.hint}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="focus-menu-section">
                <span className="focus-mini-label">Más herramientas</span>
                <button
                  type="button"
                  className="focus-menu-link"
                  onClick={() => {
                    setMenuOpen(false);
                    setDiagnosticOpen(true);
                  }}
                >
                  <Icon name="target" size={17} />
                  <span>
                    <strong>Diagnóstico 3 min</strong>
                    <small>Detectá tu nivel y tema ideal</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="focus-menu-link"
                  onClick={() => {
                    setMenuOpen(false);
                    setFsrsOpen(true);
                  }}
                >
                  <Icon name="clock" size={17} />
                  <span>
                    <strong>Repasos FSRS</strong>
                    <small>Tarjetas para recordar</small>
                  </span>
                </button>
                {EXTRA_NAV_ITEMS.map((item) => (
                  <button
                    key={item.view}
                    type="button"
                    className="focus-menu-link"
                    onClick={() => closeMenuAndGo(item.view)}
                  >
                    <Icon name={item.icon} size={17} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  className="focus-menu-link"
                  onClick={() => closeMenuAndGo('workbench')}
                >
                  <Icon name="flask" size={17} />
                  <span>
                    <strong>Modo avanzado</strong>
                    <small>REPL y demostraciones</small>
                  </span>
                </button>
              </div>
            </nav>
          </div>
        ) : null}

        <Toasts />
        <LevelUpModal />
        <DiagnosticModal
          open={diagnosticOpen}
          onClose={() => setDiagnosticOpen(false)}
          onComplete={handleDiagnosticComplete}
        />
        <FsrsReviewModal open={fsrsOpen} onClose={() => setFsrsOpen(false)} />
      <SelfHelpModal
        open={selfHelpOpen}
        onClose={() => setSelfHelpOpen(false)}
        onOpenTutor={() => openDrawer('tutor')}
        onOpenSymbols={() => openDrawer('symbols')}
        onOpenDiagnostic={() => setDiagnosticOpen(true)}
      />
        <CommandPalette
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelect={handleSearchSelect}
        />
        <SymbolsDrawer
          open={drawerOpen}
          initialTab={drawerTab}
          initialQuery={drawerQuery}
          scene={tutorScene}
          context={tutorContext}
          externalPrompt={externalPrompt}
          onClose={() => setDrawerOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="app-bg" aria-hidden="true">
        <span className="bg-grid" />
        <span className="bg-glow bg-glow-1" />
        <span className="bg-glow bg-glow-2" />
      </div>
      <SideNav
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setManualCollapse(!sidebarCollapsed)}
        onOpenDiagnostic={() => setDiagnosticOpen(true)}
      />
      <div className="app-main">
        <TopHUD
          onOpenDrawer={openDrawer}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenDiagnostic={() => setDiagnosticOpen(true)}
          onOpenSelfHelp={() => setSelfHelpOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'graphite' ? 'paper' : 'graphite'))}
        />
        <main ref={mainRef} className="app-content" key={viewKey} tabIndex={-1}>
          <RoutedView
            cinemaScene={cinemaScene}
            onOpenDiagnostic={() => setDiagnosticOpen(true)}
            onOpenSelfHelp={() => setSelfHelpOpen(true)}
          />
        </main>
        <footer className="app-footer">
          <span>RatioPrima · estudio interactivo 3D para matemática del ingreso 2027</span>
          <span>8 mundos · 32 misiones · tutor socrático exclusivo de matemática</span>
        </footer>
      </div>
      <MobileNav />
      <Toasts />
      <LevelUpModal />
      <DiagnosticModal
        open={diagnosticOpen}
        onClose={() => setDiagnosticOpen(false)}
        onComplete={handleDiagnosticComplete}
      />
      <FsrsReviewModal open={fsrsOpen} onClose={() => setFsrsOpen(false)} />
      <SelfHelpModal
        open={selfHelpOpen}
        onClose={() => setSelfHelpOpen(false)}
        onOpenTutor={() => openDrawer('tutor')}
        onOpenSymbols={() => openDrawer('symbols')}
        onOpenDiagnostic={() => setDiagnosticOpen(true)}
      />
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSearchSelect}
      />
      <SymbolsDrawer
        open={drawerOpen}
        initialTab={drawerTab}
        initialQuery={drawerQuery}
        scene={tutorScene}
        context={tutorContext}
        externalPrompt={externalPrompt}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <CourseProvider>
      <LearningProvider>
        <Shell />
      </LearningProvider>
    </CourseProvider>
  );
}
