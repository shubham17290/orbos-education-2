import { addDays, daysBetween } from './dates';
import type { Milestone, MilestoneStatus } from '../types';

/** Overdue = target date has passed and the milestone is not completed (derived, never stored). */
export function isOverdue(
  milestone: Pick<Milestone, 'status' | 'targetDate'>,
  today: string,
): boolean {
  return milestone.status !== 'completed' && milestone.targetDate < today;
}

export type MilestoneFilter = 'all' | MilestoneStatus | 'overdue' | 'upcoming';

export function filterMilestones(
  milestones: readonly Milestone[],
  filter: MilestoneFilter,
  today: string,
  upcomingDays = 30,
): Milestone[] {
  const horizon = addDays(today, upcomingDays);
  return sortMilestones(
    milestones.filter((milestone) => {
      if (filter === 'all') return true;
      if (filter === 'overdue') return isOverdue(milestone, today);
      if (filter === 'upcoming')
        return (
          milestone.status !== 'completed' &&
          milestone.targetDate >= today &&
          milestone.targetDate <= horizon
        );
      return milestone.status === filter;
    }),
  );
}

export function sortMilestones(milestones: readonly Milestone[]): Milestone[] {
  return [...milestones].sort(
    (a, b) =>
      Number(a.status === 'completed') - Number(b.status === 'completed') ||
      a.targetDate.localeCompare(b.targetDate) ||
      a.title.localeCompare(b.title),
  );
}

/** Human wording for the distance to a milestone's target date. */
export function milestoneTiming(milestone: Milestone, today: string): string {
  if (milestone.status === 'completed') return 'Completed';
  const diff = daysBetween(today, milestone.targetDate);
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  if (diff > 1) return `${diff} days left`;
  return `Overdue by ${-diff} ${diff === -1 ? 'day' : 'days'}`;
}
