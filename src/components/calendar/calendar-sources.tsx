'use client';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CalendarSourceItem } from '@/types/calendar-source';
const Context = createContext<{
  items: CalendarSourceItem[];
  publish: (key: string, items: CalendarSourceItem[] | null) => void;
} | null>(null);
/** Read-only projections supplied by owning features. No event CRUD or scheduler here. */
export function CalendarSourcesProvider({ children }: { children: ReactNode }) {
  const [sources, setSources] = useState<Record<string, CalendarSourceItem[]>>({});
  const publish = useCallback(
    (key: string, items: CalendarSourceItem[] | null) =>
      setSources((old) => {
        if (items === null) {
          const next = { ...old };
          delete next[key];
          return next;
        }
        return { ...old, [key]: items };
      }),
    [],
  );
  const items = useMemo(() => Object.values(sources).flat(), [sources]);
  return <Context.Provider value={{ items, publish }}>{children}</Context.Provider>;
}
export function useCalendarSources() {
  const value = useContext(Context);
  if (!value) throw new Error('CalendarSourcesProvider is required');
  return value;
}
