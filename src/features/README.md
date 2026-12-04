# Feature modules

Each functional domain of Orb Education is a self-contained feature module.
Folders are created **on demand** — only add a sub-folder when the first file
for it is written (no empty placeholder directories).

```
src/features/<feature>/
├── index.ts          # Public API — the ONLY entry point other code may import
├── components/       # Feature-specific React components
├── hooks/            # Feature-specific client hooks
├── schemas/          # Zod schemas (form + API validation); source of TS types
├── types/            # Domain types not derived from schemas
├── data/             # Data access: repository interface + implementations (server-only)
├── actions/          # Server Actions (mutations) — validate with schemas, call data/
├── lib/              # Pure domain logic / helpers (unit-tested)
└── constants.ts      # Feature-level constants
```

## Rules

1. **Public API only.** Code outside a feature imports `@/features/<feature>`,
   never `@/features/<feature>/<internal>` (enforced by ESLint
   `no-restricted-imports`). Inside a feature, use relative imports.
2. **No cross-feature internals.** If two features need the same thing, promote
   it to `src/components`, `src/lib` or `src/types`.
3. **Routes stay thin.** `src/app/**/page.tsx` composes feature components and
   calls feature data functions; business logic lives in the feature.
4. **Server/client boundary.** `data/` and `actions/` are server-only.
   Client components receive plain serialisable data via props.
5. **Tests live next to code** as `*.test.ts(x)`.

## Modules

| Folder         | Domain                               | Route (planned) |
| -------------- | ------------------------------------ | --------------- |
| `courses/`     | Learning & Course Management         | `/courses`      |
| `planner/`     | Academic Planning & Study Schedules  | `/planner`      |
| `exams/`       | Examination Preparation Management   | `/exams`        |
| `assignments/` | Assignment & Project Tracking        | `/assignments`  |
