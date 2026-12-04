'use client';

import { CheckCircle2, Clock3, Flame, Timer } from 'lucide-react';
import { useState } from 'react';
import { ProgressBar } from '@/components/ui/primitives';
import {
  consistency,
  dailyActivity,
  recentDates,
  sessionsBetween,
  subjectDistribution,
  summarize,
  weeklyActivity,
} from '../lib/analytics';
import {
  addDays,
  formatDate,
  formatLongDate,
  formatMinutes,
  startOfWeek,
  toHours,
  weekdayName,
} from '../lib/dates';
import { usePlanner } from '../state/planner-context';
import { BarChart } from './bar-chart';
import { PlannerPage } from './planner-page';
import { PanelHeading, SampleDataNote } from './planner-ui';

const RANGES = [
  { value: 'week', label: 'This week' },
  { value: '28', label: 'Last 4 weeks' },
  { value: 'all', label: 'All sessions' },
] as const;
type Range = (typeof RANGES)[number]['value'];

export function ProgressView() {
  return (
    <PlannerPage
      id="planner-progress-heading"
      eyebrow="STUDY PLANNER / PROGRESS"
      title="Study Progress"
      subtitle="Every figure is calculated from your study sessions — nothing is hard-coded."
    >
      <ProgressContent />
    </PlannerPage>
  );
}

function ProgressContent() {
  const { state, today, lookup } = usePlanner();
  const [range, setRange] = useState<Range>('28');
  const scoped =
    range === 'all'
      ? state.sessions
      : range === 'week'
        ? sessionsBetween(state.sessions, startOfWeek(today), addDays(startOfWeek(today), 6))
        : sessionsBetween(state.sessions, addDays(today, -27), today);
  const totals = summarize(scoped);
  const daily = dailyActivity(state.sessions, recentDates(today, 14));
  const weekly = weeklyActivity(state.sessions, today, 8);
  const distribution = subjectDistribution(scoped).filter((entry) => entry.plannedMinutes > 0);
  const streak = consistency(state.sessions, today, 28);
  const maxShare = Math.max(1, ...distribution.map((entry) => entry.completedMinutes));

  return (
    <>
      <SampleDataNote>
        Figures include illustrative sample sessions until you replace them with your own. They are
        not real study records.
      </SampleDataNote>
      <div className="pl-range" role="group" aria-label="Analytics period">
        <span className="cm-inline-label">Totals for</span>
        <div className="pl-segmented">
          {RANGES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={range === option.value}
              onClick={() => setRange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <section className="stats-grid pl-stats" aria-label="Study totals">
        <article className="stat-card">
          <div className="stat-top">
            <span>Completed Study Hours</span>
            <span className="stat-icon green">
              <Clock3 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">
            {toHours(totals.completedMinutes)}
            <span>/ {toHours(totals.plannedMinutes)} h planned</span>
          </div>
          <ProgressBar value={totals.completionRate} label="Completed versus planned hours" />
          <p className="cm-stat-caption">{totals.completionRate}% of planned time completed</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Sessions</span>
            <span className="stat-icon blue">
              <CheckCircle2 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">
            {totals.completedSessions}
            <span>/ {totals.sessions}</span>
          </div>
          <p>
            Completed · {totals.skippedSessions} skipped · {totals.openSessions} still open
          </p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Average Session</span>
            <span className="stat-icon purple">
              <Timer size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">
            {totals.completedSessions ? formatMinutes(totals.averageMinutes) : '—'}
          </div>
          <p>Minutes studied per completed session</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Consistency</span>
            <span className="stat-icon orange">
              <Flame size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">
            {streak.activeDays}
            <span>/ {streak.windowDays} days</span>
          </div>
          <p>
            Days with completed study in the last 4 weeks · current streak {streak.currentStreak}{' '}
            {streak.currentStreak === 1 ? 'day' : 'days'}
          </p>
        </article>
      </section>

      <div className="pl-progress-grid">
        <section className="panel pl-panel" aria-labelledby="pl-daily-heading">
          <PanelHeading
            id="pl-daily-heading"
            title="Daily activity"
            subtitle="Last 14 days · planned vs completed"
          />
          <BarChart
            caption="Planned and completed study hours for each of the last 14 days"
            data={daily.map((day) => ({
              key: day.date,
              label: weekdayName(day.date, true).slice(0, 2),
              description: formatLongDate(day.date),
              planned: day.plannedMinutes,
              completed: day.completedMinutes,
              highlight: day.date === today,
            }))}
          />
        </section>
        <section className="panel pl-panel" aria-labelledby="pl-weekly-heading">
          <PanelHeading
            id="pl-weekly-heading"
            title="Weekly trend"
            subtitle="Last 8 weeks · planned vs completed"
          />
          <BarChart
            caption="Planned and completed study hours for each of the last 8 weeks"
            data={weekly.map((week) => ({
              key: week.weekStart,
              label: formatDate(week.weekStart, { year: false }).replace(/^(\w{3}) /, '$1\u00a0'),
              description: `Week of ${formatLongDate(week.weekStart)}`,
              planned: week.plannedMinutes,
              completed: week.completedMinutes,
              highlight: week.weekStart === startOfWeek(today),
            }))}
          />
        </section>
      </div>

      <div className="pl-progress-grid">
        <section className="panel pl-panel" aria-labelledby="pl-distribution-heading">
          <PanelHeading
            id="pl-distribution-heading"
            title="Subject distribution"
            subtitle={`Completed study time by subject · ${RANGES.find((option) => option.value === range)?.label}`}
          />
          {distribution.length === 0 ? (
            <p className="cm-muted">No sessions in this period.</p>
          ) : (
            <ul className="pl-distribution">
              {distribution.map((entry) => {
                const name = entry.subjectId
                  ? (lookup.subject(entry.subjectId)?.name ?? 'Removed subject')
                  : 'No subject';
                return (
                  <li key={entry.subjectId ?? 'none'}>
                    <div className="pl-distribution-label">
                      <span>{name}</span>
                      <span>
                        {toHours(entry.completedMinutes)} h · {entry.percent}%
                      </span>
                    </div>
                    <div className="pl-distribution-track" aria-hidden="true">
                      <span
                        className="pl-distribution-planned"
                        style={{
                          width: `${Math.min(100, (entry.plannedMinutes / Math.max(maxShare, entry.plannedMinutes)) * 100)}%`,
                        }}
                      />
                      <span
                        className="pl-distribution-done"
                        style={{
                          width: `${(entry.completedMinutes / Math.max(maxShare, entry.plannedMinutes)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="sr-only">
                      {name}: {toHours(entry.completedMinutes)} of {toHours(entry.plannedMinutes)}{' '}
                      planned hours completed, {entry.percent}% of all completed time.
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section className="panel pl-panel" aria-labelledby="pl-consistency-heading">
          <PanelHeading
            id="pl-consistency-heading"
            title="Consistency"
            subtitle="Each square is a day; darker means more completed study."
          />
          <ol className="pl-heat" aria-label="Completed study per day, last 28 days">
            {streak.days.map((day) => {
              const level =
                day.completedMinutes === 0
                  ? 0
                  : day.completedMinutes < 60
                    ? 1
                    : day.completedMinutes < 120
                      ? 2
                      : 3;
              return (
                <li
                  key={day.date}
                  className={`pl-heat-cell level-${level}${day.date === today ? ' is-today' : ''}`}
                  title={`${formatDate(day.date)}: ${formatMinutes(day.completedMinutes)}`}
                >
                  <span className="sr-only">
                    {formatLongDate(day.date)}: {formatMinutes(day.completedMinutes)} completed
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="pl-heat-legend" aria-hidden="true">
            <span>Less</span>
            <i className="pl-heat-cell level-0" />
            <i className="pl-heat-cell level-1" />
            <i className="pl-heat-cell level-2" />
            <i className="pl-heat-cell level-3" />
            <span>More</span>
          </p>
        </section>
      </div>
    </>
  );
}
