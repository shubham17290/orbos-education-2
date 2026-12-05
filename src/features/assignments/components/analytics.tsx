'use client';
import { useWork } from '../state/provider';
import { addDays, deadlines } from '../lib/derived';
import { progress, projectTaskHistory, weeklyTrends, workAnalytics } from '../lib/derived';
import { Blank, Heading, Metrics, useWorkToday, displayDate } from './shared';
export function WorkAnalytics() {
  const { state } = useWork();
  const today = useWorkToday();
  const stats = workAnalytics(state, today);
  const weeks = weeklyTrends(state, today);
  const workload = today
    ? Array.from({ length: 7 }, (_, i) => {
        const date = addDays(today, i);
        return { date, count: deadlines(state).filter((d) => !d.done && d.date === date).length };
      })
    : [];
  return (
    <section className="aw-analytics">
      <Heading
        title="Your work, in perspective"
        description="Computed from current records. Samples are illustrative. No score, completion, or productivity data is inferred when it has not been recorded."
      />
      <h3>Assignment analytics</h3>
      <Metrics
        items={[
          { label: 'Total assignments', value: stats.assignments.total },
          {
            label: 'Completed work',
            value: stats.assignments.completed,
            note: 'Completed, submitted or evaluated',
          },
          { label: 'Pending assignments', value: stats.assignments.pending },
          { label: 'Submitted assignments', value: stats.assignments.submitted },
          { label: 'Overdue assignments', value: today ? stats.assignments.overdue : '—' },
          {
            label: 'On-time submission',
            value: stats.assignments.onTime === null ? '—' : `${stats.assignments.onTime}%`,
            note: 'Latest submitted version per assignment with a deadline',
          },
        ]}
      />
      <h3>Project analytics</h3>
      <Metrics
        items={[
          { label: 'Total projects', value: stats.projects.total },
          { label: 'Active projects', value: stats.projects.active },
          { label: 'Completed projects', value: stats.projects.completed },
          { label: 'On-hold projects', value: stats.projects.onHold },
          {
            label: 'Average project progress',
            value: stats.projects.average === null ? '—' : `${stats.projects.average}%`,
            note: 'Mean leaf-task progress, excludes archived',
          },
        ]}
      />
      <h3>Task analytics</h3>
      <Metrics
        items={[
          { label: 'Total tasks', value: stats.tasks.total },
          { label: 'Completed tasks', value: stats.tasks.completed },
          { label: 'In-progress tasks', value: stats.tasks.inProgress },
          { label: 'Blocked tasks', value: stats.tasks.blocked },
          { label: 'Overdue tasks', value: today ? stats.tasks.overdue : '—' },
        ]}
      />
      <div className="aw-two-panels">
        <section className="aw-panel">
          <Heading
            title="Weekly completions"
            description="Four rolling seven-day windows. Task completion uses local completion dates; assignment completion uses recorded state transitions. Reopening removes a task from current completed counts."
          />
          {weeks.map((w) => (
            <div className="aw-trend-row" key={w.from}>
              <span>
                {displayDate(w.from)} – {displayDate(w.to)}
              </span>
              <strong>
                {w.tasks} tasks · {w.assignments} assignment completions
              </strong>
              <meter
                aria-label={`Tasks completed from ${w.from}`}
                min={0}
                max={Math.max(1, state.tasks.length)}
                value={w.tasks}
              />
            </div>
          ))}
        </section>
        <section className="aw-panel">
          <Heading
            title="Upcoming workload"
            description="Open deadlines by day, including parent work and task deadlines as separately labelled responsibilities."
          />
          {workload.map((d) => (
            <div className="aw-trend-row" key={d.date}>
              <span>{displayDate(d.date)}</span>
              <strong>{d.count} deadlines</strong>
              <meter
                aria-label={`Workload on ${d.date}`}
                min={0}
                max={Math.max(1, deadlines(state).length)}
                value={d.count}
              />
            </div>
          ))}
        </section>
      </div>
      <section className="aw-panel">
        <Heading
          title="Project progress history"
          description="Snapshots are recorded when task edits change leaf progress. They are historical observations, not predicted completion dates."
        />
        {state.projects.length ? (
          state.projects.map((p) => {
            const history = projectTaskHistory(state, p);
            return (
              <article className="aw-trend-row" key={p.id}>
                <h3>
                  {p.title} · {progress(state, 'project', p.id).percent}% now
                </h3>
                {history.length ? (
                  <ol>
                    {history.map((h, i) => (
                      <li key={`${h.at}:${i}`}>
                        {new Date(h.at).toLocaleString()} · {h.percent}%{' '}
                        {state.activities.find((a) => a.ownerId === p.id && a.at === h.at)
                          ?.origin === 'sample'
                          ? '(illustrative sample)'
                          : ''}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>
                    No progress-change history yet. Change task completion to record a snapshot.
                  </p>
                )}
              </article>
            );
          })
        ) : (
          <Blank title="No project history yet" />
        )}
      </section>
    </section>
  );
}
