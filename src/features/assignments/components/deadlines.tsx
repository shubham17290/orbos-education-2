'use client';
import { useState } from 'react';
import Link from 'next/link';
import { WorkDeadlineCalendar } from '@/features/planner';
import { useWork } from '../state/provider';
import { addDays, dayDifference, deadlines, label } from '../lib/derived';
import { Blank, Heading, Metrics, Status, displayDate, useWorkToday } from './shared';
export function DeadlineManager() {
  const { state } = useWork();
  const today = useWorkToday();
  const [view, setView] = useState('list');
  const [filter, setFilter] = useState('all');
  const [kind, setKind] = useState('all');
  const [priority, setPriority] = useState('all');
  const rows = deadlines(state);
  const endWeek = today
    ? addDays(today, 7 - (new Date(`${today}T12:00:00Z`).getUTCDay() || 7))
    : '';
  const match = (date: string, done: boolean, key: string) =>
    key === 'all' ||
    (key === 'completed' && done) ||
    (!done &&
      !!today &&
      ((key === 'today' && date === today) ||
        (key === 'tomorrow' && date === addDays(today, 1)) ||
        (key === 'week' && date >= today && date <= endWeek) ||
        (key === 'upcoming' && date > today) ||
        (key === 'overdue' && date < today)));
  const shown = rows.filter(
    (d) =>
      match(d.date, d.done, filter) &&
      (kind === 'all' || kind === d.kind) &&
      (priority === 'all' || priority === d.priority),
  );
  return (
    <section>
      <Heading
        title="Deadlines with context"
        description="Derived directly from assignments, projects and tasks. The calendar view reuses the Academic Planner; no duplicate events are stored."
      />
      <Metrics
        items={[
          {
            label: 'Due Today',
            value: today ? rows.filter((d) => match(d.date, d.done, 'today')).length : '—',
          },
          {
            label: 'Due Tomorrow',
            value: today ? rows.filter((d) => match(d.date, d.done, 'tomorrow')).length : '—',
          },
          {
            label: 'Due This Week',
            value: today ? rows.filter((d) => match(d.date, d.done, 'week')).length : '—',
          },
          {
            label: 'Upcoming Deadlines',
            value: today ? rows.filter((d) => match(d.date, d.done, 'upcoming')).length : '—',
          },
          {
            label: 'Overdue Items',
            value: today ? rows.filter((d) => match(d.date, d.done, 'overdue')).length : '—',
          },
          { label: 'Completed Items', value: rows.filter((d) => d.done).length },
        ]}
      />
      <div className="aw-filters">
        <label>
          Deadline view
          <select aria-label="Deadline view" value={view} onChange={(e) => setView(e.target.value)}>
            <option value="list">Chronological list</option>
            <option value="calendar">Calendar</option>
          </select>
        </label>
        {view === 'list' && (
          <>
            <label>
              Deadline filter
              <select
                aria-label="Deadline filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {['all', 'today', 'tomorrow', 'week', 'upcoming', 'overdue', 'completed'].map(
                  (f) => (
                    <option key={f} value={f}>
                      {label(f)}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Deadline kind
              <select
                aria-label="Deadline kind"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                {['all', 'assignment', 'project', 'task'].map((k) => (
                  <option key={k} value={k}>
                    {label(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Deadline priority
              <select
                aria-label="Deadline priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {['all', 'low', 'medium', 'high', 'critical'].map((k) => (
                  <option key={k} value={k}>
                    {label(k)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
      {view === 'calendar' ? (
        <WorkDeadlineCalendar />
      ) : shown.length ? (
        <ol className="aw-list">
          {shown.map((d) => (
            <li className="aw-deadline" key={d.id}>
              <div>
                <p className="aw-kicker">
                  {label(d.kind)} · {label(d.priority)} priority
                </p>
                <Link href={d.href}>{d.title}</Link>
                <p>
                  {displayDate(d.date)} ·{' '}
                  {!today
                    ? 'Calculating local day…'
                    : d.done
                      ? 'Finished'
                      : dayDifference(d.date, today) < 0
                        ? `${Math.abs(dayDifference(d.date, today))} days overdue`
                        : dayDifference(d.date, today) === 0
                          ? 'Due today'
                          : `${dayDifference(d.date, today)} days remaining`}
                </p>
              </div>
              <Status
                value={d.done ? 'completed' : today && d.date < today ? 'overdue' : 'upcoming'}
              />
            </li>
          ))}
        </ol>
      ) : (
        <Blank title="No deadlines in this view" />
      )}
    </section>
  );
}
