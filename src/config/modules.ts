import {
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";

/**
 * Registry of the functional domains of Orb Education.
 *
 * This is the single source of truth for domain identity, route segments and
 * accent tokens. Navigation, breadcrumbs and Orb OS shell integration should
 * derive from it rather than hard-coding paths.
 *
 * `status` reflects delivery state — "planned" domains have no business workflows yet; UI preview routes may exist.
 * "in-progress" domains have working UI workflows but are not yet complete (e.g. no persistence).
 */
export const DOMAIN_IDS = [
  "courses",
  "planner",
  "exams",
  "assignments",
] as const;

export type DomainId = (typeof DOMAIN_IDS)[number];

export type DomainStatus = "planned" | "in-progress" | "available";

export interface DomainDefinition {
  id: DomainId;
  /** Display name. */
  name: string;
  /** One-line summary of responsibility. */
  summary: string;
  /** App Router segment the domain will own (no base path prefix). */
  href: `/${string}`;
  icon: LucideIcon;
  /** Tailwind text color utility bound to the domain accent token. */
  accentClassName: string;
  status: DomainStatus;
}

export const domains: readonly DomainDefinition[] = [
  {
    id: "courses",
    name: "Learning & Course Management",
    summary: "Courses, modules, lessons, learning resources and progress.",
    href: "/courses",
    icon: BookOpen,
    accentClassName: "text-domain-courses",
    // Phase 02: frontend workflows with an in-memory session store; no persistence yet.
    status: "in-progress",
  },
  {
    id: "planner",
    name: "Academic Planning & Study Schedules",
    summary: "Terms, academic goals, study sessions and weekly schedules.",
    href: "/planner",
    icon: CalendarClock,
    accentClassName: "text-domain-planner",
    // Phase 03: frontend workflows with an in-memory session store; no persistence yet.
    status: "in-progress",
  },
  {
    id: "exams",
    name: "Examination Preparation",
    summary: "Exams, syllabus coverage, revision plans and practice tracking.",
    href: "/examinations",
    icon: GraduationCap,
    accentClassName: "text-domain-exams",
    status: "in-progress",
  },
  {
    id: "assignments",
    name: "Assignment & Project Tracking",
    summary: "Assignments, projects, milestones, deadlines and submissions.",
    href: "/assignments",
    icon: ClipboardCheck,
    accentClassName: "text-domain-assignments",
    status: "in-progress",
  },
];

export function getDomain(id: DomainId): DomainDefinition {
  const domain = domains.find((d) => d.id === id);
  if (!domain) {
    throw new Error(`Unknown domain: ${id}`);
  }
  return domain;
}
