# Assignment & Project Tracking — Phase 05

Frontend-only normalized work management at `/assignments`, `/projects` and their
ID detail routes. In-memory state survives client navigation and resets on reload.
No backend, uploads or delivery of submissions. Sample data is clearly labeled.

Public API: `AssignmentsProvider`, `useWork`, `AssignmentWorkspace`, `WorkDetail`,
`WorkDashboard`, sample route IDs and domain types. Consumers use this index rather
than internal feature paths. Schemas, pure commands/selectors, presentation and
cross-module adapters live in their corresponding folders.

Architecture: [assignments](../../../docs/architecture/assignment-management.md),
[projects](../../../docs/architecture/project-management.md),
[tasks/deadlines](../../../docs/architecture/task-management.md),
[submissions/resources](../../../docs/architecture/submission-management.md).
Verification and limitations: [Phase 05 report](../../../docs/development-reports/phase-05-report.md).
