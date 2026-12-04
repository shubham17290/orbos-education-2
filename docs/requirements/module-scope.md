# Module Scope — Orb Education

**Ecosystem:** Orb OS → Project 02: Education & Career Development System →
**Module 01: Education & Learning Management**

## 1. Purpose

Orb Education gives a learner one workspace to manage what they learn, when they
study, how they prepare for exams and what they must deliver. It must work
standalone and later plug into the wider Orb OS ecosystem through shared identity,
shared design tokens and a stable module API.

## 2. Functional domains

### 2.1 Learning & Course Management (`courses`)
- Courses with metadata such as provider/institution, instructor, term and status.
- Structure: modules → lessons/units, with ordering.
- Learning resources (links, notes, files), attached to a course or lesson.
- Progress tracking (lesson completion, course completion %).

### 2.2 Academic Planning & Study Schedules (`planner`)
- Academic terms/semesters and their date ranges.
- Academic goals (per term or per course) with target dates.
- Study sessions (planned vs. completed, duration, linked course/exam).
- Recurring weekly study schedule and a calendar-style overview.

### 2.3 Examination Preparation Management (`exams`)
- Exams with date, type, linked course and weight.
- Syllabus/topic breakdown with a coverage and confidence status for each topic.
- Revision plans that schedule topics ahead of the exam date.
- Practice tracking (mock tests and scores) and results.

### 2.4 Assignment & Project Tracking (`assignments`)
- Assignments and projects with due dates, priority and status workflow.
- Milestones/sub-tasks for larger projects.
- Submission status and grade/feedback recording.
- Deadline awareness (upcoming, overdue).

### 2.5 Cross-domain relationships
- Course ⟶ Exams, Assignments, Study sessions, Resources.
- Term ⟶ Courses, Goals.
- Exam ⟶ Revision plan ⟶ Study sessions.

## 3. Non-functional requirements

| Area            | Requirement                                                         |
| --------------- | ------------------------------------------------------------------- |
| Architecture    | Feature-module isolation, thin routes, swappable data layer         |
| Type safety     | Strict TypeScript; Zod validation at every trust boundary           |
| Security        | Supabase Auth + Row Level Security; no secrets in client bundles    |
| Accessibility   | WCAG 2.2 AA target; keyboard operable; visible focus                |
| Responsiveness  | Mobile-first, usable from 360px wide                                |
| Theming         | Light/dark via semantic tokens; Orb OS re-themable                  |
| Performance     | Server-first rendering; static shell plus streaming (Cache Components) |
| Quality gate    | `npm run verify` green before every commit                          |
| Integration     | Path-independent routing (`basePath`-ready); shared Orb OS identity |

## 4. Out of scope (Module 01)

- Career planning, job tracking and skill frameworks (other Project 02 modules).
- AI tutoring, content generation or recommendations.
- Content authoring/hosting of course videos (LMS-provider features).
- Multi-tenant institution administration.
- Payments.

## 5. Phase 00 scope (this phase)

Phase 00 covers the foundation only: repository structure, tooling, design
tokens, documentation and the feature module boundaries.
It explicitly excludes the dashboard, business features, mock data,
AI integrations and backend services.

## 6. Open questions (to resolve before or during Phase 01)

1. Will Orb OS host modules under a shared domain with sub-paths (`basePath`) or
   on separate sub-domains?
2. Is there a shared Orb OS Supabase project, or does each module own its
   own project and federate identity?
3. Target users: individual learners only, or also mentors and parents (shared views)?
4. Time zone and locale requirements for schedules (default to the user's
   local timezone, store UTC).
