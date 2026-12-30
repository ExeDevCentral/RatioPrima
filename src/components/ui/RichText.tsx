import React, { useMemo } from 'react';
import { KaTeXBlock, KaTeXInline } from '../KaTeXView';

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const regex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
  const output: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      output.push(
        <React.Fragment key={`${keyPrefix}-t-${key++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      output.push(
        <strong key={`${keyPrefix}-b-${key++}`}>
          {renderInline(token.slice(2, -2), `${keyPrefix}-bi-${key}`)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      output.push(
        <em key={`${keyPrefix}-i-${key++}`}>
          {renderInline(token.slice(1, -1), `${keyPrefix}-ii-${key}`)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      output.push(
        <code key={`${keyPrefix}-c-${key++}`} className="rt-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('$$') && token.endsWith('$$')) {
      output.push(<KaTeXBlock key={`${keyPrefix}-kb-${key++}`} math={token.slice(2, -2).trim()} />);
    } else if (token.startsWith('$') && token.endsWith('$')) {
      output.push(<KaTeXInline key={`${keyPrefix}-ki-${key++}`} math={token.slice(1, -1).trim()} />);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    output.push(<React.Fragment key={`${keyPrefix}-end`}>{text.slice(lastIndex)}</React.Fragment>);
  }
  return output;
}

function normalizeReadableBlocks(raw: string): string[] {
  // Separa en líneas reales y también corta listas numeradas pegadas ("... 1. Algo ... 2. Otro ...")
  const withBreaks = raw
    .replace(/\r\n/g, '\n')
    .replace(/([.?!:])\s+(?=\d+\.\s)/g, '$1\n');
  return withBreaks
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Renderiza texto con matemática inline ($...$), bloques ($$...$$), negritas (**...**),
 * cursivas (*...*) y código en línea (`...`) sin usar dangerouslySetInnerHTML para texto.
 */
export default function RichText({
  text,
  inline = false,
  className
}: {
  text: string;
  inline?: boolean;
  className?: string;
}) {
  const parts = useMemo(() => {
    if (!text) return null;
    if (!text.includes('$') && !text.includes('`') && !text.includes('*') && /[\\^_{}]/.test(text)) {
      return <KaTeXInline math={text.trim()} />;
    }
    if (inline) {
      return renderInline(text, 'rt');
    }
    const blocks = normalizeReadableBlocks(text);
    if (blocks.length <= 1) {
      return renderInline(text, 'rt');
    }
    return blocks.map((line, idx) => (
      <span
        key={`rtp-${idx}`}
        className={`rt-block-line ${/^\d+\.\s/.test(line) ? 'is-numbered' : ''}`}
      >
        {renderInline(line, `rt-b${idx}`)}
      </span>
    ));
  }, [text, inline]);

  if (inline) return <span className={className}>{parts}</span>;
  return <span className={`rt-rich ${className ?? ''}`.trim()}>{parts}</span>;
}

export function FormulaCard({ formula, label }: { formula: string; label?: string }) {
  return (
    <div className="formula-card">
      {label ? <span className="formula-label">{label}</span> : null}
      <KaTeXInline math={formula} />
    </div>
  );
}
