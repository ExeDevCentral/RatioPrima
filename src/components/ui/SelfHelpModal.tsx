import React, { useEffect, useState } from 'react';
import {
  CLASSIC_MATH_TRAPS,
  KEYBOARD_SHORTCUTS,
  POMODORO_PRESETS,
  PRE_EXAM_CHECKLIST,
  STUCK_PROTOCOL_STEPS,
  SURVIVAL_CHEATSHEET
} from '../../data/selfHelpGuide';
import { Modal } from './Primitives';

interface SelfHelpModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTutor: () => void;
  onOpenSymbols: () => void;
  onOpenDiagnostic: () => void;
}

const CHECKLIST_STORAGE_KEY = 'ratioprima_pre_exam_checklist_v1';

type HelpTab = 'sos' | 'cheatsheet' | 'pomodoro' | 'checklist';

function loadChecklist(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export default function SelfHelpModal({
  open,
  onClose,
  onOpenTutor,
  onOpenSymbols,
  onOpenDiagnostic
}: SelfHelpModalProps) {
  const [tab, setTab] = useState<HelpTab>('sos');
  const [cheatFilter, setCheatFilter] = useState<'all' | 'pre-uni' | 'universitario'>('all');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => loadChecklist());

  // Pomodoro state
  const [presetId, setPresetId] = useState<string>('focus-25');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // ignore
    }
  }, [checkedMap]);

  const selectPreset = (id: string, minutes: number) => {
    setPresetId(id);
    setRunning(false);
    setSecondsLeft(minutes * 60);
  };

  const toggleCheck = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const secs = (secondsLeft % 60).toString().padStart(2, '0');
  const completedChecks = PRE_EXAM_CHECKLIST.filter((item) => checkedMap[item.id]).length;
  const visibleCheats =
    cheatFilter === 'all'
      ? SURVIVAL_CHEATSHEET
      : SURVIVAL_CHEATSHEET.filter((c) => c.level === cheatFilter);

  return (
    <Modal open={open} onClose={onClose} title="Kit de Auto-Ayuda del Alumno">
      <div className="self-help-shell">
        <p className="self-help-intro">
          Equivocarse o trabarse es parte normal de aprender matemática e ingeniería. Usá estas herramientas para destrabarte solo y a tu ritmo.
        </p>

        <div className="self-help-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sos'}
            className={`chip-btn ${tab === 'sos' ? 'active' : ''}`}
            onClick={() => setTab('sos')}
          >
            Me trabé (SOS)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cheatsheet'}
            className={`chip-btn ${tab === 'cheatsheet' ? 'active' : ''}`}
            onClick={() => setTab('cheatsheet')}
          >
            Machete rápido
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pomodoro'}
            className={`chip-btn ${tab === 'pomodoro' ? 'active' : ''}`}
            onClick={() => setTab('pomodoro')}
          >
            Foco Pomodoro
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'checklist'}
            className={`chip-btn ${tab === 'checklist' ? 'active' : ''}`}
            onClick={() => setTab('checklist')}
          >
            Pre-Examen ({completedChecks}/{PRE_EXAM_CHECKLIST.length})
          </button>
        </div>

        {tab === 'sos' ? (
          <div className="self-help-section">
            <div className="self-help-quick-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  onOpenTutor();
                }}
              >
                Preguntarle al Tutor Socrático
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onClose();
                  onOpenSymbols();
                }}
              >
                Traducir símbolos raros (∈, ∀, ∫)
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onClose();
                  onOpenDiagnostic();
                }}
              >
                No sé por dónde empezar (Diagnóstico 3 min)
              </button>
            </div>

            <h4>Protocolo en 4 pasos para destrabarte solo</h4>
            <div className="self-help-steps">
              {STUCK_PROTOCOL_STEPS.map((item) => (
                <div key={item.step} className="self-help-step-card">
                  <span className="self-help-step-num">{item.step}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <p className="self-help-question">{item.question}</p>
                    <small>{item.action}</small>
                  </div>
                </div>
              ))}
            </div>

            <h4>Las 6 trampas donde casi todos pierden puntos</h4>
            <div className="self-help-traps">
              {CLASSIC_MATH_TRAPS.map((trap) => (
                <article key={trap.id} className="self-help-trap-card">
                  <strong>{trap.title}</strong>
                  <div className="trap-compare">
                    <span className="trap-bad">✕ {trap.wrongExample}</span>
                    <span className="trap-good">✓ {trap.rightExample}</span>
                  </div>
                  <small>{trap.tip}</small>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {tab === 'cheatsheet' ? (
          <div className="self-help-section">
            <div className="self-help-filter">
              {(['all', 'pre-uni', 'universitario'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`chip-btn ${cheatFilter === lvl ? 'active' : ''}`}
                  onClick={() => setCheatFilter(lvl)}
                >
                  {lvl === 'all' ? 'Todo' : lvl === 'pre-uni' ? 'Pre-Uni / Ingreso' : 'Ingeniería'}
                </button>
              ))}
            </div>
            <div className="self-help-cheats">
              {visibleCheats.map((card) => (
                <article key={card.id} className="self-help-cheat-card">
                  <span className="cheat-cat">{card.category}</span>
                  <strong>{card.title}</strong>
                  <code>{card.formula}</code>
                  <p>{card.plainMeaning}</p>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {tab === 'pomodoro' ? (
          <div className="self-help-section self-help-pomodoro">
            <div className="pomodoro-presets">
              {POMODORO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip-btn ${presetId === p.id ? 'active' : ''}`}
                  onClick={() => selectPreset(p.id, p.minutes)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="pomodoro-clock" aria-live="polite">
              {mins}:{secs}
            </div>
            <p className="pomodoro-hint">
              {POMODORO_PRESETS.find((p) => p.id === presetId)?.hint}
            </p>
            <div className="pomodoro-controls">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? 'Pausar' : secondsLeft === 0 ? 'Reiniciar y empezar' : 'Empezar bloque'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  const p = POMODORO_PRESETS.find((item) => item.id === presetId);
                  selectPreset(presetId, p?.minutes ?? 25);
                }}
              >
                Reiniciar
              </button>
            </div>
            <div className="pomodoro-tip-box">
              <strong>Regla de oro para estudiar solo:</strong> no hace falta estudiar 4 horas seguidas. Dos bloques limpios de 25 minutos entendiendo bien valen más que toda una tarde mirando la hoja sin foco.
            </div>
          </div>
        ) : null}

        {tab === 'checklist' ? (
          <div className="self-help-section">
            <h4>Checklist antes de tu parcial o examen de ingreso</h4>
            <div className="self-help-checklist">
              {PRE_EXAM_CHECKLIST.map((item) => (
                <label key={item.id} className={`checklist-row ${checkedMap[item.id] ? 'done' : ''}`}>
                  <input
                    type="checkbox"
                    checked={Boolean(checkedMap[item.id])}
                    onChange={() => toggleCheck(item.id)}
                  />
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.detail}</small>
                  </span>
                </label>
              ))}
            </div>

            <h4>Atajos de teclado en PC para estudiar más rápido</h4>
            <div className="self-help-shortcuts">
              {KEYBOARD_SHORTCUTS.map((sc) => (
                <div key={sc.keys} className="shortcut-row">
                  <kbd>{sc.keys}</kbd>
                  <span>{sc.action}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
