# Orb Education

[![CI/CD](https://github.com/shubham17290/orbos-education-2/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shubham17290/orbos-education-2/actions/workflows/ci.yml)
[![E2E date robustness](https://github.com/shubham17290/orbos-education-2/actions/workflows/e2e-dates.yml/badge.svg)](https://github.com/shubham17290/orbos-education-2/actions/workflows/e2e-dates.yml)

**Education & Learning Management module of Orb OS.**
Project 02 (Education & Career Development System) · Module 01

Orb Education will cover four functional domains:

| Domain                              | Feature module             | Planned route  |
| ----------------------------------- | -------------------------- | -------------- |
| Learning & Course Management        | `src/features/courses`     | `/courses`     |
| Academic Planning & Study Schedules | `src/features/planner`     | `/planner`     |
| Examination Preparation Management  | `src/features/exams`       | `/exams`       |
| Assignment & Project Tracking       | `src/features/assignments` | `/assignments` |

> **Status: Phases 00–05 shipped (frontend-only).** All four domains are
> implemented with illustrative sample data, plus the dashboard, an academic
> calendar, CI and gated Vercel deployments. State lives in memory, so it
> resets on reload. There is no backend, account or AI integration yet, and
> the AI Study Assistant and Settings pages are placeholders. Phase reports are
> in [`docs/development-reports/`](docs/development-reports/).

## Tech stack

| Concern    | Choice                                                      |
| ---------- | ----------------------------------------------------------- |
| Framework  | Next.js 16.5 (App Router, Turbopack, Cache Components)      |
| UI runtime | React 19.3                                                  |
| Language   | TypeScript 5 (strict + `noUncheckedIndexedAccess`)          |
| Styling    | Tailwind CSS v4 (CSS-first tokens in `src/app/globals.css`) |
| Components | shadcn/ui conventions (`components.json`), Radix Slot, CVA  |
| Icons      | Lucide React                                                |
| Typography | Geist Sans / Geist Mono (self-hosted via `next/font/local`) |
| Validation | Zod 4                                                       |
| Unit tests | Vitest                                                      |
| Planned    | Supabase + PostgreSQL, React Hook Form, Playwright          |

## Getting started

Requirements: Node.js ≥ 20.9 (22 LTS recommended, see `.nvmrc`), npm.

```bash
npm install
cp .env.example .env.local   # optional in Phase 00 — defaults are safe
npm run dev                  # http://localhost:3000
```

## Scripts

| Script               | Purpose                                                    |
| -------------------- | ---------------------------------------------------------- |
| `npm run dev`        | Start the development server                               |
| `npm run build`      | Production build                                           |
| `npm run start`      | Serve the production build                                 |
| `npm run lint`       | ESLint (Next.js core-web-vitals + TypeScript + boundaries) |
| `npm run typecheck`  | Generate route types (`next typegen`) and run `tsc`        |
| `npm test`           | Run unit tests once (Vitest)                               |
| `npm run test:watch` | Run Vitest in watch mode                                   |
| `npm run verify`     | typecheck → lint → test → build (run before committing)    |
| `npm run test:e2e`   | Production build + Playwright E2E and axe accessibility    |

## CI/CD

Every pull request and every push to `main` runs **GitHub Actions**: one job
for formatting, typecheck, lint, unit tests and build, and one for the
Playwright + axe E2E suite. **Vercel** deploys happen only after both pass: a
preview for each PR, and production for `main` followed by a smoke test. A
weekly workflow reruns E2E under simulated dates (month ends, leap day, …).

One-time setup (a `VERCEL_TOKEN` secret and required status checks) and all
details are in [`docs/architecture/ci-cd.md`](docs/architecture/ci-cd.md).

## Project layout (short)

```
src/
├── app/          # Routes only (App Router): layouts, pages, route handlers
├── components/
│   ├── ui/       # shadcn/ui primitives (Button, Card, Badge, …)
│   └── layout/   # Structural building blocks (Container, …)
├── config/       # Site metadata + domain registry (single source of truth)
├── features/     # One self-contained module per functional domain
├── lib/          # Framework-agnostic utilities (cn, env validation)
└── types/        # Cross-cutting shared types (Entity, Result, …)
docs/             # Architecture, requirements, development reports
```

See [`docs/architecture/folder-structure.md`](docs/architecture/folder-structure.md) for the full layout.

## Documentation

- [Architecture overview](docs/architecture/overview.md)
- [Folder structure](docs/architecture/folder-structure.md)
- [Design system foundation](docs/architecture/design-system.md)
- [Module scope & requirements](docs/requirements/module-scope.md)
- [Phase 00 report](docs/development-reports/phase-00-report.md)

## Environment variables

All variables are documented in [`.env.example`](.env.example) and validated
by Zod in [`src/lib/env.ts`](src/lib/env.ts). Never commit `.env.local`, and
never give a server-only secret a `NEXT_PUBLIC_` prefix.

## Phase 01 dashboard

Visit `/dashboard` (the root redirects there) for the responsive overview, courses,
study visualization, activity timeline, academic progress, quick-action notices,
and light/dark appearance. The shell provides desktop collapse and a mobile drawer.

Prepared module routes are `/courses`, `/planner`, `/exams`, `/assignments`,
`/assistant`, and `/settings`. `/examinations` redirects to the Phase 00 canonical
`/exams` route. The four sample course cards lead to explicit upcoming learning
states. Alex Morgan and all academic records are illustrative, not signed-in data.

The dashboard is integrated into **Next.js**, not a separate Vite application.
No extra environment configuration or credentials are needed for the preview.
For an Arena preview, use `npm run dev -- --port 5173`.

Additional commands:

- `npm run test:e2e`: build, then run 14 Playwright tests against `next start` on port 4173.
- `npm run format:check`: check formatting of the dashboard additions without reformatting Phase 00.
- `npm audit`: dependency advisory check.
- `npm run start -- --port 3000`: serve a completed production build.

The browser suite uses npm-distributed Chromium for the restricted sandbox.
With regular Playwright browsers installed, use
`PLAYWRIGHT_USE_BUNDLED_BROWSER=1 npm run test:e2e` instead.

- [Dashboard architecture](docs/architecture/dashboard-architecture.md)
- [Original Phase 01 report](docs/development-reports/phase-01-report.md)
- [Phase 00 / Phase 01 conflict resolution](docs/development-reports/phase-01-conflict-resolution.md)
- [Desktop screenshot](docs/screenshots/dashboard-1440.png)
- [Mobile screenshot](docs/screenshots/dashboard-390.png)

Phase 02 has not been started.
