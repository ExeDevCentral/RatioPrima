import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildQuickSearchIndex, searchQuickIndex, type QuickSearchItem } from '../../lib/quickSearch';
import Icon from './Icon';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelect: (item: QuickSearchItem) => void;
}

const KIND_LABELS: Record<QuickSearchItem['kind'], string> = {
  view: 'Vista',
  lesson: 'Misión',
  symbol: 'Símbolo',
  dictionary: 'Diccionario',
  scene: 'Escena 3D',
  fsrs: 'Repaso',
};

export default function CommandPalette({ open, onClose, onSelect }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const index = useMemo(() => buildQuickSearchIndex(), []);
  const results = useMemo(() => searchQuickIndex(index, query, 14), [index, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        onSelect(results[activeIndex]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, results, activeIndex, onClose, onSelect]);

  if (!open) return null;

  return (
    <div
      className="cmd-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="cmd-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Buscador rápido de RatioPrima"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cmd-input-row">
          <Icon name="compass" size={18} />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar misiones, símbolos (∀, ∈), diccionario o vistas…"
            aria-label="Buscar en RatioPrima"
          />
          <button
            type="button"
            className="cmd-esc-btn"
            onClick={onClose}
            aria-label="Cerrar buscador"
          >
            Esc
          </button>
        </div>

        <div className="cmd-results" role="listbox" aria-label="Resultados de búsqueda">
          {results.length === 0 ? (
            <div className="cmd-empty">
              No encontramos resultados para «{query}». Probá con «Pitágoras», «fracciones» o «∀».
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => onSelect(item)}
              >
                <div className="cmd-item-main">
                  <span className="cmd-item-title">{item.title}</span>
                  <span className="cmd-item-sub">{item.subtitle}</span>
                </div>
                <span className="cmd-item-meta">
                  {item.badge === KIND_LABELS[item.kind]
                    ? item.badge
                    : `${KIND_LABELS[item.kind]} · ${item.badge}`}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="cmd-foot">
          <span>↑↓ navegar</span>
          <span>Enter abrir</span>
          <span>Esc cerrar</span>
        </div>
      </div>
    </div>
  );
}
