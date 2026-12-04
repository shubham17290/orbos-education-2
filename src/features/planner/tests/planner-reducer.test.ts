import { describe, expect, it } from 'vitest';
import { createPlannerSample, emptyPlannerState } from '../data/sample-data';
import type { SessionInput } from '../lib/mappers';
import { plannerReducer, type ActionMeta, type PlannerAction } from '../state/planner-reducer';
import type { PlannerState } from '../types';

let counter = 0;
const meta = (overrides: Partial<ActionMeta> = {}): ActionMeta => ({
  id: `id-${++counter}`,
  now: '2026-12-04T12:00:00.000Z',
  nowMs: 1_000_000,
  today: '2026-12-04',
  ...overrides,
});
const run = (state: PlannerState, ...actions: PlannerAction[]) =>
  actions.reduce(plannerReducer, state);

const input: SessionInput = {
  title: 'Deadlocks revision',
  subjectId: null,
  courseId: 'btech-cs',
  topicId: 'btech-cs-s5-t4',
  date: '2026-12-04',
  startTime: '18:00',
  endTime: '19:00',
  priority: 'medium',
  description: '',
  status: 'planned',
  actualMinutes: null,
};

describe('study session lifecycle', () => {
  it('creates a planned session without a completion record', () => {
    const state = run(emptyPlannerState(), {
      type: 'session/create',
      input,
      meta: meta({ id: 'a' }),
    });
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0]).toMatchObject({
      id: 'a',
      status: 'planned',
      completedAt: null,
      actualMinutes: null,
    });
  });

  it('creates a session that is already completed with its completion record', () => {
    const state = run(emptyPlannerState(), {
      type: 'session/create',
      input: { ...input, status: 'completed', actualMinutes: 55 },
      meta: meta({ id: 'b' }),
    });
    expect(state.sessions[0]).toMatchObject({ status: 'completed', actualMinutes: 55 });
    expect(state.sessions[0]!.completedAt).toBe('2026-12-04T12:00:00.000Z');
  });

  it('starts, completes, reopens and skips', () => {
    let state = run(emptyPlannerState(), {
      type: 'session/create',
      input,
      meta: meta({ id: 's' }),
    });
    state = run(state, { type: 'session/start', id: 's', meta: meta() });
    expect(state.sessions[0]).toMatchObject({
      status: 'in-progress',
      startedAt: '2026-12-04T12:00:00.000Z',
    });

    state = run(state, { type: 'session/complete', id: 's', actualMinutes: 62.4, meta: meta() });
    expect(state.sessions[0]).toMatchObject({ status: 'completed', actualMinutes: 62 });
    expect(state.sessions[0]!.completedAt).not.toBeNull();

    // A completed session cannot be skipped directly.
    expect(run(state, { type: 'session/skip', id: 's', meta: meta() }).sessions[0]!.status).toBe(
      'completed',
    );

    state = run(state, { type: 'session/reopen', id: 's', meta: meta() });
    expect(state.sessions[0]).toMatchObject({
      status: 'planned',
      completedAt: null,
      actualMinutes: null,
      startedAt: null,
    });

    state = run(state, { type: 'session/skip', id: 's', meta: meta() });
    expect(state.sessions[0]!.status).toBe('skipped');
  });

  it('rejects completion without a positive duration', () => {
    const state = run(emptyPlannerState(), {
      type: 'session/create',
      input,
      meta: meta({ id: 'z' }),
    });
    expect(run(state, { type: 'session/complete', id: 'z', actualMinutes: 0, meta: meta() })).toBe(
      state,
    );
    expect(
      run(state, { type: 'session/complete', id: 'z', actualMinutes: Number.NaN, meta: meta() }),
    ).toBe(state);
  });

  it('edits a session and keeps the completion invariant', () => {
    let state = run(emptyPlannerState(), {
      type: 'session/create',
      input,
      meta: meta({ id: 'e' }),
    });
    state = run(state, {
      type: 'session/update',
      id: 'e',
      input: {
        ...input,
        title: 'Deadlocks — banker’s algorithm',
        status: 'completed',
        actualMinutes: 45,
      },
      meta: meta({ now: '2026-12-04T19:05:00.000Z' }),
    });
    expect(state.sessions[0]).toMatchObject({
      title: 'Deadlocks — banker’s algorithm',
      status: 'completed',
      actualMinutes: 45,
    });
    state = run(state, {
      type: 'session/update',
      id: 'e',
      input: { ...input, status: 'planned' },
      meta: meta(),
    });
    expect(state.sessions[0]).toMatchObject({
      status: 'planned',
      actualMinutes: null,
      completedAt: null,
    });
  });

  it('deletes a session', () => {
    const state = run(
      emptyPlannerState(),
      { type: 'session/create', input, meta: meta({ id: 'd' }) },
      { type: 'session/delete', id: 'd' },
    );
    expect(state.sessions).toEqual([]);
  });
});

describe('session timer', () => {
  it('starts the session, pauses, resumes and is cleared when the session completes', () => {
    let state = run(emptyPlannerState(), {
      type: 'session/create',
      input,
      meta: meta({ id: 't' }),
    });
    state = run(state, { type: 'timer/start', sessionId: 't', meta: meta({ nowMs: 0 }) });
    expect(state.sessions[0]!.status).toBe('in-progress');
    expect(state.timer).toEqual({ sessionId: 't', runningSince: 0, accumulatedMs: 0 });

    state = run(state, { type: 'timer/pause', meta: meta({ nowMs: 120_000 }) });
    expect(state.timer).toEqual({ sessionId: 't', runningSince: null, accumulatedMs: 120_000 });
    state = run(state, { type: 'timer/resume', meta: meta({ nowMs: 500_000 }) });
    expect(state.timer?.runningSince).toBe(500_000);

    state = run(state, { type: 'session/complete', id: 't', actualMinutes: 3, meta: meta() });
    expect(state.timer).toBeNull();
  });

  it('drops the timer when its session is deleted or skipped', () => {
    const started = run(
      emptyPlannerState(),
      { type: 'session/create', input, meta: meta({ id: 'x' }) },
      { type: 'timer/start', sessionId: 'x', meta: meta() },
    );
    expect(run(started, { type: 'session/delete', id: 'x' }).timer).toBeNull();
    expect(run(started, { type: 'session/skip', id: 'x', meta: meta() }).timer).toBeNull();
  });

  it('does not start a timer for a completed session', () => {
    const state = run(emptyPlannerState(), {
      type: 'session/create',
      input: { ...input, status: 'completed', actualMinutes: 30 },
      meta: meta({ id: 'c' }),
    });
    expect(run(state, { type: 'timer/start', sessionId: 'c', meta: meta() }).timer).toBeNull();
  });
});

describe('events, subjects and milestones', () => {
  const sample = createPlannerSample('2026-12-04');

  it('creates, updates and deletes events', () => {
    const event = { ...sample.events[0]! };
    const { id: _id, createdAt: _c, updatedAt: _u, ...eventInput } = event;
    let state = run(emptyPlannerState(), {
      type: 'event/create',
      input: eventInput,
      meta: meta({ id: 'ev' }),
    });
    state = run(state, {
      type: 'event/update',
      id: 'ev',
      input: { ...eventInput, title: 'Moved' },
      meta: meta(),
    });
    expect(state.events[0]!.title).toBe('Moved');
    expect(run(state, { type: 'event/delete', id: 'ev' }).events).toEqual([]);
  });

  it('deleting a subject keeps related records but clears their subject link', () => {
    const state = run(sample, { type: 'subject/delete', id: 'sample-subject-os' });
    expect(state.subjects.some((subject) => subject.id === 'sample-subject-os')).toBe(false);
    const formerlyOs = state.sessions.filter((session) =>
      session.topicId?.startsWith('btech-cs-s5'),
    );
    expect(formerlyOs.length).toBeGreaterThan(0);
    expect(
      formerlyOs.every((session) => session.subjectId === null && session.courseId === 'btech-cs'),
    ).toBe(true);
    expect(state.sessions).toHaveLength(sample.sessions.length);
    expect(state.milestones.find((m) => m.id === 'sample-milestone-os')?.subjectId).toBeNull();
  });

  it('sets the completion date when a milestone is completed and clears it when reopened', () => {
    let state = run(sample, {
      type: 'milestone/set-status',
      id: 'sample-milestone-os',
      status: 'completed',
      meta: meta({ today: '2026-12-05' }),
    });
    expect(state.milestones.find((m) => m.id === 'sample-milestone-os')).toMatchObject({
      status: 'completed',
      completedDate: '2026-12-05',
    });
    state = run(state, {
      type: 'milestone/set-status',
      id: 'sample-milestone-os',
      status: 'delayed',
      meta: meta(),
    });
    expect(state.milestones.find((m) => m.id === 'sample-milestone-os')).toMatchObject({
      status: 'delayed',
      completedDate: null,
    });
  });
});
