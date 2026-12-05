# Academic project management

## Domain

Projects share the normalized academic-work store and task/resource infrastructure
with assignments but have their own lifecycle and fields. Categories support
university mini/major, software development, research, programming, personal
learning and other projects.

Fields: name/title, description, category, course/subject/topic and optional
exam/syllabus links, objectives, start date, target completion date, priority,
status, optional technology stack, repository URL and documentation URL. Resources
are separately owned ResourceReferences, including live course-resource links.
Repository/documentation/resource URLs must be HTTP(S) without embedded credentials;
external links use `target=_blank` with `rel=noopener noreferrer`.

Statuses: planning, not started, in progress, on hold, completed, archived. Priority
supports low/medium/high/critical. Unknown dates and optional links remain nullable.
End dates cannot precede start dates.

## Interface and operations

The Projects section of `/assignments` and `/projects` expose creation, search,
status/subject/deadline filtering, cards, edit, archive/restore, confirmed delete
and source detail navigation. `/projects/[projectId]` includes overview,
objectives, technology and links, timeline dates, progress, tasks/subtasks,
resources, upcoming original deadlines and recent activity.

Archived projects retain data but hide/disable task/resource writes. Reducer guards
also reject archived child mutations. Restore returns the lifecycle to Planning;
it does not infer or retain a prior lifecycle status. Editing project configuration
itself remains available so it can be restored through the same form.

Deleting a project cascades through its tasks/subtasks, resources and own history,
not its course/exam or linked authoritative study sessions. Deletion/archival also
removes its projected work/calendar deadlines on the next state projection.

## Progress and completion

Progress is the percentage of **leaf tasks** completed among all project leaf
tasks. Parent tasks are aggregate containers and are not counted twice. Empty
projects have 0%, not 100% through vacuous completion.

A project may be marked Completed only when it has at least one leaf and all leaves
are completed. Completing tasks can yield 100% task progress while lifecycle remains
In Progress until the user explicitly completes the project. Reopening/adding a
required incomplete leaf reopens an already Completed project. There is no hidden
manual progress override or fabricated completion probability.

The analytics show total/active/completed/on-hold projects and mean current progress
among nonarchived projects. Active excludes completed, on-hold and archived. Mean
progress is unweighted across projects; absent projects yield an unknown/em dash.

Project progress history consists of timestamped `Progress:<percent>` activities
recorded when edits change derived progress. Initial illustrative history is marked
sample. No past timeline is reconstructed from the present task set. Recent history
is bounded, not persistent. Target dates are user plans, not system predictions.

## Planner and future storage

Project/task deadlines reuse the Phase 03 calendar projection extension. They are
not inserted into the planner's event collection. Tasks reference existing planner
sessions and can open its form; deleting work does not delete those sessions.

A future backend must provide ownership/authentication, durable versioned entities,
foreign-key constraints, transactional cascades and completion rules, immutable
history/progress observations, URL validation, and an explicit session unlink policy.
No such backend work is part of Phase 05.
