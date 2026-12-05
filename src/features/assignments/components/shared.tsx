'use client';
import { useSyncExternalStore, type ReactNode } from 'react';
import { Plus, ClipboardList } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { localDay, label } from '../lib/derived';
const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);
  window.addEventListener('focus', notify);
  document.addEventListener('visibilitychange', notify);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', notify);
    document.removeEventListener('visibilitychange', notify);
  };
};
export function useWorkToday() {
  return useSyncExternalStore(
    subscribe,
    () => localDay(),
    () => '',
  );
}
export function Status({ value }: { value: string }) {
  return <span className={`aw-status aw-status-${value}`}>{label(value)}</span>;
}
export function WorkNote() {
  return (
    <p className="cm-session-note">
      <strong>Illustrative sample · in-memory only.</strong> Changes survive navigation in this tab,
      but reload restores samples. No academic work, files, or submissions are saved permanently.
      “Submitted” records your report of submission; this app sends nothing to an institution.
    </p>
  );
}
export function Add({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="button primary" onClick={onClick}>
      <Plus size={15} />
      {children}
    </button>
  );
}
export function Heading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="aw-section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Metrics({
  items,
}: {
  items: { label: string; value: string | number; note?: string }[];
}) {
  return (
    <div className="aw-metrics">
      {items.map((i) => (
        <article key={i.label}>
          <p>{i.label}</p>
          <strong>{i.value}</strong>
          {i.note && <small>{i.note}</small>}
        </article>
      ))}
    </div>
  );
}
export function Blank({
  title = 'Nothing here yet',
  description = 'Create a record or adjust the filters to get started.',
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <EmptyState icon={ClipboardList} title={title} description={description} action={action} />
  );
}
export const displayDate = (d: string | null) =>
  d
    ? new Intl.DateTimeFormat('en', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${d}T12:00:00Z`))
    : 'Not set';
