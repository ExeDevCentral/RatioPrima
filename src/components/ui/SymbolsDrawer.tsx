import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MATH_SYMBOLS,
  SYMBOL_GROUP_LABELS,
  searchSymbols,
  type SymbolGroup
} from '../../data/symbols';
import { MATH_DICTIONARY, searchDictionary } from '../../data/mathDictionary';
import type { Scene3DKind } from '../labs/scene3dConfig';
import type { TutorContext } from '../../lib/tutorAi';
import MathTutorChat from '../MathTutorChat';
import Icon from './Icon';

export type AssistantTab = 'tutor' | 'dictionary' | 'symbols';

interface SymbolsDrawerProps {
  open: boolean;
  initialTab?: AssistantTab;
  initialQuery?: string;
  scene?: Scene3DKind;
  context?: TutorContext;
  externalPrompt?: { id: number; text: string } | null;
  onClose: () => void;
}

const GROUPS: SymbolGroup[] = ['conjuntos', 'logica', 'orden'];

export default function SymbolsDrawer({
  open,
  initialTab = 'tutor',
  initialQuery = '',
  scene = 'righttriangle3d',
  context,
  externalPrompt = null,
  onClose
}: SymbolsDrawerProps) {
  const [tab, setTab] = useState<AssistantTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      if (initialQuery) setQuery(initialQuery);
    }
  }, [open, initialTab, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = tab !== 'tutor' ? window.setTimeout(() => searchRef.current?.focus(), 40) : null;
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timer) window.clearTimeout(timer);
    };
  }, [open, tab, onClose]);

  const filteredSymbols = useMemo(() => searchSymbols(query), [query]);
  const filteredDict = useMemo(() => searchDictionary(query), [query]);

  if (!open) return null;

  return (
    <div
      className="symbols-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="symbols-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="symbols-drawer-title"
      >
        <div className="symbols-drawer-head">
          <div>
            <span className="eyebrow">Asistente Académico · RatioPrima</span>
            <h2 id="symbols-drawer-title">Chat Matemático &amp; Diccionario</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Cerrar asistente académico"
            title="Cerrar (Esc)"
          >
            ✕
          </button>
        </div>

        <div className="drawer-tabs" role="tablist" aria-label="Secciones del asistente">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tutor'}
            className={`drawer-tab ${tab === 'tutor' ? 'active' : ''}`}
            onClick={() => setTab('tutor')}
          >
            <Icon name="brain" size={14} /> Chat Matemático
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dictionary'}
            className={`drawer-tab ${tab === 'dictionary' ? 'active' : ''}`}
            onClick={() => { setTab('dictionary'); setQuery(''); }}
          >
            <Icon name="book" size={14} /> Diccionario
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'symbols'}
            className={`drawer-tab ${tab === 'symbols' ? 'active' : ''}`}
            onClick={() => { setTab('symbols'); setQuery(''); }}
          >
            <span aria-hidden="true">∈</span> Símbolos
          </button>
        </div>

        {tab !== 'tutor' ? (
          <div className="symbols-search-wrap">
            <input
              ref={searchRef}
              type="search"
              className="symbols-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'dictionary'
                  ? 'Buscá concepto o creador (ej: cero, Al-Juarismi, √2)...'
                  : 'Buscá símbolo o lectura (ej: ∈, pertenece, existe)...'
              }
              aria-label={tab === 'dictionary' ? 'Buscar en diccionario matemático' : 'Buscar símbolo matemático'}
            />
            <span className="symbols-count">
              {tab === 'dictionary'
                ? `${filteredDict.length}/${MATH_DICTIONARY.length}`
                : `${filteredSymbols.length}/${MATH_SYMBOLS.length}`}
            </span>
          </div>
        ) : null}

        {tab === 'tutor' ? (
          <div className="mini-tutor-wrap">
            <MathTutorChat
              activeScene={scene}
              context={context}
              externalPrompt={externalPrompt}
              compact
              autoFocus
            />
          </div>
        ) : null}

        {tab === 'dictionary' ? (
          <div className="symbols-list">
            {filteredDict.length === 0 ? (
              <div className="symbols-empty">
                <Icon name="bulb" size={20} />
                <p>No encontramos «{query}». Probá con «enteros», «Pitágoras» o «Al-Juarismi».</p>
              </div>
            ) : (
              filteredDict.map((entry) => (
                <article key={entry.id} className="dict-card">
                  <div className="dict-card-head">
                    <span className="symbol-glyph" aria-hidden="true">{entry.symbol}</span>
                    <div className="dict-card-title">
                      <span className="dict-cat">{entry.category}</span>
                      <strong>{entry.term}</strong>
                    </div>
                  </div>
                  <p className="dict-why">
                    <em>¿Por qué existe?</em> {entry.whyItExists}
                  </p>
                  <p className="dict-def">{entry.definition}</p>
                  <div className="dict-history">
                    <span className="dict-creator">🏛 {entry.creator}</span>
                    <small>{entry.history}</small>
                  </div>
                </article>
              ))
            )}
          </div>
        ) : null}

        {tab === 'symbols' ? (
          <div className="symbols-list">
            {filteredSymbols.length === 0 ? (
              <div className="symbols-empty">
                <Icon name="bulb" size={20} />
                <p>No encontramos símbolos con «{query}». Probá con «pertenece», «unión» o «∀».</p>
              </div>
            ) : (
              GROUPS.map((group) => {
                const items = filteredSymbols.filter((s) => s.group === group);
                if (items.length === 0) return null;
                return (
                  <section key={group} className="symbols-group">
                    <h3>{SYMBOL_GROUP_LABELS[group]}</h3>
                    <div className="symbols-items">
                      {items.map((item) => (
                        <article key={item.symbol} className="symbol-row">
                          <span className="symbol-glyph" aria-hidden="true">
                            {item.symbol}
                          </span>
                          <div className="symbol-copy">
                            <strong>{item.reads}</strong>
                            <small>{item.example}</small>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
