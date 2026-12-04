'use client';

import type { ReactNode } from 'react';
import { SessionNote } from '@/features/courses';
import { usePlanner } from '../state/planner-context';
import { PlannerNav } from './planner-nav';
import { PlannerLoading } from './planner-ui';

/**
 * Common frame for every planner section: page heading, section navigation
 * and the in-memory disclosure. Content renders only after the client has
 * seeded the planner for the viewer's local date.
 */
export function PlannerPage({
  id,
  eyebrow,
  title,
  subtitle,
  actions,
  meta,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
}) {
  const { ready } = usePlanner();
  return (
    <section className="cm-page pl-page" aria-labelledby={id}>
      <header className="page-heading cm-page-heading pl-page-heading">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1 id={id}>{title}</h1>
          <p>{subtitle}</p>
          {meta}
        </div>
        {actions && <div className="cm-heading-actions pl-heading-actions">{actions}</div>}
      </header>
      <PlannerNav />
      {ready ? children : <PlannerLoading />}
      <SessionNote compact />
    </section>
  );
}
