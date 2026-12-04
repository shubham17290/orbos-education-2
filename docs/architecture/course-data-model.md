# Course Data Model (Phase 02)

Source of truth: `src/features/courses/types/index.ts` (types),
`src/features/courses/constants.ts` (enumerations) and
`src/features/courses/schemas/index.ts` (validation).

The store is **normalized**: flat arrays that reference each other by id. This
mirrors relational tables, so a future persistence layer (e.g. Supabase, in a
later approved phase) can map one-to-one without reshaping the UI.

```
Course 1───* CourseSection 1───* Topic
   │                                 │
   └──────* LearningResource *───0..1┘   (topicId null ⇒ course-level)
   └──────* LearningActivity
```

All entities extend the Phase 00 `Entity` (`id`, `createdAt`, `updatedAt`,
with ISO-8601 timestamps).

## Course

| Field                | Type                                                                 | Notes                                                       |
| -------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| `title`              | string (3–120)                                                       | required                                                    |
| `description`        | string (≤600)                                                        | may be empty                                                |
| `category`           | `computer-science` · `programming` · `mathematics` · `artificial-intelligence` · `web-development` · `competitive-examinations` · `other` | |
| `instructor`         | string \| null                                                       | "Instructor or source", optional                            |
| `tone`               | `green` · `purple` · `orange` · `blue`                               | Phase 01 tone palette                                       |
| `icon`               | one of 9 presets (`cpu`, `code`, `sigma`, `brain`, `trophy`, …)      | visual selection; no uploads                                |
| `startDate`          | `YYYY-MM-DD` \| null                                                 | calendar date, no time zone                                 |
| `targetDate`         | `YYYY-MM-DD` \| null                                                 | must be ≥ `startDate` when both are set                     |
| `status`             | `not-started` · `in-progress` · `completed` · `archived`             | lifecycle; kept in sync with topics (see architecture doc) |
| `lastStudiedAt`      | ISO date-time \| null                                                | set when a topic is started or completed                    |
| `lastStudiedTopicId` | Id \| null                                                           | cleared if that topic is deleted                            |

## CourseSection

| Field         | Type          | Notes                                              |
| ------------- | ------------- | -------------------------------------------------- |
| `courseId`    | Id            |                                                    |
| `title`       | string (2–120)|                                                    |
| `description` | string (≤400) |                                                    |
| `order`       | number        | 0-based and contiguous per course; renumbered on delete |

## Topic

| Field              | Type                                          | Notes                                     |
| ------------------ | --------------------------------------------- | ----------------------------------------- |
| `courseId`         | Id                                            | denormalized for fast course queries      |
| `sectionId`        | Id                                            | must belong to the same course            |
| `title`            | string (2–140)                                |                                           |
| `description`      | string (≤400)                                 |                                           |
| `estimatedMinutes` | integer 5–600 \| null                         | "Estimated duration"                      |
| `status`           | `not-started` · `in-progress` · `completed`   |                                           |
| `order`            | number                                        | 0-based per section                       |
| `completedAt`      | ISO date-time \| null                         | set on completion, cleared when reopened  |

A topic's resources are the `LearningResource` rows whose `topicId` equals its
id. They are not embedded, so they cannot become duplicated or stale.

## LearningResource

| Field         | Type                                                                            | Notes                                                       |
| ------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `courseId`    | Id                                                                              |                                                             |
| `topicId`     | Id \| null                                                                      | optional association; `null` = whole course                 |
| `title`       | string (2–140)                                                                  |                                                             |
| `type`        | `video` · `article` · `documentation` · `pdf` · `website` · `book` · `notes` · `other` |                                                      |
| `reference`   | string (≤500)                                                                   | URL or textual reference (see rules below)                  |
| `description` | string (≤400)                                                                   |                                                             |

**Reference rules**

- `video`, `article`, `documentation` and `website` require an absolute
  `http(s)` URL.
- `pdf`, `book`, `notes` and `other` accept a URL *or* plain text such as
  "CLRS, chapter 6" or "Notes: page 4". Anything that looks like a URL but is
  not `http(s)` is rejected: `scheme://…`, `javascript:`, `data:`,
  `vbscript:`, `file:`, `blob:`, `about:` and `www.…`.
- Only references that pass `isSafeHttpUrl` are rendered as links.

## LearningActivity

| Field         | Type                                                                                                     | Notes                              |
| ------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `type`        | `course-created` · `section-added` · `topic-completed` · `topic-reopened` · `resource-added` · `course-completed` · `topic-added` · `course-archived` | the six required types plus two extras |
| `courseId`    | Id                                                                                                       |                                    |
| `description` | string                                                                                                   | e.g. `Completed “Deadlocks”`       |
| `occurredAt`  | ISO date-time                                                                                            |                                    |
| `origin`      | `sample` · `session`                                                                                     | sample entries are labelled "Sample" |

Activity is append-only. It is removed only when its course is deleted.

## Derived values (never stored)

| Value                     | Function                    | Formula                                                          |
| ------------------------- | --------------------------- | ---------------------------------------------------------------- |
| Course progress %         | `getCourseProgress`         | completed topics ÷ total topics × 100 (0 when no topics)        |
| Section progress %        | `getSectionProgress`        | same formula over the section's topics                           |
| Completed sections        | `getCourseProgress`         | sections with ≥1 topic, all completed                            |
| Library stats             | `getLibraryStats`           | counts by status; overall % topic-weighted over non-archived     |
| Next recommended topic    | `getNextRecommendedTopic`   | first in-progress, else first not-started (curriculum order)     |
| Estimated time remaining  | `CourseOverview`            | sum of `estimatedMinutes` of incomplete topics                   |

## Form values versus domain values

Form schemas keep every field as a string, exactly as HTML inputs produce
them, so React Hook Form's input and output types match. `lib/mappers.ts`
converts in both directions: `'' → null` for optional fields,
`'45' → 45` for minutes, and trimmed strings.

## Illustrative sample data

`data/sample-data.ts` seeds 7 courses. All timestamps are fixed, so server
and client markup match.

| Id               | Title                         | Category                 | Topics (done/total) | Status       |
| ---------------- | ----------------------------- | ------------------------ | ------------------- | ------------ |
| `btech-cs`       | B.Tech Computer Science       | Computer Science         | 24 / 40             | In Progress  |
| `gate-cs`        | GATE CS Preparation           | Competitive Examinations | 18 / 50             | In Progress  |
| `gate-da`        | GATE DA Preparation           | Competitive Examinations | 12 / 40             | In Progress  |
| `mern-stack`     | MERN Stack Development        | Web Development          | 21 / 30             | In Progress  |
| `linear-algebra` | Linear Algebra Essentials     | Mathematics              | 12 / 12             | Completed    |
| `ml-foundations` | Machine Learning Foundations  | Artificial Intelligence  | 0 / 10              | Not Started  |
| `c-programming`  | C Programming Refresher       | Programming              | 6 / 8               | Archived     |

The first four courses share ids and topic counts with the Phase 01 dashboard
(`src/data/dashboard.ts`, unchanged). A unit test keeps the two in sync, so
the dashboard's "Continue learning" links land on matching course pages.
