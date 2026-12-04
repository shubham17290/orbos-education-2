'use client';

import { Pause, Play, Square, Timer, X } from 'lucide-react';
import { useNow } from '../hooks/use-now';
import { formatTimeRange } from '../lib/dates';
import { formatElapsed, timerElapsed } from '../lib/sessions';
import { usePlanner } from '../state/planner-context';
import { SubjectLabel } from './planner-ui';

/**
 * Optional stopwatch for the in-progress session. Elapsed time is computed
 * from wall-clock timestamps (not by counting ticks), so it stays correct if
 * the browser throttles the tab. The display only updates while this page is
 * open, and the timer is lost on reload — it is not a background service.
 */
export function TimerPanel() {
  const { state, pauseTimer, resumeTimer, stopTimer, discardTimer } = usePlanner();
  const timer = state.timer;
  const running = timer?.runningSince != null;
  const now = useNow(1000, running);
  if (!timer) return null;
  const session = state.sessions.find((item) => item.id === timer.sessionId);
  if (!session) return null;
  const elapsed = timerElapsed(timer, running ? Math.max(now, timer.runningSince ?? 0) : now);

  return (
    <section className="panel pl-timer" aria-labelledby="pl-timer-heading">
      <div className="pl-timer-icon" aria-hidden="true">
        <Timer size={20} />
      </div>
      <div className="pl-timer-body">
        <h2 id="pl-timer-heading">
          {running ? 'Timing' : 'Paused'}: {session.title}
        </h2>
        <p>
          <SubjectLabel subjectId={session.subjectId} /> · planned{' '}
          {formatTimeRange(session.startTime, session.endTime)}
        </p>
        <p className="pl-timer-note">
          Counts only while Orb Education is open in this tab; lost on reload.
        </p>
      </div>
      <output className="pl-timer-clock" aria-label="Elapsed time">
        {formatElapsed(elapsed)}
      </output>
      <div className="pl-actions">
        {running ? (
          <button type="button" className="button secondary" onClick={pauseTimer}>
            <Pause size={14} aria-hidden="true" /> Pause
          </button>
        ) : (
          <button type="button" className="button secondary" onClick={resumeTimer}>
            <Play size={14} aria-hidden="true" /> Resume
          </button>
        )}
        <button type="button" className="button primary" onClick={stopTimer}>
          <Square size={13} aria-hidden="true" /> Stop &amp; complete
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Discard timer"
          onClick={discardTimer}
        >
          <X size={15} />
        </button>
      </div>
    </section>
  );
}
