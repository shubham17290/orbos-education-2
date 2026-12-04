'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PLANNER_SECTIONS } from '../constants';

/** Section navigation for the planner's nested routes (real links, so each section is addressable). */
export function PlannerNav() {
  const pathname = usePathname();
  return (
    <nav className="pl-nav" aria-label="Planner sections">
      <ul>
        {PLANNER_SECTIONS.map((section) => {
          const active = pathname === section.href;
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                className="pl-nav-link"
                aria-current={active ? 'page' : undefined}
                scroll={false}
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
