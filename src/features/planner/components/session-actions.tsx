'use client';

import { CheckCircle2, Pencil, Play, RotateCcw, Timer, Trash2, XCircle } from 'lucide-react';
import type { StudySession } from '../types';
import { usePlanner } from '../state/planner-context';

/**
 * Status actions for one session. Every button changes state immediately;
 * buttons that do not apply to the current status are not rendered.
 */
export function SessionActions({
  session,
  showEdit = true,
  showDelete = false,
  showTimer = false,
  compact = false,
}: {
  session: StudySession;
  showEdit?: boolean;
  showDelete?: boolean;
  showTimer?: boolean;
  compact?: boolean;
}) {
  const { startSession, skipSession, reopenSession, startTimer, openDialog, state } = usePlanner();
  const label = (text: string) => `${text}: ${session.title}`;
  const cls = compact ? 'button secondary cm-compact-button' : 'button secondary';
  const open = session.status === 'planned' || session.status === 'in-progress';
  const timerOwned = state.timer?.sessionId === session.id;

  return (
    <div className="pl-actions">
      {session.status === 'planned' && (
        <button
          type="button"
          className={cls}
          aria-label={label('Start')}
          onClick={() => startSession(session.id)}
        >
          <Play size={13} aria-hidden="true" /> Start
        </button>
      )}
      {showTimer && open && !timerOwned && (
        <button
          type="button"
          className={cls}
          aria-label={label('Start timer')}
          onClick={() => startTimer(session.id)}
        >
          <Timer size={13} aria-hidden="true" /> Timer
        </button>
      )}
      {open && (
        <button
          type="button"
          className={cls}
          aria-label={label('Mark completed')}
          onClick={() => openDialog({ kind: 'complete-session', sessionId: session.id })}
        >
          <CheckCircle2 size={13} aria-hidden="true" /> Complete
        </button>
      )}
      {showEdit && (
        <button
          type="button"
          className={cls}
          aria-label={label('Edit')}
          onClick={() => openDialog({ kind: 'session-form', sessionId: session.id })}
        >
          <Pencil size={13} aria-hidden="true" /> Edit
        </button>
      )}
      {open && (
        <button
          type="button"
          className={cls}
          aria-label={label('Cancel session')}
          title="Cancel this session (it is kept as Skipped)"
          onClick={() => skipSession(session.id)}
        >
          <XCircle size={13} aria-hidden="true" /> Cancel
        </button>
      )}
      {!open && (
        <button
          type="button"
          className={cls}
          aria-label={label('Move back to planned')}
          onClick={() => reopenSession(session.id)}
        >
          <RotateCcw size={13} aria-hidden="true" /> Reopen
        </button>
      )}
      {showDelete && (
        <button
          type="button"
          className={`${cls} pl-danger-text`}
          aria-label={label('Delete')}
          onClick={() =>
            openDialog({ kind: 'confirm-delete', target: { kind: 'session', id: session.id } })
          }
        >
          <Trash2 size={13} aria-hidden="true" /> Delete
        </button>
      )}
    </div>
  );
}
