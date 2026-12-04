import { describe, expect, it } from 'vitest';
import { createExamSampleState } from '../data/sample-data';
import {
  daysUntil,
  groupCounts,
  mean,
  mockAccuracy,
  mockStats,
  percent,
  performanceSignals,
  preparationProgress,
  pyqStats,
  revisionStats,
  revisionStatus,
  scorePercent,
  subjectOf,
  syllabusProgress,
  topicProgress,
} from '../lib/analytics';
const state = createExamSampleState();
describe('derived examination analytics', () => {
  it('handles empty and invalid denominators without NaN', () => {
    expect(percent(0, 0)).toBe(0);
    expect(percent(20, 10)).toBe(100);
    expect(percent(-2, 10)).toBe(0);
    expect(mean([])).toBeNull();
    expect(topicProgress([])).toEqual({ total: 0, completed: 0, percentage: 0 });
  });
  it('excludes subjects, units and subtopics from the topic denominator', () => {
    expect(syllabusProgress(state, 'gate-cs-2027')).toEqual({
      total: 10,
      completed: 4,
      percentage: 40,
    });
    expect(syllabusProgress(state, 'gate-cs-2027', 'cs-os')).toEqual({
      total: 4,
      completed: 2,
      percentage: 50,
    });
    expect(preparationProgress(state, 'gate-cs-2027')).toBe(40);
  });
  it('safely finds a subject through the hierarchy', () => {
    expect(subjectOf(state.nodes, 'cs-os-sub1')?.id).toBe('cs-os');
    expect(subjectOf(state.nodes, 'missing')).toBeUndefined();
  });
  it('counts only attempted known outcomes in accuracy', () => {
    const records = state.pyqs.filter((p) => p.examId === 'gate-cs-2027');
    const stats = pyqStats(records);
    expect(stats.total).toBe(9);
    expect(stats.attempted).toBe(8);
    expect(stats.correct).toBe(5);
    expect(stats.incorrect).toBe(3);
    expect(stats.accuracy).toBe(62.5);
    expect(stats.reviewed).toBe(3);
  });
  it('handles zero or unknown outcomes without inventing accuracy', () => {
    expect(pyqStats([]).accuracy).toBeNull();
    const stats = pyqStats([{ ...state.pyqs[0]!, outcome: 'unknown' }]);
    expect(stats.accuracy).toBeNull();
    expect(stats.unknown).toBe(1);
  });
  it('normalizes different mock marking scales before averaging', () => {
    const a = { ...state.mocks[0]!, marks: 50, maximumMarks: 100 };
    const b = { ...a, id: 'b', marks: 150, maximumMarks: 200 };
    const stats = mockStats([a, b]);
    expect(stats.average).toBe(62.5);
    expect(stats.highest).toBe(75);
    expect(stats.lowest).toBe(50);
  });
  it('retains negative normalized scores and safely handles empty histories', () => {
    expect(scorePercent({ ...state.mocks[0]!, marks: -10 })).toBe(-10);
    expect(mockStats([])).toEqual({
      total: 0,
      average: null,
      highest: null,
      lowest: null,
      accuracy: null,
      minutes: null,
    });
  });
  it('averages only mock accuracies with sufficient data', () => {
    const a = state.mocks[0]!;
    expect(mockAccuracy({ ...a, attempted: 0, correct: 0 })).toBeNull();
    expect(mockAccuracy({ ...a, correct: null })).toBeNull();
    expect(mockStats([a, { ...a, correct: null }]).accuracy).toBe(70);
    expect(mockStats([a, { ...a, minutes: 120 }]).minutes).toBe((a.minutes + 120) / 2);
  });
  it('derives overdue revisions without changing completed records', () => {
    const pending = state.revisions[0]!;
    expect(revisionStatus(pending, '2026-12-04')).toBe('overdue');
    expect(
      revisionStatus(
        { ...pending, status: 'completed', completedAt: '2026-12-03T00:00:00Z' },
        '2026-12-04',
      ),
    ).toBe('completed');
    expect(revisionStats(state.revisions, '2026-12-04')).toEqual({
      dueToday: 1,
      upcoming: 1,
      completed: 1,
      overdue: 1,
    });
  });
  it('calculates date differences without DST or timezone offsets', () => {
    expect(daysUntil('2026-12-05', '2026-12-04')).toBe(1);
    expect(daysUntil('2026-12-04', '2026-12-04')).toBe(0);
    expect(daysUntil('2026-12-02', '2026-12-04')).toBe(-2);
  });
  it('does not infer strengths from insufficient practice', () => {
    const signals = performanceSignals(state, 'gate-cs-2027');
    expect(signals.find((s) => s.subject.id === 'cs-db')?.signal).toBe(
      'Insufficient scored practice',
    );
    expect(signals.find((s) => s.subject.id === 'cs-os')?.practice.attempted).toBe(5);
    expect(signals.find((s) => s.subject.id === 'cs-os')?.studyHours).toBe(5);
  });
  it('requires at least five scored outcomes before a low-accuracy signal', () => {
    const pyqs = Array.from({ length: 5 }, (_, i) => ({
      ...state.pyqs[0]!,
      id: `outcome-${i}`,
      outcome: 'incorrect' as const,
    }));
    const rows = performanceSignals({ ...state, pyqs }, 'gate-cs-2027');
    expect(rows[0]?.signal).toBe('Review practice outcomes');
  });
  it('groups practice by year and topic without official-bank coverage assumptions', () => {
    expect(groupCounts(state.pyqs, 'year')).toEqual([
      ['2022', 3],
      ['2023', 3],
      ['2024', 3],
    ]);
    expect(groupCounts([], 'topicId')).toEqual([]);
  });
});
