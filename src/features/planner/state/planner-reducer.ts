import type { Id } from '@/types';
import type { EventInput, MilestoneInput, SessionInput, SubjectInput } from '../lib/mappers';
import { emptyPlannerState } from '../data/sample-data';
import type { MilestoneStatus, PlannerState, StudySession } from '../types';

/**
 * Pure planner reducer. Inputs are validated by the provider before they are
 * dispatched; the reducer keeps invariants (completion records, references,
 * timer ownership) consistent no matter which action changed a record.
 *
 * `meta.now` (ISO timestamp), `meta.today` (local YYYY-MM-DD) and
 * `meta.nowMs` are injected so the reducer stays deterministic and testable.
 */
export interface ActionMeta {
  id: Id;
  now: string;
  nowMs: number;
  today: string;
}

export type PlannerAction =
  | { type: 'planner/seed'; state: PlannerState }
  | { type: 'session/create'; input: SessionInput; meta: ActionMeta }
  | { type: 'session/update'; id: Id; input: SessionInput; meta: ActionMeta }
  | { type: 'session/delete'; id: Id }
  | { type: 'session/start'; id: Id; meta: ActionMeta }
  | { type: 'session/complete'; id: Id; actualMinutes: number; meta: ActionMeta }
  | { type: 'session/skip'; id: Id; meta: ActionMeta }
  | { type: 'session/reopen'; id: Id; meta: ActionMeta }
  | { type: 'event/create'; input: EventInput; meta: ActionMeta }
  | { type: 'event/update'; id: Id; input: EventInput; meta: ActionMeta }
  | { type: 'event/delete'; id: Id }
  | { type: 'subject/create'; input: SubjectInput; meta: ActionMeta }
  | { type: 'subject/update'; id: Id; input: SubjectInput; meta: ActionMeta }
  | { type: 'subject/delete'; id: Id }
  | { type: 'milestone/create'; input: MilestoneInput; meta: ActionMeta }
  | { type: 'milestone/update'; id: Id; input: MilestoneInput; meta: ActionMeta }
  | { type: 'milestone/set-status'; id: Id; status: MilestoneStatus; meta: ActionMeta }
  | { type: 'milestone/delete'; id: Id }
  | { type: 'timer/start'; sessionId: Id; meta: ActionMeta }
  | { type: 'timer/pause'; meta: ActionMeta }
  | { type: 'timer/resume'; meta: ActionMeta }
  | { type: 'timer/clear' };

export const initialPlannerState = emptyPlannerState;

/** Apply status-dependent fields so every session satisfies the completion invariant. */
function withStatusFields(
  session: StudySession,
  status: StudySession['status'],
  meta: ActionMeta,
  actualMinutes: number | null,
): StudySession {
  switch (status) {
    case 'completed':
      return {
        ...session,
        status,
        startedAt: session.startedAt ?? meta.now,
        completedAt:
          session.status === 'completed' && session.completedAt ? session.completedAt : meta.now,
        actualMinutes,
      };
    case 'in-progress':
      return {
        ...session,
        status,
        startedAt: session.startedAt ?? meta.now,
        completedAt: null,
        actualMinutes: null,
      };
    case 'skipped':
      return { ...session, status, completedAt: null, actualMinutes: null };
    case 'planned':
      return { ...session, status, startedAt: null, completedAt: null, actualMinutes: null };
  }
}

function updateSession(
  state: PlannerState,
  id: Id,
  update: (session: StudySession) => StudySession,
): PlannerState {
  if (!state.sessions.some((session) => session.id === id)) return state;
  return {
    ...state,
    sessions: state.sessions.map((session) => (session.id === id ? update(session) : session)),
  };
}

/** The timer only belongs to an in-progress session; drop it otherwise. */
function reconcileTimer(state: PlannerState): PlannerState {
  if (!state.timer) return state;
  const owner = state.sessions.find((session) => session.id === state.timer?.sessionId);
  return owner && owner.status === 'in-progress' ? state : { ...state, timer: null };
}

export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState {
  switch (action.type) {
    case 'planner/seed':
      return action.state;

    // ------------------------------------------------------------ sessions
    case 'session/create': {
      const { input, meta } = action;
      const base: StudySession = {
        ...input,
        id: meta.id,
        startedAt: null,
        completedAt: null,
        actualMinutes: null,
        createdAt: meta.now,
        updatedAt: meta.now,
      };
      return {
        ...state,
        sessions: [
          ...state.sessions,
          withStatusFields(base, input.status, meta, input.actualMinutes),
        ],
      };
    }
    case 'session/update': {
      const { input, meta } = action;
      return reconcileTimer(
        updateSession(state, action.id, (session) =>
          withStatusFields(
            {
              ...session,
              ...input,
              status: session.status,
              actualMinutes: session.actualMinutes,
              updatedAt: meta.now,
            },
            input.status,
            meta,
            input.actualMinutes,
          ),
        ),
      );
    }
    case 'session/delete':
      return reconcileTimer({
        ...state,
        sessions: state.sessions.filter((session) => session.id !== action.id),
      });
    case 'session/start':
      return updateSession(state, action.id, (session) =>
        session.status === 'planned' || session.status === 'skipped'
          ? withStatusFields(
              { ...session, updatedAt: action.meta.now },
              'in-progress',
              action.meta,
              null,
            )
          : session,
      );
    case 'session/complete': {
      if (!Number.isFinite(action.actualMinutes) || action.actualMinutes < 1) return state;
      return reconcileTimer(
        updateSession(state, action.id, (session) =>
          withStatusFields(
            { ...session, updatedAt: action.meta.now },
            'completed',
            action.meta,
            Math.round(action.actualMinutes),
          ),
        ),
      );
    }
    case 'session/skip':
      return reconcileTimer(
        updateSession(state, action.id, (session) =>
          session.status === 'completed'
            ? session
            : withStatusFields(
                { ...session, updatedAt: action.meta.now },
                'skipped',
                action.meta,
                null,
              ),
        ),
      );
    case 'session/reopen':
      return reconcileTimer(
        updateSession(state, action.id, (session) =>
          withStatusFields(
            { ...session, updatedAt: action.meta.now },
            'planned',
            action.meta,
            null,
          ),
        ),
      );

    // -------------------------------------------------------------- events
    case 'event/create':
      return {
        ...state,
        events: [
          ...state.events,
          {
            ...action.input,
            id: action.meta.id,
            createdAt: action.meta.now,
            updatedAt: action.meta.now,
          },
        ],
      };
    case 'event/update':
      return {
        ...state,
        events: state.events.map((event) =>
          event.id === action.id
            ? { ...event, ...action.input, updatedAt: action.meta.now }
            : event,
        ),
      };
    case 'event/delete':
      return { ...state, events: state.events.filter((event) => event.id !== action.id) };

    // ------------------------------------------------------------ subjects
    case 'subject/create':
      return {
        ...state,
        subjects: [
          ...state.subjects,
          {
            ...action.input,
            id: action.meta.id,
            createdAt: action.meta.now,
            updatedAt: action.meta.now,
          },
        ],
      };
    case 'subject/update':
      return {
        ...state,
        subjects: state.subjects.map((subject) =>
          subject.id === action.id
            ? { ...subject, ...action.input, updatedAt: action.meta.now }
            : subject,
        ),
      };
    case 'subject/delete': {
      // Records that referenced the subject keep their course/topic link and just lose the subject label.
      const detach = <T extends { subjectId: Id | null }>(item: T): T =>
        item.subjectId === action.id ? { ...item, subjectId: null } : item;
      return {
        ...state,
        subjects: state.subjects.filter((subject) => subject.id !== action.id),
        sessions: state.sessions.map(detach),
        events: state.events.map(detach),
        milestones: state.milestones.map(detach),
      };
    }

    // ---------------------------------------------------------- milestones
    case 'milestone/create':
      return {
        ...state,
        milestones: [
          ...state.milestones,
          {
            ...action.input,
            id: action.meta.id,
            createdAt: action.meta.now,
            updatedAt: action.meta.now,
          },
        ],
      };
    case 'milestone/update':
      return {
        ...state,
        milestones: state.milestones.map((milestone) =>
          milestone.id === action.id
            ? { ...milestone, ...action.input, updatedAt: action.meta.now }
            : milestone,
        ),
      };
    case 'milestone/set-status':
      return {
        ...state,
        milestones: state.milestones.map((milestone) => {
          if (milestone.id !== action.id || milestone.status === action.status) return milestone;
          return {
            ...milestone,
            status: action.status,
            completedDate: action.status === 'completed' ? action.meta.today : null,
            updatedAt: action.meta.now,
          };
        }),
      };
    case 'milestone/delete':
      return {
        ...state,
        milestones: state.milestones.filter((milestone) => milestone.id !== action.id),
      };

    // --------------------------------------------------------------- timer
    case 'timer/start': {
      // Starting the timer starts the session; any other timer is replaced.
      const started = plannerReducer(state, {
        type: 'session/start',
        id: action.sessionId,
        meta: action.meta,
      });
      const owner = started.sessions.find((session) => session.id === action.sessionId);
      if (!owner || owner.status !== 'in-progress') return state;
      return {
        ...started,
        timer: { sessionId: owner.id, runningSince: action.meta.nowMs, accumulatedMs: 0 },
      };
    }
    case 'timer/pause': {
      const timer = state.timer;
      if (!timer || timer.runningSince === null) return state;
      return {
        ...state,
        timer: {
          ...timer,
          runningSince: null,
          accumulatedMs: timer.accumulatedMs + Math.max(0, action.meta.nowMs - timer.runningSince),
        },
      };
    }
    case 'timer/resume': {
      const timer = state.timer;
      if (!timer || timer.runningSince !== null) return state;
      return { ...state, timer: { ...timer, runningSince: action.meta.nowMs } };
    }
    case 'timer/clear':
      return state.timer ? { ...state, timer: null } : state;

    default:
      return state;
  }
}
