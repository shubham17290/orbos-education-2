'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { Info, Plus } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { humanize } from './record-editor';

/** Local calendar dates, not UTC dates; recheck at least once a minute and on return to the tab. */
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener('focus', onChange);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', onChange);
    document.removeEventListener('visibilitychange', onChange);
  };
};
export function useToday() {
  return useSyncExternalStore(
    subscribe,
    () => localDate(),
    () => '',
  );
}
export const numberText = (value: number | null, suffix = '') =>
  value === null ? '—' : `${Number(value.toFixed(1))}${suffix}`;
export const dateText = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('en', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${value}T12:00:00Z`))
    : 'Date not set';
export function Status({ value }: { value: string }) {
  return <span className={`em-status em-status-${value}`}>{humanize(value)}</span>;
}
export function SessionNote() {
  return (
    <div className="cm-session-note">
      <Info size={15} />
      <p>
        <strong>Illustrative data · in-memory workspace.</strong> Your changes last only while this
        page session is open. Reloading resets the data; nothing is saved permanently. All sample
        dates and scores are illustrative, not official examination information.
      </p>
    </div>
  );
}
export function PanelHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="em-section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="button primary" onClick={onClick}>
      <Plus size={14} />
      {children}
    </button>
  );
}
export function Blank({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return <EmptyState icon={Info} title={title} description={description} action={action} />;
}
export function Metrics({
  items,
}: {
  items: { label: string; value: ReactNode; note?: string }[];
}) {
  return (
    <div className="em-metrics">
      {items.map((item) => (
        <article key={item.label} className="em-metric">
          <p>{item.label}</p>
          <strong>{item.value}</strong>
          {item.note && <small>{item.note}</small>}
        </article>
      ))}
    </div>
  );
}
