# Course Management — Architecture (Phase 02)

Learning & Course Management is the first Orb Education domain with working
workflows. It is **frontend-only**: all data lives in an in-memory store for
the current browser session. There is no backend, database, Supabase, API
route, or simulated network request. Reloading the page restores the
illustrative sample data, and the UI says so wherever data can be changed
(`SessionNote`).

## Routes

| Route                 | File                                              | Renders                                                     |
| --------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| `/courses`            | `src/app/(dashboard)/courses/page.tsx`            | `CoursesWorkspace`                                          |
| `/courses/[courseId]` | `src/app/(dashboard)/courses/[courseId]/page.tsx` | `CourseDetail` (ids resolved on the client)                 |
| (layout)              | `src/app/(dashboard)/courses/layout.tsx`          | `CoursesProvider`, shared by both routes                    |

- The provider sits in the `courses` layout, so the store survives client-side
  navigation between the overview and detail pages within the session.
- `generateStaticParams` prerenders the seven sample course ids. Other ids
  (courses created this session) render on demand, and the client resolves
  them against the store.
- Unknown ids show an in-page "We couldn’t find that course" state
  (`<h1>` plus a link back). `generateMetadata` marks every non-sample id as
  `noindex, nofollow`. `notFound()` is no longer used for course ids: a
  server 404 would also reject courses that exist only in the browser.
- Detail tabs are mirrored in the URL hash (`#overview`, `#curriculum`,
  `#resources`, `#activity`) through `useHashTab`, so "Continue learning"
  links can deep-link to `#curriculum`. The server snapshot is always
  `overview`, which keeps hydration deterministic.

## Feature module layout

```
src/features/courses/
├── index.ts                 public API — the only import path for app code (ESLint-enforced)
├── constants.ts             enum tuples + display labels (categories, statuses, resource types, tones, icons)
├── types/                   domain model (see course-data-model.md)
├── schemas/                 Zod form schemas + isSafeHttpUrl
├── lib/
│   ├── progress.ts          pure derived-progress functions
│   ├── filters.ts           search / category / status filtering and counts
│   ├── mappers.ts           form values ⇄ domain inputs
│   └── format.ts            dates, durations, pluralisation
├── state/
│   ├── courses-reducer.ts   pure reducer: CRUD, cascades, status sync, activity log
│   ├── courses-context.ts   context type + useCourses()
│   └── courses-provider.tsx useReducer store, validation, toasts, shared course dialog
├── hooks/use-hash-tab.ts    URL-hash–backed tab state
├── data/sample-data.ts      ILLUSTRATIVE seed data (createSampleState)
├── components/              UI (overview, cards, list, dialogs, detail tabs…)
├── courses.css              feature styles, all prefixed `cm-`
└── tests/                   Vitest unit tests (progress, schemas, filters, reducer, sample data)
```

The spec suggested `utils/`. The project already uses `lib/` for helpers
(`src/lib`), so `lib/` is used here too, and the store lives in `state/`. The
public hook is `useCourses()`.

## State management

```
UI component ──calls──▶ useCourses().createTopic(values)
                          │ 1. Zod validate (schema)          → Result<AppError> on failure
                          │ 2. map to domain input (mappers)
                          │ 3. dispatch({ type, id, input, eventId, now })
                          ▼
                    coursesReducer (pure)                     → new CoursesState
                          │
                    progress / filters (pure, derived on render)
```

- **One store, one provider.** `useReducer(coursesReducer, undefined,
  createSampleState)`, with no external state library.
- **Pure, deterministic reducer.** Ids (`crypto.randomUUID`) and timestamps
  come from the provider through the action, so the reducer can be tested
  without mocks. An unknown or inconsistent reference returns the same state
  object unchanged.
- **Reusable CRUD surface.** Every create and update returns
  `Result<{ id }, AppError>` (Phase 00 `Result` and `AppError` types).
  Validation failures produce a `VALIDATION` error with `fieldErrors`. Forms
  also validate client-side with `react-hook-form` and `zodResolver` using
  the same schemas.
- **Feedback.** Toasts are announced through a single polite live region
  (`role="status"`). At most 3 are shown, each auto-dismisses after 5 s, and
  each can be dismissed manually.
- **Shared course dialog.** `openCourseForm({ courseId? })` opens the single
  create/edit dialog rendered by the provider, so the overview, card menus and
  detail header all use the same form.

### Integrity rules (reducer)

| Action                     | Effect                                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| delete course              | removes its sections, topics, resources and activity                                                              |
| delete section             | removes its topics; their resources are **kept** and detached to course level; remaining sections are renumbered |
| delete topic               | resources are kept at course level; course status re-synced                                                       |
| create resource            | a `topicId` from another course is dropped (stored as course-level)                                              |
| topic create/update/status | course status re-synced (see below); `lastStudiedAt` / `lastStudiedTopicId` updated when work starts or completes |
| move section / topic       | swaps `order` with its neighbour inside the same course / section; no-op at the edges                            |

### Automatic course status

The course status is a lifecycle field that the user can set, but the
reducer keeps it consistent with the curriculum:

- all topics completed (and at least one exists) → `completed`, logging a
  `course-completed` activity
- `completed` and a topic is reopened or added → back to `in-progress`
- `not-started` and any topic starts or completes → `in-progress`
- `archived` is never changed automatically. Restoring derives the status
  from progress.

## Progress (always derived)

`lib/progress.ts` computes everything on render from topic statuses. No
percentage is stored anywhere.

- `calculatePercent(completed, total)` = `round(completed / total × 100)`,
  clamped to 0–100. It returns **0 when `total` is 0**, and summaries also
  expose `hasTopics: false`, so the UI shows "No topics yet" instead of a
  misleading 0%.
- Course progress and section progress use the same function.
- Library-wide overall progress is topic-weighted across non-archived
  courses. The sample data gives 87 / 182 = 48%.
- Next recommended topic: the first `in-progress` topic in curriculum order,
  otherwise the first `not-started` one, otherwise `null`.

## Security and honesty

- Resource links render as `<a target="_blank" rel="noopener noreferrer">`
  **only** when `isSafeHttpUrl` passes: an absolute `http:` or `https:` URL
  with a dotted hostname. Everything else is rendered as plain text, so
  `javascript:`, `data:` and similar schemes can never become links. The
  schema also rejects them.
- No uploads. Resources are links or textual references only.
- Sample activities are labelled **Sample**. Activities created in the session
  are labelled **This session**.
- No `fetch`, server actions or route handlers. An E2E test asserts that CRUD
  produces zero non-GET or off-origin requests.

## Accessibility

- Radix Dialog, DropdownMenu and Tabs provide focus trapping, roving focus and
  ARIA roles. Course dialogs restore focus to their opener, or to
  `#main-content` when the opener has been deleted.
- Destructive actions use an `alertdialog` with **Cancel first**.
- Form errors are linked with `aria-describedby` and `aria-invalid` and
  announced with `role="alert"`.
- Filter chips and view toggles use `aria-pressed`. Section toggles use
  `aria-expanded` and `aria-controls`.
- Topic completion is a native checkbox labelled by the topic title.
- Axe (WCAG 2.0/2.1/2.2 A and AA) passes on the overview, the open dialog,
  every detail tab, and the dark theme.

## Styling and responsiveness

The feature reuses the Phase 01 tokens and classes (`panel`, `stat-card`,
`course-card`, `badge`, `button`, `dropdown`, `dialog-content`,
`input-field`, tone classes). Its own classes, all prefixed `cm-`, live in
`courses.css`, which the provider imports. They follow the Phase 01
breakpoints (≥1500, ≤1250, ≤1050, ≤760, plus ≤480 for wrapping tabs). The
dark theme works through the shared CSS variables, plus `cm-danger` tokens
for each theme.

## Dependencies added

| Package               | Why                                                                              |
| --------------------- | -------------------------------------------------------------------------------- |
| `react-hook-form`     | form state, touched/submit validation, minimal re-renders                        |
| `@hookform/resolvers` | wires the existing Zod schemas into react-hook-form                              |
| `@radix-ui/react-tabs`| accessible detail-page tabs (same Radix family already used for Dialog/Dropdown) |

`npm audit` reports 0 vulnerabilities after installation.
