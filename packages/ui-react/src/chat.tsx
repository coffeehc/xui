import * as React from 'react';
import { Button } from './button.js';
import { InputGroup } from './forms.js';
import { Disclosure } from './navigation.js';
import { Item } from './record-display.js';
import { compoundPart } from './foundation.js';
import { cx, hasContent } from './shared.js';

export interface ChatMessageProps extends React.ComponentProps<'section'> {
  author?: React.ReactNode;
  metadata?: React.ReactNode;
  actions?: React.ReactNode;
}
export function ChatMessage({
  author,
  metadata,
  actions,
  children,
  className,
  ...props
}: ChatMessageProps) {
  return (
    <section
      {...props}
      className={cx('xui-chat-message', className)}
      {...compoundPart('chatMessage', 'root')}
    >
      {(hasContent(author) || hasContent(metadata)) && (
        <header {...compoundPart('chatMessage', 'header')}>
          {author} {metadata}
        </header>
      )}
      <div {...compoundPart('chatMessage', 'body')}>{children}</div>
      {hasContent(actions) && <footer {...compoundPart('chatMessage', 'actions')}>{actions}</footer>}
    </section>
  );
}

export type ChatToolStatus = 'running' | 'completed' | 'failed' | 'pending' | 'unknown';
export interface ChatToolCall {
  id: string;
  name: React.ReactNode;
  status?: ChatToolStatus;
  detail?: React.ReactNode;
}
export interface ChatToolCallsProps {
  calls: readonly ChatToolCall[];
  statusLabels?: Partial<Record<ChatToolStatus, string>>;
  summary?: (count: number, counts: Readonly<Record<ChatToolStatus, number>>) => React.ReactNode;
  defaultExpanded?: boolean;
}
const statusNames = {
  running: '执行中',
  completed: '已完成',
  failed: '失败',
  pending: '待确认',
  unknown: '结果未知',
};
export function ChatToolCalls({ calls, statusLabels, summary, defaultExpanded }: ChatToolCallsProps) {
  if (!calls.length) return null;
  const labels = { ...statusNames, ...statusLabels };
  const counts = { running: 0, completed: 0, failed: 0, pending: 0, unknown: 0 };
  const entries = calls.map((call) => {
    const status = call.status ?? 'unknown';
    counts[status]++;
    return (
      <Item
        key={call.id}
        title={call.name}
        description={call.detail}
        metadata={labels[status]}
        {...compoundPart('chatToolCalls', 'call')}
      />
    );
  });
  const heading =
    summary?.(calls.length, counts) ??
    Object.entries(counts)
      .filter(([, count]) => count)
      .map(([status, count]) => labels[status as ChatToolStatus] + ' ' + count)
      .join(' · ');
  return (
    <div {...compoundPart('chatToolCalls', 'root')}>
      {calls.length === 1 ? (
        entries
      ) : (
        <Disclosure title={heading} defaultOpen={defaultExpanded}>
          {entries}
        </Disclosure>
      )}
    </div>
  );
}

export interface ChatComposerProps {
  label: string;
  inputLabel: string;
  sendLabel: string;
  value: string;
  onValueChange: (draft: string) => void;
  onSend: (draft: string) => void;
  busy?: boolean;
  disabled?: boolean;
  submitOnEnter?: boolean;
  actions?: React.ReactNode;
  inputRef?: React.Ref<HTMLTextAreaElement>;
}
export function ChatComposer({
  label,
  inputLabel,
  sendLabel,
  value,
  onValueChange,
  onSend,
  busy,
  disabled,
  submitOnEnter,
  actions,
  inputRef,
}: ChatComposerProps) {
  const canSend = !busy && !disabled && !!value.trim();
  return (
    <form
      aria-label={label}
      aria-busy={busy}
      className="xui-chat-composer"
      {...compoundPart('chatComposer', 'root')}
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend(value);
      }}
    >
      <InputGroup.Root>
        <InputGroup.Textarea
          rows={1}
          ref={inputRef}
          aria-label={inputLabel}
          disabled={disabled}
          value={value}
          {...compoundPart('chatComposer', 'input')}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              !submitOnEnter ||
              event.key !== 'Enter' ||
              event.shiftKey ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.nativeEvent.isComposing ||
              event.keyCode === 229
            )
              return;
            event.preventDefault();
            if (!event.repeat && canSend) event.currentTarget.form?.requestSubmit();
          }}
        />
      </InputGroup.Root>
      {actions}
      <Button type="submit" disabled={!canSend} {...compoundPart('chatComposer', 'send')}>
        {sendLabel}
      </Button>
    </form>
  );
}
