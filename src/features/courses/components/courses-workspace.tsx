'use client';

import { Archive, BookOpen, Plus, Search, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  countByCategory,
  DEFAULT_FILTERS,
  filterCourses,
  hasActiveFilters,
  type CourseFilters as Filters,
} from '../lib/filters';
import { pluralize } from '../lib/format';
import { getLibraryStats, withProgress } from '../lib/progress';
import { useCourses } from '../state/courses-context';
import { CourseFilters, type CourseView } from './course-filters';
import { CourseGrid } from './course-grid';
import { CourseList } from './course-list';
import { CourseStats } from './course-stats';
import { EmptyState } from '@/components/ui/empty-state';
import { LearningHistory } from './learning-history';
import { SessionNote } from './session-note';

/** `/courses` — course overview, filtering and library-wide activity. */
export function CoursesWorkspace() {
  const { state, openCourseForm } = useCourses();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [view, setView] = useState<CourseView>('grid');

  const stats = useMemo(() => getLibraryStats(state), [state]);
  const counts = useMemo(() => countByCategory(state.courses, filters), [state.courses, filters]);
  const items = useMemo(
    () => filterCourses(state.courses, filters).map((course) => withProgress(state, course)),
    [state, filters],
  );
  const filtered = hasActiveFilters(filters);

  const addButton = (
    <button type="button" className="button primary" onClick={() => openCourseForm()}>
      <Plus size={15} aria-hidden="true" />
      Add New Course
    </button>
  );

  return (
    <section className="cm-page" aria-labelledby="courses-heading">
      <header className="page-heading cm-page-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE / MY COURSES</span>
          <h1 id="courses-heading">My Courses</h1>
          <p>
            Organise courses into sections and topics, keep learning resources close, and watch your
            progress grow.
          </p>
        </div>
        <div className="cm-heading-actions">
          <div className="cm-search">
            <Search size={15} aria-hidden="true" />
            <label className="sr-only" htmlFor="course-search">
              Search courses
            </label>
            <input
              id="course-search"
              type="search"
              placeholder="Search courses"
              autoComplete="off"
              value={filters.query}
              onChange={(event) => setFilters({ ...filters, query: event.target.value })}
            />
          </div>
          {addButton}
        </div>
      </header>

      <SessionNote compact />

      <CourseStats stats={stats} />

      <div className="cm-section-heading">
        <h2>Your courses</h2>
        <p className="cm-results-count" aria-live="polite">
          {filtered
            ? `Showing ${pluralize(items.length, 'course')} matching your filters`
            : `Showing ${pluralize(items.length, 'course')}`}
        </p>
      </div>

      <CourseFilters
        filters={filters}
        counts={counts}
        view={view}
        onChange={setFilters}
        onViewChange={setView}
      />

      {state.courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your course library is empty"
          description="Add your first course to start organising sections, topics and resources."
          action={addButton}
        />
      ) : items.length === 0 ? (
        filters.status === 'archived' && !filters.query && filters.category === 'all' ? (
          <EmptyState
            icon={Archive}
            title="No archived courses"
            description="Courses you archive are kept here, out of your active library."
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="No courses match your filters"
            description="Try a different search term, category or status."
            action={
              <button
                type="button"
                className="button secondary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Clear filters
              </button>
            }
          />
        )
      ) : view === 'grid' ? (
        <CourseGrid items={items} />
      ) : (
        <CourseList items={items} />
      )}

      <section className="panel cm-panel" aria-labelledby="library-activity-heading">
        <div className="section-heading">
          <div>
            <h2 id="library-activity-heading">Recent learning activity</h2>
            <p>Across all of your courses. Sample entries are illustrative.</p>
          </div>
        </div>
        <LearningHistory
          activities={state.activities}
          courses={state.courses}
          showCourse
          limit={6}
        />
      </section>
    </section>
  );
}
