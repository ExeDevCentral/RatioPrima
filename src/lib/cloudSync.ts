import {
  normalizeState,
  type DayLog,
  type ExamResult,
  type ProgressState,
  type QuestionStat
} from './gamification.ts';

export interface CloudSyncConfig {
  url: string;
  anonKey: string;
  table: string;
}

export interface CloudPushParams {
  userId: string;
  accessToken: string;
  state: ProgressState;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

export interface CloudPullParams {
  userId: string;
  accessToken: string;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

export interface CloudPushResult {
  ok: boolean;
  error?: string;
}

export interface CloudPullResult {
  ok: boolean;
  state: ProgressState | null;
  updatedAt?: string;
  error?: string;
}

const DEFAULT_TABLE = 'ratioprima_progress';

function readEnvValue(
  key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY',
  override?: Record<string, string | undefined>
): string {
  if (override && key in override) {
    return (override[key] ?? '').trim();
  }
  const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  if (viteEnv && typeof viteEnv[key] === 'string') {
    return viteEnv[key]!.trim();
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key]!.trim();
  }
  return '';
}

export function getCloudSyncConfig(
  env?: Record<string, string | undefined>
): CloudSyncConfig | null {
  const rawUrl = readEnvValue('VITE_SUPABASE_URL', env);
  const anonKey = readEnvValue('VITE_SUPABASE_ANON_KEY', env);
  if (!rawUrl || !anonKey) return null;
  if (!/^https?:\/\//i.test(rawUrl)) return null;
  return {
    url: rawUrl.replace(/\/+$/, ''),
    anonKey,
    table: DEFAULT_TABLE
  };
}

export function isCloudSyncConfigured(env?: Record<string, string | undefined>): boolean {
  return getCloudSyncConfig(env) !== null;
}

function uniqueUnion(a: string[], b: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...a, ...b]) {
    if (!seen.has(item)) {
      seen.add(item);
      merged.push(item);
    }
  }
  return merged;
}

function mergeLessonBest(
  local: Record<string, number>,
  remote: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = { ...local };
  for (const [lessonId, score] of Object.entries(remote)) {
    merged[lessonId] = Math.max(merged[lessonId] ?? 0, score);
  }
  return merged;
}

function mergeQuestionStats(
  local: Record<string, QuestionStat>,
  remote: Record<string, QuestionStat>
): Record<string, QuestionStat> {
  const merged: Record<string, QuestionStat> = { ...local };
  for (const [questionId, stat] of Object.entries(remote)) {
    const prev = merged[questionId];
    if (!prev) {
      merged[questionId] = { attempts: stat.attempts, correct: stat.correct };
      continue;
    }
    const attempts = Math.max(prev.attempts, stat.attempts);
    const correct = Math.min(attempts, Math.max(prev.correct, stat.correct));
    merged[questionId] = { attempts, correct };
  }
  return merged;
}

function mergeDayLogs(
  local: Record<string, DayLog>,
  remote: Record<string, DayLog>
): Record<string, DayLog> {
  const merged: Record<string, DayLog> = { ...local };
  for (const [date, log] of Object.entries(remote)) {
    const prev = merged[date];
    if (!prev) {
      merged[date] = { ...log };
      continue;
    }
    merged[date] = {
      date,
      xp: Math.max(prev.xp, log.xp),
      lessons: Math.max(prev.lessons, log.lessons),
      questions: Math.max(prev.questions, log.questions),
      correct: Math.max(prev.correct, log.correct)
    };
  }
  return merged;
}

function mergeExamResults(local: ExamResult[], remote: ExamResult[]): ExamResult[] {
  const byKey = new Map<string, ExamResult>();
  for (const exam of [...local, ...remote]) {
    const key = `${exam.id}|${exam.date}|${exam.score}|${exam.total}`;
    if (!byKey.has(key)) {
      byKey.set(key, exam);
    }
  }
  return Array.from(byKey.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30);
}

function pickLatestDate(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b;
}

function pickEarliestDate(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a <= b ? a : b;
}

export function mergeProgressStates(
  localRaw: ProgressState,
  remoteRaw: ProgressState
): ProgressState {
  const local = normalizeState(localRaw);
  const remote = normalizeState(remoteRaw);

  const lastActiveDay = pickLatestDate(local.lastActiveDay, remote.lastActiveDay);
  const remoteIsNewer =
    remote.lastActiveDay !== null &&
    (local.lastActiveDay === null || remote.lastActiveDay > local.lastActiveDay);

  const streak =
    local.lastActiveDay === remote.lastActiveDay
      ? Math.max(local.streak, remote.streak)
      : remoteIsNewer
        ? remote.streak
        : local.streak;

  const daily =
    local.daily.date === remote.daily.date
      ? {
          date: local.daily.date,
          xp: Math.max(local.daily.xp, remote.daily.xp),
          lessons: Math.max(local.daily.lessons, remote.daily.lessons),
          questions: Math.max(local.daily.questions, remote.daily.questions),
          correct: Math.max(local.daily.correct, remote.daily.correct),
          goal: Math.max(local.daily.goal, remote.daily.goal)
        }
      : remote.daily.date > local.daily.date
        ? { ...remote.daily }
        : { ...local.daily };

  return normalizeState({
    version: Math.max(local.version, remote.version),
    xp: Math.max(local.xp, remote.xp),
    coins: Math.max(local.coins, remote.coins),
    streak,
    bestStreak: Math.max(local.bestStreak, remote.bestStreak, streak),
    lastActiveDay,
    startDate: pickEarliestDate(local.startDate, remote.startDate),
    completedLessons: uniqueUnion(local.completedLessons, remote.completedLessons),
    lessonBest: mergeLessonBest(local.lessonBest, remote.lessonBest),
    questionStats: mergeQuestionStats(local.questionStats, remote.questionStats),
    badges: uniqueUnion(local.badges, remote.badges),
    daily,
    days: mergeDayLogs(local.days, remote.days),
    perfectQuizzes: Math.max(local.perfectQuizzes, remote.perfectQuizzes),
    totalQuizzes: Math.max(local.totalQuizzes, remote.totalQuizzes),
    examResults: mergeExamResults(local.examResults, remote.examResults),
    settings: remoteIsNewer ? { ...remote.settings } : { ...local.settings }
  });
}

export async function pushCloudProgress({
  userId,
  accessToken,
  state,
  fetchImpl = fetch,
  env
}: CloudPushParams): Promise<CloudPushResult> {
  const config = getCloudSyncConfig(env);
  if (!config) {
    return { ok: false, error: 'Cloud Sync no configurado (faltan credenciales Supabase).' };
  }
  if (!userId.trim() || !accessToken.trim()) {
    return { ok: false, error: 'Falta sesión autenticada para sincronizar.' };
  }

  try {
    const response = await fetchImpl(
      `${config.url}/rest/v1/${config.table}?on_conflict=user_id`,
      {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          user_id: userId,
          state: normalizeState(state),
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!response.ok) {
      return { ok: false, error: `Error Supabase (${response.status})` };
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Error de red al guardar en la nube.'
    };
  }
}

export async function pullCloudProgress({
  userId,
  accessToken,
  fetchImpl = fetch,
  env
}: CloudPullParams): Promise<CloudPullResult> {
  const config = getCloudSyncConfig(env);
  if (!config) {
    return {
      ok: false,
      state: null,
      error: 'Cloud Sync no configurado (faltan credenciales Supabase).'
    };
  }
  if (!userId.trim() || !accessToken.trim()) {
    return {
      ok: false,
      state: null,
      error: 'Falta sesión autenticada para descargar progreso.'
    };
  }

  try {
    const query = `user_id=eq.${encodeURIComponent(userId)}&select=state,updated_at&limit=1`;
    const response = await fetchImpl(`${config.url}/rest/v1/${config.table}?${query}`, {
      method: 'GET',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      return { ok: false, state: null, error: `Error Supabase (${response.status})` };
    }

    const rows = (await response.json()) as Array<{
      state?: Partial<ProgressState>;
      updated_at?: string;
    }>;

    if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.state) {
      return { ok: true, state: null };
    }

    return {
      ok: true,
      state: normalizeState(rows[0].state),
      updatedAt: rows[0].updated_at
    };
  } catch (error) {
    return {
      ok: false,
      state: null,
      error: error instanceof Error ? error.message : 'Error de red al leer desde la nube.'
    };
  }
}
