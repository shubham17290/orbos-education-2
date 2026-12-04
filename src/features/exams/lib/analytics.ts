import type {
  ExamsState,
  MockTest,
  PYQPracticeRecord,
  RevisionRecord,
  SyllabusNode,
} from '../types';

export const percent = (done: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
export const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
export const scorePercent = (mock: MockTest) =>
  mock.maximumMarks > 0 ? (mock.marks / mock.maximumMarks) * 100 : null;
export const daysUntil = (date: string, today: string) =>
  Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
export function subjectOf(nodes: SyllabusNode[], nodeId: string): SyllabusNode | undefined {
  const seen = new Set<string>();
  let node = nodes.find((n) => n.id === nodeId);
  while (node && node.kind !== 'subject') {
    if (seen.has(node.id)) return undefined;
    seen.add(node.id);
    node = nodes.find((n) => n.id === node?.parentId);
  }
  return node;
}
export function topicProgress(nodes: SyllabusNode[]) {
  const topics = nodes.filter((n) => n.kind === 'topic');
  const completed = topics.filter((n) => n.status === 'completed').length;
  return { total: topics.length, completed, percentage: percent(completed, topics.length) };
}
export function syllabusProgress(state: ExamsState, examId: string, subjectId?: string) {
  return topicProgress(
    state.nodes.filter(
      (n) => n.examId === examId && (!subjectId || subjectOf(state.nodes, n.id)?.id === subjectId),
    ),
  );
}
export function pyqStats(records: PYQPracticeRecord[]) {
  const attempted = records.filter((r) => r.status !== 'skipped');
  const correct = attempted.filter((r) => r.outcome === 'correct').length;
  const incorrect = attempted.filter((r) => r.outcome === 'incorrect').length;
  const scored = correct + incorrect;
  return {
    total: records.length,
    attempted: attempted.length,
    correct,
    incorrect,
    unknown: attempted.length - scored,
    accuracy: scored ? (correct / scored) * 100 : null,
    reviewed: records.filter((r) => r.status === 'reviewed').length,
  };
}
export const mockAccuracy = (mock: MockTest) =>
  mock.correct !== null && mock.attempted !== null && mock.attempted > 0
    ? (mock.correct / mock.attempted) * 100
    : null;
export function mockStats(mocks: MockTest[]) {
  const scores = mocks.map(scorePercent).filter((n): n is number => n !== null);
  const accuracies = mocks.map(mockAccuracy).filter((n): n is number => n !== null);
  return {
    total: mocks.length,
    average: mean(scores),
    highest: scores.length ? Math.max(...scores) : null,
    lowest: scores.length ? Math.min(...scores) : null,
    accuracy: mean(accuracies),
    minutes: mean(mocks.map((m) => m.minutes)),
  };
}
export function revisionStatus(
  record: RevisionRecord,
  today: string,
): RevisionRecord['status'] | 'overdue' {
  return record.status !== 'completed' && record.revisionDate < today ? 'overdue' : record.status;
}
export function revisionStats(records: RevisionRecord[], today: string) {
  return {
    dueToday: records.filter((r) => r.status !== 'completed' && r.revisionDate === today).length,
    upcoming: records.filter((r) => r.status !== 'completed' && r.revisionDate > today).length,
    completed: records.filter((r) => r.status === 'completed').length,
    overdue: records.filter((r) => revisionStatus(r, today) === 'overdue').length,
  };
}
export function preparationProgress(state: ExamsState, examId: string) {
  // No opaque weighted score: preparation is syllabus coverage; practice/revisions have separate denominators.
  return syllabusProgress(state, examId).percentage;
}
export function groupCounts(records: PYQPracticeRecord[], by: 'year' | 'topicId') {
  return Object.entries(
    records.reduce<Record<string, number>>((out, record) => {
      const key = String(record[by]);
      out[key] = (out[key] ?? 0) + 1;
      return out;
    }, {}),
  ).sort(([a], [b]) => a.localeCompare(b));
}
export function performanceSignals(state: ExamsState, examId: string) {
  return state.nodes
    .filter((n) => n.examId === examId && n.kind === 'subject')
    .map((subject) => {
      const progress = syllabusProgress(state, examId, subject.id);
      const pyqs = state.pyqs.filter((p) => p.subjectId === subject.id);
      const practice = pyqStats(pyqs);
      const topics = state.nodes.filter(
        (n) => n.kind === 'topic' && subjectOf(state.nodes, n.id)?.id === subject.id,
      );
      const actual = topics.map((t) => t.actualHours).filter((n): n is number => n !== null);
      const requiringRevision = topics.filter((t) => t.status === 'needs-revision').length;
      const scored = practice.correct + practice.incorrect;
      return {
        subject,
        progress,
        practice,
        studyHours: actual.length ? actual.reduce((a, b) => a + b, 0) : null,
        requiringRevision,
        signal:
          scored < 5
            ? 'Insufficient scored practice'
            : practice.accuracy !== null && practice.accuracy < 60
              ? 'Review practice outcomes'
              : progress.percentage >= 80
                ? 'High syllabus coverage'
                : 'Building preparation',
      };
    });
}
