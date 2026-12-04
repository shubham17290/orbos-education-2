import { Info } from 'lucide-react';

/** Honest persistence disclosure shown wherever data can be changed. */
export function SessionNote({ compact = false }: { compact?: boolean }) {
  return (
    <p className={compact ? 'cm-session-note compact' : 'cm-session-note'}>
      <Info size={14} aria-hidden="true" />
      <span>
        Changes are kept in memory for this browser session only. Reloading the page restores the
        illustrative sample data; nothing is saved permanently.
      </span>
    </p>
  );
}
