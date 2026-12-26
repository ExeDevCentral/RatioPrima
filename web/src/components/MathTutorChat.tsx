import React, { useEffect, useRef, useState } from 'react';
import { askTutorAI, type TutorContext, type TutorMessage } from '../lib/tutorAi';
import { SCENE_META, type Scene3DKind } from './labs/scene3dConfig';
import Icon from './ui/Icon';
import RichText, { FormulaCard } from './ui/RichText';
import { playClick, playLaser } from '../lib/sfx';

const STORAGE_KEY = 'ratioprima_math_chat_v1';

const DEFAULT_PROMPTS: string[] = [
  '¿Cómo despejo 2x + 4 = 10?',
  'Explicame qué dibuja el láser 3D',
  '¿Cómo sumo 1/2 + 3/4 fácil?',
  '¿Cómo diferencio seno, coseno y tangente?'
];

function createWelcomeMessage(activeScene: Scene3DKind): TutorMessage {
  return {
    id: 'welcome-math',
    role: 'tutor',
    topicBadge: 'Solo Matemática',
    text: `¡Hola! Soy tu **Tutor exclusivo de Matemática**. Te explico **despacio y fácil**, paso a paso.\n\nEstás viendo **${SCENE_META[activeScene].shortLabel}**. Preguntame sobre la fórmula de costado, un símbolo (\`∀\`, \`∈\`), una cuenta (\`3/4 + 1/2\`) o una ecuación (\`2x + 4 = 10\`).`,
    formula: SCENE_META[activeScene].masterFormula,
    timestamp: 'Ahora'
  };
}

function loadChatHistory(activeScene: Scene3DKind): TutorMessage[] {
  if (typeof window === 'undefined') return [createWelcomeMessage(activeScene)];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createWelcomeMessage(activeScene)];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(-40) as TutorMessage[];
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
  autoFocus = false
}: MathTutorChatProps) {
  const [messages, setMessages] = useState<TutorMessage[]>(() => loadChatHistory(activeScene));
  const [input, setInput] = useState('');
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

  const sendMessage = (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content) return;
    playClick();

    const now = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    const stamp = Date.now();
    const userMsg: TutorMessage = {
      id: `u-${stamp}`,
      role: 'user',
      text: content,
      timestamp: now
    };

    const ai = askTutorAI(content, activeScene, context);
    const tutorMsg: TutorMessage = {
      id: `t-${stamp + 1}`,
      role: 'tutor',
      text: ai.reply,
      formula: ai.formula,
      timestamp: now,
      isOffTopic: ai.isOffTopic,
      topicBadge: ai.topicBadge
    };

    setMessages((prev) => [...prev, userMsg, tutorMsg]);
    if (!textOverride) setInput('');
    playLaser();

    window.setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalPrompt.id;
    sendMessage(externalPrompt.text);
  });

  const clearHistory = () => {
    playClick();
    const fresh = [createWelcomeMessage(activeScene)];
    setMessages(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore quota errors
    }
  };

  return (
    <div className={`tutor-chat-wrap math-chat-unified ${compact ? 'is-compact' : ''}`}>
      <div className="math-chat-guard-bar">
        <span className="math-chat-guard-pill">
          <Icon name="lock" size={12} />
          Solo Matemática · Paso a paso fácil
        </span>
        <button
          type="button"
          className="text-button math-chat-clear"
          onClick={clearHistory}
          title="Empezar una conversación limpia"
        >
          Limpiar
        </button>
      </div>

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
                  <span className={`tutor-topic-badge ${m.isOffTopic ? 'offtopic' : ''}`}>
                    {m.topicBadge}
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
        <div ref={endRef} />
      </div>

      <div className="tutor-quick-row">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            className="tutor-quick-chip"
            onClick={() => sendMessage(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <form
        className="tutor-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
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
        />
        <button type="submit" className="btn btn-primary">
          Enviar
        </button>
      </form>
    </div>
  );
}
