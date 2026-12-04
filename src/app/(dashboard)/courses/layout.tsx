import type { ReactNode } from 'react';

/** The shared in-memory course provider now lives in the dashboard layout for cross-module links. */
export default function CoursesLayout({ children }: { children: ReactNode }) {
  return children;
}
