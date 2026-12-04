'use client';

import { Flag, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/features/courses';
import { MILESTONE_STATUS_LABELS, MILESTONE_STATUSES } from '../constants';
import { formatDate } from '../lib/dates';
import {
  filterMilestones,
  isOverdue,
  milestoneTiming,
  type MilestoneFilter,
} from '../lib/milestones';
import type { MilestoneStatus } from '../types';
import { usePlanner } from '../state/planner-context';
import { PlannerPage } from './planner-page';
import { CourseLink, MilestoneStatusBadge, PriorityBadge, SubjectLabel } from './planner-ui';

const FILTERS: Array<{ value: MilestoneFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Overdue' },
  ...MILESTONE_STATUSES.map((status) => ({
    value: status,
    label: MILESTONE_STATUS_LABELS[status],
  })),
];

export function MilestonesView() {
  const { openDialog, ready } = usePlanner();
  return (
    <PlannerPage
      id="planner-milestones-heading"
      eyebrow="STUDY PLANNER / MILESTONES"
      title="Milestones"
      subtitle="Dated goals for your courses and subjects."
      actions={
        <button
          type="button"
          className="button primary"
          disabled={!ready}
          onClick={() => openDialog({ kind: 'milestone-form' })}
        >
          <Plus size={15} aria-hidden="true" /> Add Milestone
        </button>
      }
    >
      <MilestonesContent />
    </PlannerPage>
  );
}

function MilestonesContent() {
  const { state, today, openDialog, setMilestoneStatus } = usePlanner();
  const [filter, setFilter] = useState<MilestoneFilter>('all');
  const visible = filterMilestones(state.milestones, filter, today);

  return (
    <>
      <div className="cm-chip-row" role="group" aria-label="Filter milestones">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="cm-chip"
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
            <span className="cm-chip-count">
              {filterMilestones(state.milestones, option.value, today).length}
            </span>
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon={Flag}
          title={
            state.milestones.length === 0 ? 'No milestones yet' : 'No milestones match this filter'
          }
          description={
            state.milestones.length === 0
              ? 'Add a milestone to set a dated goal for a course or subject.'
              : 'Choose another filter to see more milestones.'
          }
        />
      ) : (
        <ul className="pl-milestone-list" aria-label="Milestones">
          {visible.map((milestone) => {
            const overdue = isOverdue(milestone, today);
            return (
              <li
                key={milestone.id}
                className={`panel pl-milestone is-${milestone.status}${overdue ? ' is-overdue' : ''}`}
              >
                <div className="pl-milestone-date">
                  <span>{formatDate(milestone.targetDate, { year: false })}</span>
                  <small>{milestone.targetDate.slice(0, 4)}</small>
                </div>
                <div className="pl-milestone-body">
                  <div className="pl-session-title-row">
                    <button
                      type="button"
                      className="pl-link-button pl-session-title"
                      onClick={() =>
                        openDialog({ kind: 'milestone-details', milestoneId: milestone.id })
                      }
                    >
                      {milestone.title}
                    </button>
                    <MilestoneStatusBadge status={milestone.status} overdue={overdue} />
                  </div>
                  <p className="pl-session-meta">
                    <span className={overdue ? 'pl-overdue-text' : undefined}>
                      {milestoneTiming(milestone, today)}
                    </span>
                    {milestone.subjectId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <SubjectLabel subjectId={milestone.subjectId} interactive />
                      </>
                    )}
                    {milestone.courseId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <CourseLink courseId={milestone.courseId} compact />
                      </>
                    )}
                    {milestone.priority === 'high' && <PriorityBadge priority="high" />}
                  </p>
                  {milestone.completedDate && (
                    <p className="pl-session-meta">
                      Completed on {formatDate(milestone.completedDate)}
                    </p>
                  )}
                </div>
                <div className="pl-milestone-controls">
                  <label className="sr-only" htmlFor={`pl-ms-status-${milestone.id}`}>
                    Status for {milestone.title}
                  </label>
                  <select
                    id={`pl-ms-status-${milestone.id}`}
                    className="input-field cm-select-compact"
                    value={milestone.status}
                    onChange={(event) =>
                      setMilestoneStatus(milestone.id, event.target.value as MilestoneStatus)
                    }
                  >
                    {MILESTONE_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {MILESTONE_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="button secondary cm-compact-button"
                    aria-label={`Edit ${milestone.title}`}
                    onClick={() =>
                      openDialog({ kind: 'milestone-form', milestoneId: milestone.id })
                    }
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="button secondary cm-compact-button pl-danger-text"
                    aria-label={`Delete ${milestone.title}`}
                    onClick={() =>
                      openDialog({
                        kind: 'confirm-delete',
                        target: { kind: 'milestone', id: milestone.id },
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
