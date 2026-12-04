import type { ReactNode } from 'react';
import { CoursesProvider } from '@/features/courses';

/**
 * Shares one in-memory course store between `/courses` and every
 * `/courses/[courseId]` page, so edits survive client-side navigation within
 * the session (they are intentionally lost on reload — no persistence yet).
 */
export default function CoursesLayout({ children }: { children: ReactNode }) {
  return <CoursesProvider>{children}</CoursesProvider>;
}
