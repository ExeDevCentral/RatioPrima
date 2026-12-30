import { ALL_LESSONS, WORLDS } from '../data/curriculum.ts';
import { MATH_DICTIONARY } from '../data/mathDictionary.ts';
import { MATH_SYMBOLS } from '../data/symbols.ts';
import { SCENE_META, SCENE_ORDER, type Scene3DKind } from '../components/labs/scene3dConfig.ts';
import type { ViewName } from '../state/LearningContext';

export type QuickSearchKind = 'view' | 'lesson' | 'symbol' | 'dictionary' | 'scene' | 'fsrs';

export interface QuickSearchItem {
  id: string;
  kind: QuickSearchKind;
  title: string;
  subtitle: string;
  badge: string;
  keywords: string;
  symbol?: string;
  lessonId?: string;
  view?: ViewName;
  scene?: Scene3DKind;
}

const NAV_ENTRIES: QuickSearchItem[] = [
  { id: 'nav-dashboard', kind: 'view', view: 'dashboard', title: 'Hoy · Panel principal', subtitle: 'Tu paso diario, racha y ruta express de 12 min', badge: 'Vista', keywords: 'inicio hoy dashboard racha express' },
  { id: 'nav-cinema', kind: 'view', view: 'cinema', title: 'Láser 3D + Chat Tutor', subtitle: 'Escenas 3D paso a paso con tutor socrático de matemática', badge: 'Vista', keywords: 'laser 3d cine chat tutor ia gemini escena' },
  { id: 'nav-fsrs', kind: 'fsrs', title: 'Repaso activo FSRS', subtitle: 'Tarjetas de memoria espaciadas para retener conceptos clave', badge: 'Repaso', keywords: 'fsrs repaso tarjetas memoria anclas espaciado recall' },
  { id: 'nav-map', kind: 'view', view: 'map', title: 'Mapa 0 → Ingreso', subtitle: 'Los 8 mundos y 32 misiones ordenadas con prerrequisitos', badge: 'Vista', keywords: 'mapa mundos misiones temario lecciones' },
  { id: 'nav-exercises', kind: 'view', view: 'exercises', title: 'Practicar Nivel 0 → 2', subtitle: '30 ejercicios guiados con diagnóstico de errores', badge: 'Vista', keywords: 'practicar ejercicios pasos simples nivel' },
  { id: 'nav-exam', kind: 'view', view: 'exam', title: 'Simulacros UNR', subtitle: 'Exámenes reales y autoevaluaciones cronometradas', badge: 'Vista', keywords: 'simulacro examen unr 2006 2013 autoevaluacion' },
  { id: 'nav-lab', kind: 'view', view: 'lab', title: 'Simuladores 2D y Mafs', subtitle: 'Gráficas interactivas, parábola, recta y onda seno', badge: 'Vista', keywords: 'lab simulador 2d mafs grafica parabola balanza' },
  { id: 'nav-practice', kind: 'view', view: 'practice', title: 'Chequeo rápido', subtitle: '10 preguntas cortas de repaso activo', badge: 'Vista', keywords: 'chequeo rapido quiz practica preguntas' },
  { id: 'nav-plan', kind: 'view', view: 'plan', title: 'Plan 60 días', subtitle: 'Cronograma diario hasta el examen de ingreso', badge: 'Vista', keywords: 'plan 60 dias calendario cronograma' },
  { id: 'nav-progress', kind: 'view', view: 'progress', title: 'Progreso y auditoría', subtitle: 'Dominio por mundo, logros, rachas y respaldo JSON', badge: 'Vista', keywords: 'progreso logros estadisticas exportar auditoria fsrs' },
  { id: 'nav-workbench', kind: 'view', view: 'workbench', title: 'Modo avanzado · REPL', subtitle: 'Consola simbólica, derivadas, integrales y demostraciones', badge: 'Avanzado', keywords: 'workbench repl terminal demostracion derivada integral calculo' },
];

const SCENE_ENTRIES: QuickSearchItem[] = SCENE_ORDER.map((kind) => ({
  id: `scene-${kind}`,
  kind: 'scene',
  scene: kind,
  title: SCENE_META[kind].title,
  subtitle: SCENE_META[kind].subtitle,
  badge: 'Láser 3D',
  keywords: `${SCENE_META[kind].shortLabel} ${SCENE_META[kind].title} ${SCENE_META[kind].subtitle} 3d laser escena`,
}));

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buildQuickSearchIndex(): QuickSearchItem[] {
  const worldNames = new Map(WORLDS.map((w) => [w.id, w.name]));

  const lessons: QuickSearchItem[] = ALL_LESSONS.map((lesson) => ({
    id: `lesson-${lesson.id}`,
    kind: 'lesson',
    lessonId: lesson.id,
    title: lesson.title,
    subtitle: lesson.tagline,
    badge: worldNames.get(lesson.worldId) ?? 'Misión',
    keywords: `${lesson.title} ${lesson.tagline} ${worldNames.get(lesson.worldId) ?? ''} ${lesson.minutes} min`,
  }));

  const symbols: QuickSearchItem[] = MATH_SYMBOLS.map((sym) => ({
    id: `sym-${sym.symbol}`,
    kind: 'symbol',
    symbol: sym.symbol,
    title: `${sym.symbol}  ${sym.reads}`,
    subtitle: sym.example,
    badge: sym.group === 'conjuntos' ? 'Conjuntos' : sym.group === 'logica' ? 'Lógica' : 'Orden',
    keywords: `${sym.symbol} ${sym.reads} ${sym.example} ${sym.group}`,
  }));

  const dict: QuickSearchItem[] = MATH_DICTIONARY.map((entry) => ({
    id: `dict-${entry.id}`,
    kind: 'dictionary',
    title: entry.term,
    subtitle: entry.creator,
    badge: entry.category,
    keywords: `${entry.term} ${entry.symbol ?? ''} ${entry.creator} ${entry.category} ${entry.definition} ${entry.whyItExists} ${entry.history}`,
  }));

  return [...NAV_ENTRIES, ...SCENE_ENTRIES, ...lessons, ...symbols, ...dict];
}

export function searchQuickIndex(index: QuickSearchItem[], rawQuery: string, limit = 16): QuickSearchItem[] {
  const q = normalizeQuery(rawQuery);
  if (!q) {
    return index.filter((item) => item.kind === 'view' || item.kind === 'fsrs').slice(0, limit);
  }

  const scored: Array<{ item: QuickSearchItem; score: number }> = [];
  for (const item of index) {
    const titleNorm = normalizeQuery(item.title);
    const keyNorm = normalizeQuery(item.keywords);
    const symExact = item.symbol && item.symbol.trim() === rawQuery.trim();

    let score = 0;
    if (symExact) score = 120;
    else if (titleNorm === q) score = 100;
    else if (titleNorm.startsWith(q)) score = 80;
    else if (titleNorm.includes(q)) score = 60;
    else if (keyNorm.includes(q)) score = 30;
    else continue;

    if (item.kind === 'lesson') score += 6;
    if (item.kind === 'view') score += 4;
    if (item.kind === 'symbol') score += 2;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'es'));
  return scored.slice(0, limit).map((s) => s.item);
}
