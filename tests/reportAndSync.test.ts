import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, type ProgressState } from '../src/lib/gamification.ts';
import { buildProgressReportHtml } from '../src/lib/reportPdf.ts';
import {
  getCloudSyncConfig,
  isCloudSyncConfigured,
  mergeProgressStates
} from '../src/lib/cloudSync.ts';

test('buildProgressReportHtml: incluye datos del estudiante, tabla de mundos y escapa XSS', () => {
  const state: ProgressState = {
    ...createInitialState(),
    xp: 480,
    bestStreak: 7,
    startDate: '2026-12-01',
    completedLessons: ['w0-1', 'w0-2', 'w1-1'],
    badges: ['first-step', 'streak-3'],
    questionStats: {
      'q-1': { attempts: 10, correct: 8 }
    },
    examResults: [
      {
        id: 'Simulacro <script>alert("exam")</script>',
        date: '2026-12-15',
        score: 9,
        total: 10,
        passed: true
      }
    ]
  };

  const html = buildProgressReportHtml(state, {
    level: 4,
    levelTitle: 'Analista <script>alert("title")</script>',
    streak: 5,
    planDay: 14,
    worlds: [
      {
        title: 'Nivel 0 <img src=x onerror=alert(1)>',
        masteryPercent: 85,
        completedLessons: 3,
        totalLessons: 4
      },
      {
        title: 'Álgebra Lineal',
        masteryPercent: 40,
        completedLessons: 1,
        totalLessons: 4
      }
    ]
  });

  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('480'));
  assert.ok(html.includes('80%'));
  assert.ok(html.includes('Día 14'));
  assert.ok(html.includes('Álgebra Lineal'));
  assert.ok(!html.includes('<script>alert("title")</script>'));
  assert.ok(!html.includes('<script>alert("exam")</script>'));
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;title&quot;)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
});

test('mergeProgressStates: conserva el mayor XP y une lecciones y logros sin duplicados', () => {
  const local: ProgressState = {
    ...createInitialState(),
    xp: 320,
    coins: 45,
    streak: 2,
    bestStreak: 4,
    lastActiveDay: '2026-12-18',
    startDate: '2026-12-10',
    completedLessons: ['w0-1', 'w0-2'],
    badges: ['first-step', 'quiz-1'],
    lessonBest: { 'w0-1': 80, 'w0-2': 70 },
    examResults: [
      { id: 'sim-1', date: '2026-12-17', score: 7, total: 10, passed: true }
    ]
  };

  const remote: ProgressState = {
    ...createInitialState(),
    xp: 540,
    coins: 30,
    streak: 5,
    bestStreak: 6,
    lastActiveDay: '2026-12-20',
    startDate: '2026-12-05',
    completedLessons: ['w0-2', 'w0-3'],
    badges: ['quiz-1', 'world-1'],
    lessonBest: { 'w0-2': 95, 'w0-3': 100 },
    examResults: [
      { id: 'sim-1', date: '2026-12-17', score: 7, total: 10, passed: true },
      { id: 'sim-2', date: '2026-12-20', score: 9, total: 10, passed: true }
    ]
  };

  const merged = mergeProgressStates(local, remote);

  assert.equal(merged.xp, 540);
  assert.equal(merged.coins, 45);
  assert.equal(merged.streak, 5);
  assert.equal(merged.bestStreak, 6);
  assert.equal(merged.lastActiveDay, '2026-12-20');
  assert.equal(merged.startDate, '2026-12-05');
  assert.deepEqual(merged.completedLessons, ['w0-1', 'w0-2', 'w0-3']);
  assert.deepEqual(merged.badges, ['first-step', 'quiz-1', 'world-1']);
  assert.equal(merged.lessonBest['w0-2'], 95);
  assert.equal(merged.examResults.length, 2);
  assert.equal(merged.examResults[0].id, 'sim-2');
});

test('isCloudSyncConfigured: devuelve false sin variables de entorno y true con credenciales válidas', () => {
  assert.equal(isCloudSyncConfigured({}), false);
  assert.equal(
    isCloudSyncConfigured({ VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' }),
    false
  );
  assert.equal(isCloudSyncConfigured(), false);

  const validEnv = {
    VITE_SUPABASE_URL: 'https://demo.supabase.co/',
    VITE_SUPABASE_ANON_KEY: 'anon-test-key'
  };
  assert.equal(isCloudSyncConfigured(validEnv), true);
  assert.deepEqual(getCloudSyncConfig(validEnv), {
    url: 'https://demo.supabase.co',
    anonKey: 'anon-test-key',
    table: 'ratioprima_progress'
  });
});
