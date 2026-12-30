import {
  createEmptyCard,
  fsrs,
  Rating,
  type State,
  type Card,
  type Grade
} from 'ts-fsrs';

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

export interface StoredFsrsCard {
  due: string;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: string;
}

export type FsrsDeck = Record<string, StoredFsrsCard>;

const STORAGE_KEY = 'ratioprima_fsrs_deck_v1';
const scheduler = fsrs({ enable_fuzz: false, enable_short_term: true });

const GRADE_MAP: Record<ReviewGrade, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy
};

function toCard(stored: StoredFsrsCard | undefined, now: Date): Card {
  if (!stored) return createEmptyCard(now);
  return {
    due: new Date(stored.due),
    stability: stored.stability,
    difficulty: stored.difficulty,
    scheduled_days: stored.scheduled_days,
    learning_steps: stored.learning_steps ?? 0,
    reps: stored.reps,
    lapses: stored.lapses,
    state: stored.state,
    last_review: stored.last_review ? new Date(stored.last_review) : undefined
  };
}

function fromCard(card: Card): StoredFsrsCard {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : undefined
  };
}

export function formatIntervalLabel(due: Date, now: Date): string {
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  if (days === 1) return '1 día';
  if (days < 30) return `${days} días`;
  const months = Math.round(days / 30);
  return months === 1 ? '1 mes' : `${months} meses`;
}

export function previewReviewIntervals(
  deck: FsrsDeck,
  itemId: string,
  now = new Date()
): Record<ReviewGrade, string> {
  const card = toCard(deck[itemId], now);
  const outcomes = scheduler.repeat(card, now);
  return {
    again: formatIntervalLabel(outcomes[Rating.Again].card.due, now),
    hard: formatIntervalLabel(outcomes[Rating.Hard].card.due, now),
    good: formatIntervalLabel(outcomes[Rating.Good].card.due, now),
    easy: formatIntervalLabel(outcomes[Rating.Easy].card.due, now)
  };
}

export function scheduleReview(
  deck: FsrsDeck,
  itemId: string,
  grade: ReviewGrade,
  now = new Date()
): { deck: FsrsDeck; nextDue: Date; intervalLabel: string } {
  const card = toCard(deck[itemId], now);
  const outcomes = scheduler.repeat(card, now);
  const nextCard = outcomes[GRADE_MAP[grade]].card;
  const nextDeck: FsrsDeck = {
    ...deck,
    [itemId]: fromCard(nextCard)
  };
  return {
    deck: nextDeck,
    nextDue: nextCard.due,
    intervalLabel: formatIntervalLabel(nextCard.due, now)
  };
}

export function getDueItemIds(deck: FsrsDeck, now = new Date()): string[] {
  const nowMs = now.getTime();
  return Object.entries(deck)
    .filter(([, card]) => new Date(card.due).getTime() <= nowMs)
    .sort(([, a], [, b]) => new Date(a.due).getTime() - new Date(b.due).getTime())
    .map(([id]) => id);
}

export function loadFsrsDeck(): FsrsDeck {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as FsrsDeck) : {};
  } catch {
    return {};
  }
}

export function saveFsrsDeck(deck: FsrsDeck): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
  } catch {
    // Ignore storage quota issues in private browsing
  }
}

/** Convierte entradas simples de teclado (-9/8, x=3/4, 2^3, sqrt(9)) a LaTeX para vista previa en vivo. */
export function formatMathInputAsLatex(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let expr = trimmed.replace(/,/g, '.');
  let prefix = '';
  const eqMatch = expr.match(/^([a-zA-Z])\s*=\s*(.+)$/);
  if (eqMatch) {
    prefix = `${eqMatch[1]} = `;
    expr = eqMatch[2].trim();
  }

  // Fracción a/b
  const frac = expr.match(/^(-?)(\d+(?:\.\d+)?)\s*\/\s*(-?)(\d+(?:\.\d+)?)$/);
  if (frac) {
    const sign = (frac[1] === '-') !== (frac[3] === '-') ? '-' : '';
    return `${prefix}${sign}\\frac{${frac[2]}}{${frac[4]}}`;
  }

  // Raíz sqrt(x)
  expr = expr.replace(/sqrt\(([^)]+)\)/gi, '\\sqrt{$1}');
  // Potencias simples a^b
  expr = expr.replace(/(\w+|\([^)]+\))\^(-?\w+)/g, '$1^{$2}');
  // Multiplicación explícita * -> \cdot
  expr = expr.replace(/\*/g, ' \\cdot ');

  return `${prefix}${expr}`;
}
