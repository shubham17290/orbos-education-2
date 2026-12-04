# Orb Education

**Education & Learning Management module of Orb OS.**
Project 02 (Education & Career Development System) · Module 01

Orb Education will cover four functional domains:

| Domain                               | Feature module                 | Planned route  |
| ------------------------------------ | ------------------------------ | -------------- |
| Learning & Course Management         | `src/features/courses`         | `/courses`     |
| Academic Planning & Study Schedules  | `src/features/planner`         | `/planner`     |
| Examination Preparation Management   | `src/features/exams`           | `/exams`       |
| Assignment & Project Tracking        | `src/features/assignments`     | `/assignments` |

> **Status: Phase 00 (foundation).** This phase sets up the repository
> architecture, design tokens and tooling. No business features exist yet.

## Tech stack

| Concern        | Choice                                                     |
| -------------- | ---------------------------------------------------------- |
| Framework      | Next.js 16.5 (App Router, Turbopack, Cache Components)     |
| UI runtime     | React 19.3                                                 |
| Language       | TypeScript 5 (strict + `noUncheckedIndexedAccess`)         |
| Styling        | Tailwind CSS v4 (CSS-first tokens in `src/app/globals.css`)|
| Components     | shadcn/ui conventions (`components.json`), Radix Slot, CVA |
| Icons          | Lucide React                                               |
| Typography     | Geist Sans / Geist Mono (self-hosted via `next/font/local`)|
| Validation     | Zod 4                                                      |
| Unit tests     | Vitest                                                     |
| Planned        | Supabase + PostgreSQL, React Hook Form, Playwright         |

## Getting started

Requirements: Node.js ≥ 20.9 (22 LTS recommended, see `.nvmrc`), npm.

```bash
npm install
cp .env.example .env.local   # optional in Phase 00 — defaults are safe
npm run dev                  # http://localhost:3000
```

## Scripts

| Script               | Purpose                                                  |
| -------------------- | -------------------------------------------------------- |
| `npm run dev`        | Start the development server                             |
| `npm run build`      | Production build                                         |
| `npm run start`      | Serve the production build                               |
| `npm run lint`       | ESLint (Next.js core-web-vitals + TypeScript + boundaries)|
| `npm run typecheck`  | Generate route types (`next typegen`) and run `tsc`      |
| `npm test`           | Run unit tests once (Vitest)                             |
| `npm run test:watch` | Run Vitest in watch mode                                 |
| `npm run verify`     | typecheck → lint → test → build (run before committing)  |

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
