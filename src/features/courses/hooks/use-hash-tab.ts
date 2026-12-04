'use client';

import { useCallback, useSyncExternalStore } from 'react';

export const COURSE_TABS = ['overview', 'curriculum', 'resources', 'activity'] as const;
export type CourseTab = (typeof COURSE_TABS)[number];

const EVENT = 'orb-course-tab-change';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function readTab(): CourseTab {
  const hash = window.location.hash.slice(1);
  return (COURSE_TABS as readonly string[]).includes(hash) ? (hash as CourseTab) : 'overview';
}

/**
 * Active course tab, mirrored in the URL hash (`/courses/x#curriculum`) so tabs
 * are deep-linkable without making the route dynamic. The server snapshot is
 * always "overview", keeping hydration deterministic.
 */
export function useHashTab(): [CourseTab, (tab: CourseTab) => void] {
  const tab = useSyncExternalStore(subscribe, readTab, () => 'overview' as const);
  const setTab = useCallback((next: CourseTab) => {
    const url = `${window.location.pathname}${window.location.search}#${next}`;
    window.history.replaceState(window.history.state, '', url);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [tab, setTab];
}
