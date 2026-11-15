import * as React from 'react';
import { CodeSurface, type CodeSurfaceProps } from './code-surface.js';
import { CopyControl } from './copy-control.js';
import type { CopyableLabels, ClipboardWriter } from '@coffeehc/xui-runtime/display';

export type CodeTokenKind = 'key' | 'string' | 'number' | 'keyword' | 'comment';
export interface CodeToken {
  start: number;
  end: number;
  kind: CodeTokenKind;
}
export type CodeBlockProps = Omit<CodeSurfaceProps, 'children'> & {
  value: string;
  language?: string;
  /** One-based line numbers. */
  highlightLines?: readonly number[];
  /** Sorted UTF-16 offsets within each original line. The source always supplies the displayed text. */
  tokenizeLine?: (line: string, language: string) => readonly CodeToken[];
  copy?: boolean | { labels?: Partial<CopyableLabels>; writeText?: ClipboardWriter };
};
function jsonTokens(line: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  for (const match of line.matchAll(
    /"(?:\\.|[^"\\])*"|-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b(?:true|false|null)\b/gi,
  )) {
    const [text] = match,
      start = match.index!,
      end = start + text.length;
    const kind = text.startsWith('"')
      ? /^\s*:/.test(line.slice(end))
        ? 'key'
        : 'string'
      : /^-?\d/.test(text)
        ? 'number'
        : 'keyword';
    tokens.push({ start, end, kind });
  }
  return tokens;
}
function paintedLine(line: string, tokens: readonly CodeToken[]) {
  const pieces: React.ReactNode[] = [];
  let cursor = 0;
  for (const { start, end, kind } of tokens) {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < cursor ||
      end <= start ||
      end > line.length
    )
      throw new RangeError('Invalid CodeBlock token offsets');
    pieces.push(
      line.slice(cursor, start),
      <span key={start} data-xui-component="codeBlock" data-xui-part="token" data-token={kind}>
        {line.slice(start, end)}
      </span>,
    );
    cursor = end;
  }
  pieces.push(line.slice(cursor));
  return pieces;
}
export function CodeBlock({
  value,
  wrap = true,
  codeProps,
  language = '',
  highlightLines,
  tokenizeLine,
  copy,
  ...props
}: CodeBlockProps) {
  const tokenize = tokenizeLine ?? (language.toLowerCase() === 'json' ? jsonTokens : undefined);
  let content: React.ReactNode = value;
  if (tokenize || highlightLines?.length) {
    const selected = new Set(highlightLines),
      lines = value.split('\n');
    content = lines.map((line, index) => (
      <React.Fragment key={index}>
        <span
          data-xui-component="codeBlock"
          data-xui-part="line"
          data-highlighted={selected.has(index + 1) || undefined}
        >
          {tokenize ? paintedLine(line, tokenize(line, language)) : line}
        </span>
        {index < lines.length - 1 ? '\n' : ''}
      </React.Fragment>
    ));
  }
  const pre = (
    <CodeSurface {...props} wrap={wrap} codeProps={codeProps}>
      {content}
    </CodeSurface>
  );
  if (!copy) return pre;
  return (
    <div className="xui-code-frame">
      <CopyControl
        {...(typeof copy === 'object' ? copy : {})}
        showValue={false}
        value={value}
        data-xui-component="codeBlock"
        data-xui-part="actions"
      />
      {pre}
    </div>
  );
}
