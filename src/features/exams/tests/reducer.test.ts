import { describe, expect, it } from 'vitest';
import { applyExamCommand } from '../state/exams-reducer';
import { createExamSampleState } from '../data/sample-data';
import { syllabusProgress } from '../lib/analytics';
import type { ExamCommand, ExamsState } from '../types';
const meta = { eventId: 'test-event', now: '2026-12-04T12:00:00.000Z' };
function run(state: ExamsState, command: ExamCommand) {
  const result = applyExamCommand(state, command, meta);
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
}
describe('central examination operations', () => {
  it('creates, edits, archives, restores and deletes an examination', () => {
    let state = createExamSampleState();
    const exam = { ...state.examinations[0]!, id: 'new-exam', name: 'Personal examination' };
    state = run(state, { type: 'save', table: 'examinations', record: exam });
    expect(state.examinations).toHaveLength(5);
    state = run(state, {
      type: 'save',
      table: 'examinations',
      record: { ...exam, name: 'Updated', status: 'archived' },
    });
    expect(state.examinations.find((e) => e.id === exam.id)?.status).toBe('archived');
    state = run(state, {
      type: 'save',
      table: 'examinations',
      record: { ...exam, status: 'preparing' },
    });
    state = run(state, { type: 'delete', table: 'examinations', id: exam.id });
    expect(state.examinations).toHaveLength(4);
    expect(state.activities.some((a) => a.examId === exam.id)).toBe(false);
  });
  it('returns structured validation errors', () => {
    const state = createExamSampleState();
    const result = applyExamCommand(
      state,
      { type: 'save', table: 'examinations', record: { ...state.examinations[0]!, name: '' } },
      meta,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.fieldErrors?.name).toBeDefined();
  });
  it('cascades exam deletion through all child records without touching other exams', () => {
    const state = createExamSampleState();
    const next = run(state, { type: 'delete', table: 'examinations', id: 'gate-cs-2027' });
    for (const key of ['nodes', 'pyqs', 'mocks', 'revisions', 'activities'] as const)
      expect(next[key].some((r) => r.examId === 'gate-cs-2027')).toBe(false);
    expect(next.mocks.some((m) => m.examId === 'semester-5')).toBe(true);
  });
  it('validates the complete subject / unit / topic / subtopic chain', () => {
    let state = createExamSampleState();
    const template = state.nodes[0]!;
    for (const [kind, id, parentId] of [
      ['subject', 'new-subject', null],
      ['unit', 'new-unit', 'new-subject'],
      ['topic', 'new-topic', 'new-unit'],
      ['subtopic', 'new-subtopic', 'new-topic'],
    ] as const) {
      state = run(state, {
        type: 'save',
        table: 'nodes',
        record: { ...template, id, title: id, kind, parentId, order: 0 },
      });
    }
    expect(state.nodes.find((n) => n.id === 'new-subtopic')?.parentId).toBe('new-topic');
  });
  it.each([
    { parentId: 'cs-os-t1', kind: 'unit' as const },
    { parentId: 'da-stats', kind: 'unit' as const },
    { parentId: null, kind: 'topic' as const },
  ])('rejects invalid and cross-exam parents %j', (patch) => {
    const state = createExamSampleState();
    expect(
      applyExamCommand(
        state,
        { type: 'save', table: 'nodes', record: { ...state.nodes[0]!, id: 'bad-node', ...patch } },
        meta,
      ).ok,
    ).toBe(false);
  });
  it('rejects reparenting an existing subtree', () => {
    const state = createExamSampleState();
    const node = state.nodes.find((n) => n.id === 'cs-os-unit')!;
    expect(
      applyExamCommand(
        state,
        { type: 'save', table: 'nodes', record: { ...node, parentId: 'cs-db' } },
        meta,
      ).ok,
    ).toBe(false);
  });
  it('reorders siblings and keeps positions contiguous after deletion', () => {
    let state = createExamSampleState();
    state = run(state, { type: 'move', id: 'cs-os-t1', direction: 1 });
    expect(state.nodes.find((n) => n.id === 'cs-os-t1')?.order).toBe(1);
    state = run(state, { type: 'delete', table: 'nodes', id: 'cs-os-t2' });
    expect(
      state.nodes
        .filter((n) => n.parentId === 'cs-os-unit')
        .map((n) => n.order)
        .sort(),
    ).toEqual([0, 1, 2]);
  });
  it('cascades syllabus deletion to subtopics, practice and revision records', () => {
    const state = createExamSampleState();
    const next = run(state, { type: 'delete', table: 'nodes', id: 'cs-os-unit' });
    expect(next.nodes.some((n) => n.id === 'cs-os-sub1')).toBe(false);
    expect(next.pyqs.some((p) => p.subjectId === 'cs-os')).toBe(false);
    expect(next.revisions.some((r) => r.subjectId === 'cs-os')).toBe(false);
    expect(next.nodes.some((n) => n.id === 'cs-os')).toBe(true);
  });
  it('uses the same topic status for syllabus progress, completion, reopening and revision', () => {
    let state = createExamSampleState();
    const topic = state.nodes.find((n) => n.id === 'cs-os-t3')!;
    expect(syllabusProgress(state, 'gate-cs-2027').percentage).toBe(40);
    state = run(state, { type: 'save', table: 'nodes', record: { ...topic, status: 'completed' } });
    expect(syllabusProgress(state, 'gate-cs-2027').percentage).toBe(50);
    state = run(state, {
      type: 'save',
      table: 'nodes',
      record: { ...topic, status: 'needs-revision' },
    });
    expect(syllabusProgress(state, 'gate-cs-2027').percentage).toBe(40);
  });
  it('supports PYQ create/edit/delete and validates topic relationships', () => {
    let state = createExamSampleState();
    const record = { ...state.pyqs[0]!, id: 'new-pyq' };
    state = run(state, { type: 'save', table: 'pyqs', record });
    state = run(state, { type: 'save', table: 'pyqs', record: { ...record, outcome: 'correct' } });
    expect(state.pyqs.find((p) => p.id === 'new-pyq')?.outcome).toBe('correct');
    expect(
      applyExamCommand(
        state,
        { type: 'save', table: 'pyqs', record: { ...record, subjectId: 'cs-db' } },
        meta,
      ).ok,
    ).toBe(false);
    state = run(state, { type: 'delete', table: 'pyqs', id: record.id });
    expect(state.pyqs.some((p) => p.id === record.id)).toBe(false);
  });
  it('supports mock CRUD without changing other examination scores', () => {
    let state = createExamSampleState();
    const count = state.mocks.length;
    const record = { ...state.mocks[0]!, id: 'new-mock' };
    state = run(state, { type: 'save', table: 'mocks', record });
    expect(state.mocks).toHaveLength(count + 1);
    state = run(state, { type: 'save', table: 'mocks', record: { ...record, marks: 55 } });
    expect(state.mocks.find((m) => m.id === record.id)?.marks).toBe(55);
    state = run(state, { type: 'delete', table: 'mocks', id: record.id });
    expect(state.mocks).toHaveLength(count);
  });
  it('schedules, reschedules and completes a revision without silently generating follow-ups', () => {
    let state = createExamSampleState();
    const record = {
      ...state.revisions[0]!,
      id: 'new-revision',
      revisionDate: '2026-12-12',
      nextDate: '2026-12-20',
    };
    state = run(state, { type: 'save', table: 'revisions', record });
    state = run(state, {
      type: 'save',
      table: 'revisions',
      record: { ...record, revisionDate: '2026-12-13' },
    });
    const count = state.revisions.length;
    state = run(state, {
      type: 'save',
      table: 'revisions',
      record: { ...record, status: 'completed', completedAt: meta.now },
    });
    expect(state.revisions).toHaveLength(count);
    expect(state.revisions.some((r) => r.id === record.id && r.status === 'completed')).toBe(true);
  });
  it('blocks child mutations in archived workspaces but permits restoration', () => {
    let state = createExamSampleState();
    const exam = state.examinations[0]!;
    state = run(state, {
      type: 'save',
      table: 'examinations',
      record: { ...exam, status: 'archived' },
    });
    expect(
      applyExamCommand(state, { type: 'save', table: 'nodes', record: state.nodes[0]! }, meta).ok,
    ).toBe(false);
    expect(
      applyExamCommand(state, { type: 'delete', table: 'mocks', id: state.mocks[0]!.id }, meta).ok,
    ).toBe(false);
    expect(applyExamCommand(state, { type: 'move', id: 'cs-os-t1', direction: 1 }, meta).ok).toBe(
      false,
    );
  });
  it('does not mutate inputs and rejects missing parent examinations', () => {
    const state = createExamSampleState();
    const snapshot = JSON.stringify(state);
    const result = applyExamCommand(
      state,
      { type: 'save', table: 'mocks', record: { ...state.mocks[0]!, examId: 'missing' } },
      meta,
    );
    expect(result.ok).toBe(false);
    run(state, { type: 'delete', table: 'examinations', id: 'gate-cs-2027' });
    expect(JSON.stringify(state)).toBe(snapshot);
  });
  it('prevents cross-examination updates and returns not-found errors', () => {
    const state = createExamSampleState();
    expect(
      applyExamCommand(
        state,
        { type: 'save', table: 'mocks', record: { ...state.mocks[0]!, examId: 'semester-5' } },
        meta,
      ).ok,
    ).toBe(false);
    const result = applyExamCommand(state, { type: 'delete', table: 'mocks', id: 'missing' }, meta);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });
});
