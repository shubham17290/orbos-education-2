'use client';

import { useEffect, useState } from 'react';

/**
 * Current epoch time, re-read every `intervalMs` while `active` is true.
 * The interval is cleared when the component unmounts or `active` turns off,
 * so an idle or paused timer costs nothing. Consumers must derive durations
 * from timestamps (never from the number of ticks), so a value that is up to
 * one interval old is always safe.
 */
export function useNow(intervalMs: number, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, active]);
  return now;
}
