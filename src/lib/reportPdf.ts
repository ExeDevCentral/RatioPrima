import {
  accuracyPercent,
  todayKey,
  totalAttempts,
  totalCorrect,
  type ProgressState
} from './gamification.ts';

export interface ProgressReportWorldSummary {
  title: string;
  masteryPercent: number;
  completedLessons: number;
  totalLessons: number;
}

export interface ProgressReportSummary {
  level: number;
  levelTitle: string;
  streak: number;
  planDay: number;
  worlds: ProgressReportWorldSummary[];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildProgressReportHtml(
  state: ProgressState,
  summary: ProgressReportSummary
): string {
  const issuedDate = todayKey();
  const accuracy = accuracyPercent(state);
  const attempts = totalAttempts(state);
  const correct = totalCorrect(state);
  const totalLessons = summary.worlds.reduce((sum, w) => sum + w.totalLessons, 0);
  const completedLessons = summary.worlds.reduce((sum, w) => sum + w.completedLessons, 0);

  const strengths = summary.worlds
    .filter((w) => w.masteryPercent >= 70)
    .sort((a, b) => b.masteryPercent - a.masteryPercent);

  const gaps = summary.worlds
    .filter((w) => w.masteryPercent < 70)
    .sort((a, b) => a.masteryPercent - b.masteryPercent);

  const worldRowsHtml = summary.worlds
    .map((world) => {
      const pct = Math.max(0, Math.min(100, Math.round(world.masteryPercent)));
      const statusLabel = pct >= 80 ? 'Consolidado' : pct >= 50 ? 'En progreso' : 'Prioritario';
      return `
        <tr>
          <td><strong>${escapeHtml(world.title)}</strong></td>
          <td>${world.completedLessons} / ${world.totalLessons}</td>
          <td>
            <div class="bar-wrap">
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
              <span>${pct}%</span>
            </div>
          </td>
          <td>${statusLabel}</td>
        </tr>`;
    })
    .join('');

  const examsHtml =
    state.examResults.length === 0
      ? '<p class="muted">Todavía no registraste simulacros rendidos.</p>'
      : `<table>
          <thead>
            <tr>
              <th>Simulacro</th>
              <th>Fecha</th>
              <th>Puntaje</th>
              <th>Porcentaje</th>
              <th>Resultado</th>
            </tr>
          </thead>
          <tbody>
            ${state.examResults
              .slice(0, 12)
              .map((exam) => {
                const pct = Math.round((exam.score / Math.max(1, exam.total)) * 100);
                return `
                  <tr>
                    <td><strong>${escapeHtml(exam.id)}</strong></td>
                    <td>${escapeHtml(exam.date)}</td>
                    <td>${exam.score} / ${exam.total}</td>
                    <td>${pct}%</td>
                    <td><span class="tag ${exam.passed ? 'ok' : 'warn'}">${exam.passed ? 'Aprobado' : 'A reforzar'}</span></td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>`;

  const strengthsList =
    strengths.length > 0
      ? strengths
          .map((w) => `<li><strong>${escapeHtml(w.title)}</strong> (${Math.round(w.masteryPercent)}%)</li>`)
          .join('')
      : '<li class="muted">Aún en construcción: completá tus primeras misiones al 70%+ para consolidar fortalezas.</li>';

  const gapsList =
    gaps.length > 0
      ? gaps
          .slice(0, 5)
          .map((w) => `<li><strong>${escapeHtml(w.title)}</strong> (${Math.round(w.masteryPercent)}%)</li>`)
          .join('')
      : '<li class="muted">Sin brechas críticas: todos los mundos superan el 70% de dominio.</li>';

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>RatioPrima — Reporte de Avance (${escapeHtml(issuedDate)})</title>
    <style>
      @page {
        size: A4;
        margin: 14mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        padding: 24px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        color: #0f172a;
        background: #ffffff;
        line-height: 1.45;
      }
      .report-shell {
        max-width: 820px;
        margin: 0 auto;
      }
      header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        border-bottom: 2px solid #0f172a;
        padding-bottom: 14px;
        margin-bottom: 20px;
      }
      .brand {
        font-size: 12px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #0284c7;
        font-weight: 700;
      }
      h1 {
        margin: 4px 0 4px;
        font-size: 24px;
        line-height: 1.2;
      }
      h2 {
        margin: 22px 0 10px;
        font-size: 15px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #334155;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 4px;
      }
      .meta {
        text-align: right;
        font-size: 12px;
        color: #475569;
      }
      .meta strong {
        color: #0f172a;
      }
      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
        margin-bottom: 18px;
      }
      .kpi {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 10px 12px;
        background: #f8fafc;
      }
      .kpi span {
        display: block;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #475569;
      }
      .kpi strong {
        display: block;
        font-size: 20px;
        margin-top: 2px;
        color: #0f172a;
      }
      .kpi small {
        font-size: 11px;
        color: #64748b;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      th, td {
        text-align: left;
        padding: 8px 10px;
        border-bottom: 1px solid #e2e8f0;
      }
      th {
        background: #f1f5f9;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #334155;
      }
      .bar-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .bar-track {
        flex: 1;
        height: 7px;
        background: #e2e8f0;
        border-radius: 999px;
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        background: #0284c7;
      }
      .two-col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-top: 12px;
      }
      .card {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 12px 14px;
      }
      .card h3 {
        margin: 0 0 8px;
        font-size: 13px;
        color: #0f172a;
      }
      .card ul {
        margin: 0;
        padding-left: 18px;
        font-size: 13px;
      }
      .card li {
        margin-bottom: 4px;
      }
      .tag {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
      }
      .tag.ok {
        background: #dcfce7;
        color: #166534;
      }
      .tag.warn {
        background: #fee2e2;
        color: #991b1b;
      }
      .muted {
        color: #64748b;
        font-size: 13px;
      }
      footer {
        margin-top: 24px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
        font-size: 11px;
        color: #64748b;
        display: flex;
        justify-content: space-between;
      }
      @media print {
        body {
          padding: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .no-print {
          display: none !important;
        }
        section, tr, .card {
          break-inside: avoid;
        }
      }
    </style>
  </head>
  <body>
    <main class="report-shell">
      <header>
        <div>
          <div class="brand">RatioPrima · Estudio Interactivo de Matemática 3D</div>
          <h1>Reporte de Avance Académico</h1>
          <div class="muted">Nivel ${summary.level} · ${escapeHtml(summary.levelTitle)} · Plan de 60 días (Día ${summary.planDay})</div>
        </div>
        <div class="meta">
          <div>Fecha de emisión: <strong>${escapeHtml(issuedDate)}</strong></div>
          <div>Inicio del plan: <strong>${escapeHtml(state.startDate)}</strong></div>
          <div>Logros obtenidos: <strong>${state.badges.length}</strong></div>
        </div>
      </header>

      <section class="kpi-grid">
        <div class="kpi">
          <span>XP total</span>
          <strong>${state.xp}</strong>
          <small>${state.totalQuizzes} prácticas</small>
        </div>
        <div class="kpi">
          <span>Precisión global</span>
          <strong>${accuracy}%</strong>
          <small>${correct} / ${attempts} aciertos</small>
        </div>
        <div class="kpi">
          <span>Racha activa</span>
          <strong>${summary.streak} ${summary.streak === 1 ? 'día' : 'días'}</strong>
          <small>Mejor: ${state.bestStreak}</small>
        </div>
        <div class="kpi">
          <span>Misiones</span>
          <strong>${completedLessons} / ${totalLessons}</strong>
          <small>${state.completedLessons.length} completadas</small>
        </div>
      </section>

      <section>
        <h2>Avance por mundo</h2>
        <table>
          <thead>
            <tr>
              <th>Mundo</th>
              <th>Lecciones</th>
              <th>Dominio</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${worldRowsHtml}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Fortalezas y brechas</h2>
        <div class="two-col">
          <div class="card">
            <h3>Fortalezas consolidadas (≥ 70%)</h3>
            <ul>${strengthsList}</ul>
          </div>
          <div class="card">
            <h3>Brechas prioritarias (&lt; 70%)</h3>
            <ul>${gapsList}</ul>
          </div>
        </div>
      </section>

      <section>
        <h2>Simulacros rendidos</h2>
        ${examsHtml}
      </section>

      <footer>
        <span>Generado localmente desde RatioPrima</span>
        <span>Emitido el ${escapeHtml(issuedDate)}</span>
      </footer>
    </main>
  </body>
</html>`;
}

export function openPrintableProgressReport(
  state: ProgressState,
  summary: ProgressReportSummary
): boolean {
  if (typeof window === 'undefined') return false;
  const html = buildProgressReportHtml(state, summary);
  const popup = window.open('', '_blank', 'width=960,height=720');
  if (!popup) return false;
  popup.opener = null;
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
  window.setTimeout(() => {
    try {
      popup.print();
    } catch {
      // Ignorar si el usuario cerró la ventana antes de imprimir.
    }
  }, 150);
  return true;
}
