'use client';

import { useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';
let sessionTheme: Theme | undefined;
const eventName = 'orb-appearance-change';

function readTheme(): Theme {
  if (sessionTheme) return sessionTheme;
  try {
    const value = localStorage.getItem('orb-theme');
    if (value === 'light' || value === 'dark') return value;
  } catch {
    /* Appearance still works when storage is unavailable. */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function subscribe(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  window.addEventListener(eventName, onChange);
  window.addEventListener('storage', onChange);
  media.addEventListener('change', onChange);
  return () => {
    window.removeEventListener(eventName, onChange);
    window.removeEventListener('storage', onChange);
    media.removeEventListener('change', onChange);
  };
}
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, (): Theme => 'light');
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem('orb-theme', next);
    } catch {
      sessionTheme = next;
    }
    window.dispatchEvent(new Event(eventName));
  }
  return { theme, toggleTheme };
}
