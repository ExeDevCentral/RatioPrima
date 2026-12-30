import React, { useEffect, useRef, useState } from 'react';
import { askTutorAI, type TutorContext, type TutorMessage } from '../lib/tutorAi';
import { SCENE_META, type Scene3DKind } from './labs/scene3dConfig';
import Icon from './ui/Icon';
import RichText, { FormulaCard } from './ui/RichText';
import { playClick, playLaser } from '../lib/sfx';

const STORAGE_KEY = 'ratioprima_math_chat_v2';

const DEFAULT_PROMPTS: string[] = [
  '¿Cómo despejo 2x + 4 = 10?',
  'Explicame qué dibuja el láser 3D',
  '¿Cómo sumo 1/2 + 3/4 fácil?',
  '¿Cómo diferencio seno, coseno y tangente?',
];

interface ExtendedTutorMessage extends TutorMessage {
  source?: 'gemini' | 'local';
}

function createWelcomeMessage(activeScene: Scene3DKind): ExtendedTutorMessage {
  return {
    id: 'welcome-math',
    role: 'tutor',
    topicBadge: 'Solo Matemática',
    source: 'local',
    text: `¡Hola! Soy tu **Tutor Socrático de Matemática**. Te explico **despacio y paso a paso**.\n\nEstás viendo **${SCENE_META[activeScene].shortLabel}**. Preguntame sobre la fórmula de costado, un símbolo (\`∀\`, \`∈\`), una cuenta (\`3/4 + 1/2\`) o una ecuación (\`2x + 4 = 10\`).`,
    formula: SCENE_META[activeScene].masterFormula,
    timestamp: 'Ahora',
  };
}

function loadChatHistory(activeScene: Scene3DKind): ExtendedTutorMessage[] {
  if (typeof window === 'undefined') return [createWelcomeMessage(activeScene)];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createWelcomeMessage(activeScene)];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(-40) as ExtendedTutorMessage[];
    }
  } catch {
    // Ignore storage parse issues
  }
  return [createWelcomeMessage(activeScene)];
}

export interface MathTutorChatProps {
  activeScene?: Scene3DKind;
  context?: TutorContext;
  externalPrompt?: { id: number; text: string } | null;
  compact?: boolean;
  quickPrompts?: string[];
  autoFocus?: boolean;
}

export default function MathTutorChat({
  activeScene = 'righttriangle3d',
  context,
  externalPrompt = null,
  compact = false,
  quickPrompts = DEFAULT_PROMPTS,
  autoFocus = false,
}: MathTutorChatProps) {
  const [messages, setMessages] = useState<ExtendedTutorMessage[]>(() => loadChatHistory(activeScene));
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [simpleMode, setSimpleMode] = useState(true);
  const [engineMode, setEngineMode] = useState<'auto' | 'gemini' | 'local'>('auto');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const lastExternalIdRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (!autoFocus) return;
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
    return () => window.clearTimeout(timer);
  }, [autoFocus]);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (!active || !data) return;
        setEngineMode(data.geminiConfigured ? 'gemini' : 'local');
      })
      .catch(() => {
        if (active) setEngineMode('local');
      });
    return () => {
      active = false;
    };
  }, []);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || pending) return;

    playClick();
    setStatusNote(null);
    const now = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    const stamp = Date.now();
    const userMsg: ExtendedTutorMessage = {
      id: `u-${stamp}`,
      role: 'user',
      text: content,
      timestamp: now,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setPending(true);

    try {
      if (engineMode !== 'local') {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: content,
            simpleMode,
            sceneLabel: SCENE_META[activeScene]?.shortLabel,
            context,
            history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            reply: string;
            formula?: string;
            isOffTopic?: boolean;
            topicBadge?: string;
          };
          const tutorMsg: ExtendedTutorMessage = {
            id: `t-${stamp + 1}`,
            role: 'tutor',
            text: data.reply,
            formula: data.formula,
            isOffTopic: data.isOffTopic,
            topicBadge: data.topicBadge ?? 'Matemática',
            source: 'gemini',
            timestamp: now,
          };
          setEngineMode('gemini');
          if (!data.isOffTopic) playLaser();
          setMessages((prev) => [...prev, tutorMsg]);
          return;
        }

        const errData = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
        if (errData?.error === 'GEMINI_NOT_CONFIGURED') {
          setEngineMode('local');
          setStatusNote('Modo local activo: configurá GEMINI_API_KEY en Secrets para habilitar el tutor con IA generativa.');
        } else {
          setStatusNote('No se pudo conectar con la IA ahora; respondemos con el motor matemático local.');
        }
      }

      const localAnswer = askTutorAI(content, activeScene, context);
      const localMsg: ExtendedTutorMessage = {
        id: `t-${stamp + 1}`,
        role: 'tutor',
        text: localAnswer.reply,
        formula: localAnswer.formula,
        isOffTopic: localAnswer.isOffTopic,
        topicBadge: localAnswer.topicBadge,
        source: 'local',
        timestamp: now,
      };
      if (!localAnswer.isOffTopic) playLaser();
      setMessages((prev) => [...prev, localMsg]);
    } catch {
      const localAnswer = askTutorAI(content, activeScene, context);
      setStatusNote('Sin conexión al servidor; respondimos con el motor matemático local.');
      setMessages((prev) => [
        ...prev,
        {
          id: `t-${stamp + 1}`,
          role: 'tutor',
          text: localAnswer.reply,
          formula: localAnswer.formula,
          isOffTopic: localAnswer.isOffTopic,
          topicBadge: localAnswer.topicBadge,
          source: 'local',
          timestamp: now,
        },
      ]);
    } finally {
      setPending(false);
      window.setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 30);
    }
  };

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalPrompt.id;
    void sendMessage(externalPrompt.text);
  });

  const clearHistory = () => {
    playClick();
    setStatusNote(null);
    const fresh = [createWelcomeMessage(activeScene)];
    setMessages(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore quota errors
    }
  };

  const modeLabel =
    engineMode === 'gemini'
      ? 'Solo Matemática · IA Socrática'
      : 'Solo Matemática · Motor local';

  return (
    <div className={`tutor-chat-wrap math-chat-unified ${compact ? 'is-compact' : ''}`}>
      <div className="math-chat-guard-bar">
        <span className="math-chat-guard-meta">
          <Icon name="lock" size={12} />
          {modeLabel}
        </span>
        <div className="math-chat-guard-actions">
          <button
            type="button"
            className={`math-chat-simple-btn ${simpleMode ? 'active' : ''}`}
            aria-pressed={simpleMode}
            onClick={() => {
              playClick();
              setSimpleMode((v) => !v);
            }}
            title="Traduce las palabras difíciles del ingreso a español simple"
          >
            {simpleMode ? 'En fácil: Sí' : 'En fácil: No'}
          </button>
          <button
            type="button"
            className="text-button math-chat-clear"
            onClick={clearHistory}
            title="Empezar una conversación limpia"
          >
            Limpiar
          </button>
        </div>
      </div>

      {statusNote ? (
        <div className="math-chat-note" role="status">
          {statusNote}
        </div>
      ) : null}

      <div className="tutor-messages" role="log" aria-live="polite" aria-label="Chat exclusivo de matemática">
        {messages.map((m) => (
          <article
            key={m.id}
            className={`tutor-bubble ${m.role} ${m.isOffTopic ? 'offtopic' : ''}`}
          >
            <div className="tutor-bubble-head">
              <div className="tutor-bubble-meta">
                <strong>{m.role === 'tutor' ? 'Tutor Matemático' : 'Vos'}</strong>
                {m.topicBadge ? (
                  <span className={`tutor-topic-label ${m.isOffTopic ? 'offtopic' : ''}`}>
                    {m.topicBadge}
                    {m.role === 'tutor' && m.source === 'gemini' ? ' · IA' : ''}
                  </span>
                ) : null}
              </div>
              <span>{m.timestamp}</span>
            </div>
            <div className="tutor-bubble-body">
              <RichText text={m.text} />
            </div>
            {m.formula ? (
              <div className="tutor-bubble-formula">
                <FormulaCard formula={m.formula} />
              </div>
            ) : null}
          </article>
        ))}
        {pending ? (
          <article className="tutor-bubble tutor tutor-pending" aria-label="El tutor está pensando">
            <div className="tutor-bubble-body">Analizando tu pregunta paso a paso…</div>
          </article>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="tutor-quick-row">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            className="tutor-quick-chip"
            onClick={() => void sendMessage(q)}
            disabled={pending}
          >
            {q}
          </button>
        ))}
      </div>

      <form
        className="tutor-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
      >
        <input
          ref={inputRef}
          type="text"
          className="tutor-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Preguntá solo matemática (ej: 2x + 4 = 10, 3/4 + 1/2, ∀)…"
          aria-label="Escribir pregunta de matemática"
          disabled={pending}
        />
        <button type="submit" className="btn btn-primary" disabled={pending || !input.trim()}>
          {pending ? 'Pensando…' : 'Enviar'}
        </button>
      </form>
    </div>
  );
}
