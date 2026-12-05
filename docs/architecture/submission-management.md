# Submission and resource management

## Submission record, not delivery

A Submission belongs to one assignment and records status, user version label,
optional submission date, notes, external URL, optional marks/max marks and feedback.
There is no file picker, upload, institution API, cloud object or delivery claim.
Submitting a record in this UI does not submit academic work to any institution.
The workspace warning and submission forms state the frontend-only limitation.

Statuses: not submitted, submitted, under evaluation, evaluated, resubmission required.
History shows each version's status/date/notes/URL/marks/feedback. Create/edit/
confirmed delete use the shared validated editor. A resubmission is a new version
with an optional user version label, preserving the prior record.

Known submission dates must be valid calendar dates. Versions other than Not
Submitted require a submission date. Marks and feedback require Evaluated status;
evaluation can be recorded without marks if unavailable. Marks must be nonnegative
and not exceed a positive maximum. Future dates are not rejected; this is an
unverified user-entered log, not proof of delivery. Optional numeric
values stay null when unknown. HTTP(S) links disallow embedded credentials.
Version labels are optional display text, not unique identifiers. Evaluation is user-entered,
not verified or generated institutional feedback.

## Lifecycle synchronization

Latest is defined by insertion order (last appended version), not
alphabetic version text or an arbitrary parsed version number. Editing an old
record does not make it the latest version. For the latest record:

| Submission status | Assignment lifecycle |
| --- | --- |
| submitted / under evaluation | submitted |
| evaluated | evaluated |
| resubmission required | in progress |
| not submitted | preserves non-submission lifecycle; reopens submitted/evaluated work |

Deleting the latest version falls back to remaining history; removing all evidence
reopens a previously submitted/evaluated assignment. Task completion never overwrites
a lifecycle controlled by submission evidence. Directly setting Submitted/Evaluated
without supporting history is rejected. Submitted/evaluated assignments are excluded
from overdue even if their deadline has passed.

On-time percentage uses assignments whose latest submission is submitted/under
evaluation/evaluated with a known date and known deadline; numerator is submitted
on/before deadline. It does not treat unknown dates, not-submitted or resubmission-required
versions as late. No eligible denominator displays an em dash. This is current latest
version analysis, not an immutable record of first-attempt timeliness.

## ResourceReferences

Resources belong to an assignment or project. Fields: title, type, optional notes,
HTTP(S) URL or existing courseResourceId. Types cover PDF, document, web link, GitHub,
video, research paper, notes and other. Create/edit/delete/type filter and safe
external Open controls reuse existing shared form and course-link conventions.
All resource types require a valid URL or valid course-resource link; freeform
notes without references belong in work/task notes.

Selecting a live resource uses the owner's existing course and stores its ID,
not a cloned course resource entity. Display resolves current title/URL from
that authoritative course record. The reference retains its own filter/type tag. Changing/deleting the source does not delete
work; invalid source IDs are cleared by link reconciliation, so an Open link is
never rendered from stale unvalidated content. ResourceReference notes remain
independent. External links use noopener/noreferrer; URL validation cannot guarantee
a third-party page is trustworthy, reachable or safe to download.

## Verification and future work

Reducer/schema tests cover status-evidence consistency, marks/ranges, versions,
resubmission, deletion fallback, resource validation and analytics denominators.
Browser tests cover submission dates, evaluated versions/history, resubmission,
URL validation and resource create/edit/filter/delete. Integration tests cover live
course resources and stale foreign keys.

Future persistence needs authentication/authorization, stable actor and institution
identities, transactional versioning and evaluation changes, durable audit history,
server-side validation and explicit submission-delivery contracts. Any future file
uploads require separate consent/scope, storage lifecycle, access controls, malware
scanning and quotas. None are provisioned in this frontend phase.
