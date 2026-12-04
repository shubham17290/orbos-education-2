'use client';

import { LayoutGrid, List } from 'lucide-react';
import {
  CATEGORY_LABELS,
  COURSE_CATEGORIES,
  COURSE_STATUS_LABELS,
  COURSE_STATUSES,
} from '../constants';
import type { CategoryFilter, CourseFilters as Filters, StatusFilter } from '../lib/filters';

export type CourseView = 'grid' | 'list';

interface CourseFiltersProps {
  filters: Filters;
  counts: Record<CategoryFilter, number>;
  view: CourseView;
  onChange: (filters: Filters) => void;
  onViewChange: (view: CourseView) => void;
}

const categoryOptions: Array<{ value: CategoryFilter; label: string }> = [
  { value: 'all', label: 'All categories' },
  ...COURSE_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] })),
];

export function CourseFilters({
  filters,
  counts,
  view,
  onChange,
  onViewChange,
}: CourseFiltersProps) {
  return (
    <div className="cm-filters">
      <div className="cm-chip-row" role="group" aria-label="Filter by category">
        {categoryOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className="cm-chip"
            aria-pressed={filters.category === option.value}
            onClick={() => onChange({ ...filters, category: option.value })}
          >
            {option.label}
            <span className="cm-chip-count">{counts[option.value]}</span>
          </button>
        ))}
      </div>
      <div className="cm-filter-controls">
        <label className="cm-inline-label" htmlFor="course-status-filter">
          Status
        </label>
        <select
          id="course-status-filter"
          className="input-field cm-select-compact"
          value={filters.status}
          onChange={(event) => onChange({ ...filters, status: event.target.value as StatusFilter })}
        >
          <option value="all">All (excluding archived)</option>
          {COURSE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {COURSE_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <div className="cm-view-toggle" role="group" aria-label="Layout">
          <button
            type="button"
            className="icon-button"
            aria-pressed={view === 'grid'}
            aria-label="Grid view"
            onClick={() => onViewChange('grid')}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-pressed={view === 'list'}
            aria-label="List view"
            onClick={() => onViewChange('list')}
          >
            <List size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
