'use client';

import { useSyncExternalStore } from 'react';
import { formatTimestamp } from '../lib/format';

const subscribe = () => () => {};

/**
 * Renders a timestamp in the viewer's time zone. The server (and hydration)
 * pass use UTC, so prerendered markup is deterministic; the client then
 * switches to local time without a hydration mismatch.
 */
export function LocalTime({ value }: { value: string }) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <time dateTime={value}>
      {isClient ? formatTimestamp(value) : `${formatTimestamp(value, 'UTC')} UTC`}
    </time>
  );
}
