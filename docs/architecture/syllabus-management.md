# Syllabus and topic management

## Hierarchy and interaction

An examination owns subject nodes. Each subject owns units, each unit owns topics,
and a topic may own checklist subtopics. Parents must be in the same examination
and of the required kind. Node kind and parent cannot be changed on edit.

Each level supports create/edit/delete, adjacent sibling movement, collapse/expand,
description, priority, status and optional learning-resource links. Deleting a node
requires confirmation explaining the removal of descendants and linked practice/
revision records. Creation is available from the parent row; an empty syllabus
provides an Add subject action. New parent branches can be expanded with the
labelled toggle. Empty searches/filters provide explicit guidance.

Topic Tracking renders **the same topic objects**, not a parallel tracker. Status
and priority controls update the normalized record, so syllabus, detail, overview,
performance and dashboard coverage update immediately. Topic details expose
estimated/actual study hours, last-studied date, notes and linked resources. PYQ
counts/accuracy and completed revision counts come from linked records, not typed
summary fields. Marking a topic in progress/completed updates its last studied date.
Explicit hours remain user-entered evidence, not inferred from completion.

## Progress contract

```
eligible = nodes where kind == topic and examId matches (and subject if selected)
completed = eligible where status == completed
percentage = eligible.length ? round(100 * completed.length / eligible.length) : 0
```

Subjects, units and optional subtopics are excluded from the denominator to avoid
counting the same syllabus more than once. Needs-revision is not counted completed.
Parent status is editable descriptive metadata; it does not override its children's
coverage. A subject with no topics has 0% coverage, with zero total topics visible.
The mock/PYQ/revision denominators are separate. Preparation progress follows
syllabus coverage and does not claim probability of passing or examination readiness.

Linked Phase 02 learning topics can have different completion status: linking a
learning resource to examination preparation does **not** silently complete it or
change a course's own progress. The UI and docs state this distinction.

## Learning links

The shared CoursesProvider exposes live course/topic/resource identifiers via its
public API. The node editor restricts learning topics/resources to the selected
course. Changing courses clears dependent links. Rendering resolves current names
and safe resource URLs from course state, so edits appear across module navigation.
Deleted sources are reconciled out without removing examination syllabus records.
No duplicate course records are created. Course Management remains independently
functional and its complete regression suite is run with examination tests.

## Dates and revision

Last studied is optional date-only data. Revision records point to valid examination
topics and support edit/reschedule, complete/reopen, delete and explicit follow-up
creation. Revision sequence numbers are computed in chronological same-topic order;
rescheduling may therefore change displayed order. Completed records retain their
completion timestamp. The current local day determines due today and overdue;
days-until-exam uses UTC arithmetic on date-only values to avoid DST errors.

A proposed nextDate is just a suggestion. Completing a revision never creates a
follow-up automatically. The user must open and submit Schedule follow-up. Planner
calendar milestones are only projected when an actual planner adapter is supplied.

## Accessibility and mobile

Hierarchy toggles expose expanded state and item names; action buttons identify
their node. Status, priority, subject and resource fields have explicit labels.
Shared Radix dialogs trap focus, support Escape and restore the trigger. Destructive
confirmation uses alertdialog semantics. Tabs support arrow-key navigation.

Small screens retain a compact indented hierarchy, wrapping controls and a
single-column topic list. The tab bar scrolls inside its container. Automated
checks cover no page overflow at 1440/1280/768/390px and mobile forms at 390px.
See screenshots and executed checks in the Phase 04 development report.
