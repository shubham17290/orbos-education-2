# Mock-test, practice and performance analytics

## Mock results are records, not an examination engine

Users enter results from their own provider, including title/provider/date,
maximum/earned marks, elapsed minutes, optional question statistics and notes.
Create/edit/delete (confirmed), expandable details and chronological history are
supported. All initial test titles/providers/results are illustrative. No questions,
official paper bank, automatic grading, external API, percentile, rank or prediction
is supplied.

## Scoring and missing values

- A test's normalized score is `100 * marks / maximumMarks`.
- Maximum marks must be positive; marks cannot exceed that maximum. Negative marks
  are supported for an examination's own penalty scheme, not clamped to zero.
- Average/highest/lowest compare normalized percentages, never incompatible raw
  marks from different maxima. For 50/100 and 150/200, the mean is **62.5%**.
- Accuracy is `100 * correct / attempted` only when both counts are known and
  attempted > 0. Unknown values display an em dash or Not recorded, not 0%.
- Average accuracy is the **mean of mock accuracies with sufficient answer counts**
  (not pooled question-weighted accuracy). The interface labels that definition.
- Average time is the mean of recorded elapsed minutes.
- Optional question totals/counts are nonnegative integers. Supplied attempted,
  correct/incorrect and unattempted figures must agree; partial unknown figures
  remain unknown. Entering no statistics is valid.
- With no mocks, aggregates remain null and the chart invites a record. With one,
  the interface states that a trend cannot yet be inferred.

## Chart and exact history

An inline responsive SVG sorts by testDate, then ID for deterministic same-day
ordering. Y is normalized percent, with negative values supported. X is attempt
order, **not elapsed calendar time**. A complete accessible name enumerates title,
date, marks, maximum and percentage; adjacent history exposes exact values, answer
statistics, accuracy, time and notes. The same chart is reused in Performance.
No new chart dependency or external script was needed.

## PYQ metrics

PYQs are manual reference/attempt logs with question type, year, linked subject/
topic, date, status, known/unknown outcome, minutes, difficulty and notes. The
application does not store or invent official questions or claim bank coverage.

- Attempted count excludes skipped records.
- Known-outcome accuracy = correct / (correct + incorrect), excluding skipped and
  unknown outcomes. Zero known outcomes yields null, not a false zero accuracy.
- Reviewed / logged records is labelled review progress, **not percentage of an
  official PYQ bank**.
- Year distribution and topic distribution count the actual filtered records.
- Year/subject/topic filters never mutate the underlying record set.

## Performance views and signals

Filters select examination, subject, date range and metric category. Date range
applies to dated practice, mock and revision records. Syllabus coverage and entered
study hours are lifetime snapshots and are labelled accordingly. Mocks are exam-wide;
selecting a subject does not pretend that exam-wide test scores are subject-specific.
An invalid range produces a visible validation message rather than an invented trend.

Subject rows expose syllabus coverage, PYQ accuracy/count, entered actual hours and
recorded revisions. An explanatory signal requires at least **five known scored
practice outcomes**. Below that it says Insufficient scored practice. With enough
data, accuracy <60% suggests reviewing practice outcomes; otherwise coverage >=80%
can be described as High syllabus coverage, with remaining cases Building
preparation. These are transparent record-based prompts, not statistically validated
strength estimates, rank predictions or pass probabilities.

Revision completion is completed / recorded revisions. Mock target progress is
recorded mocks / optional personal target (clamped to 100%); missing/zero target
has no meaningful denominator. Syllabus progress is completed topics / all topics.
These metrics are intentionally not combined into an opaque readiness score.

## Test evidence

Unit tests exercise heterogeneous maxima, negative scores, null/zero denominators,
partial statistics, contradictions, known/unknown outcomes and evidence thresholds.
Browser tests exercise invalid-score errors, CRUD/details, updated normalized
percentages, performance filters, different exam marking scales, responsive chart
rendering and automated accessibility. The Phase 04 report records exact run counts
and limits. These are functional correctness checks, not load/performance benchmarks.
