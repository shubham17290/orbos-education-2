# Folder Structure

Legend: **(exists)** created in Phase 00 · _(planned)_ created when first needed.

```
orbos-education-2/
├── AGENTS.md                    (exists) Next.js agent notes + project rules
├── README.md                    (exists)
├── .editorconfig                (exists)
├── .env.example                 (exists) environment contract
├── .gitignore                   (exists)
├── .nvmrc                       (exists) Node 22
├── components.json              (exists) shadcn/ui CLI configuration
├── eslint.config.mjs            (exists) flat config + feature-boundary rule
├── .github/                     (exists) CI/CD workflows, setup action, deploy script
├── vercel.json                  (exists) disables Vercel Git auto-deploys
├── next.config.ts               (exists)
├── package.json                 (exists)
├── tsconfig.json                (exists) strict, `@/*` → `src/*`
├── vitest.config.mts            (exists)
├── playwright.config.ts         (exists)
├── e2e/                         (exists) Playwright specs + date fixture
├── supabase/                    (planned) migrations/, seed.sql, config.toml
├── public/                      (planned) static assets
├── docs/
│   ├── architecture/
│   │   ├── overview.md          (exists)
│   │   ├── folder-structure.md  (exists)
│   │   ├── design-system.md     (exists)
│   │   ├── public-api.md        (exists) stable feature/route API contract
│   │   └── ci-cd.md             (exists) CI/CD + Vercel deployment guide
│   ├── requirements/
│   │   └── module-scope.md      (exists)
│   └── development-reports/
│       └── phase-00-report.md   (exists)
└── src/
    ├── app/                     Routing only
    │   ├── layout.tsx           (exists) root layout, fonts, metadata
    │   ├── page.tsx             (exists) Phase 00 foundation page (not a dashboard)
    │   ├── not-found.tsx        (exists)
    │   ├── icon.svg             (exists) app icon
    │   ├── globals.css          (exists) design tokens + Tailwind theme
    │   └── (workspace)/         (planned) authenticated shell
    │       ├── layout.tsx
    │       ├── courses/  planner/  exams/  assignments/
    ├── components/
    │   ├── ui/                  (exists) shadcn primitives: button, card, badge
    │   ├── layout/              (exists) container
    │   └── shared/              (planned) composed, domain-agnostic components
    ├── config/
    │   ├── site.ts              (exists) app metadata
    │   ├── modules.ts           (exists) domain registry
    │   └── modules.test.ts      (exists)
    ├── features/
    │   ├── README.md            (exists) feature module conventions
    │   ├── courses/             (exists) index.ts + README.md
    │   ├── planner/             (exists) index.ts + README.md
    │   ├── exams/               (exists) index.ts + README.md
    │   └── assignments/         (exists) index.ts + README.md
    ├── hooks/                   (planned) shared client hooks
    ├── lib/
    │   ├── utils.ts             (exists) cn(), assertNever()
    │   ├── utils.test.ts        (exists)
    │   ├── env.ts               (exists) Zod-validated public env
    │   ├── env.test.ts          (exists)
    │   └── supabase/            (planned) server.ts, client.ts, database.types.ts
    └── types/
        ├── common.ts            (exists) Id, Entity, Result, AppError, Paginated
        └── index.ts             (exists)
```

## Inside a feature module

```
src/features/<feature>/
├── index.ts          public API (the only import target from outside)
├── README.md         responsibility & status
├── components/       *.tsx (Server Components by default)
├── hooks/            use-*.ts (client)
├── schemas/          *.schema.ts (Zod; types via z.infer)
├── types/            *.ts
├── data/             repository.ts (interface), supabase-repository.ts, *.test.ts
├── actions/          *.action.ts ("use server")
├── lib/              pure functions + tests
└── constants.ts
```

## Naming conventions

| Item             | Convention                          | Example                      |
| ---------------- | ----------------------------------- | ---------------------------- |
| Files & folders  | kebab-case                          | `course-card.tsx`            |
| React components | PascalCase export                   | `export function CourseCard` |
| Hooks            | `use-` file, `useX` export          | `use-study-timer.ts`         |
| Zod schemas      | `xSchema`, type `X`                 | `courseSchema`, `Course`     |
| Server Actions   | verb-noun + `Action`                | `createCourseAction`         |
| Tests            | `*.test.ts(x)` next to the source   | `utils.test.ts`              |
| E2E specs        | `e2e/<flow>.spec.ts`                | `e2e/create-course.spec.ts`  |
| Route segments   | lowercase, kebab-case, plural nouns | `/courses/[courseId]`        |

## Phase 04 additions

`features/exams` now contains components, schemas, inferred types, pure analytics,
course-link reconciliation, sample data, centralized in-memory state, an optional
planner integration port, styles and focused tests. The examination routes use its
public API. `components/ui` owns the promoted dialog/field/confirmation/empty-state
primitives; course paths re-export them for compatibility. Dashboard layout is the
single owner of the shared course/examination providers. See
[examination management](examination-management.md) for detailed boundaries and the
pending real Academic Planner handoff.
