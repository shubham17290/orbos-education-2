import { BookOpen, CheckCircle2, PlayCircle, TrendingUp } from 'lucide-react';
import { ProgressBar } from '@/components/ui/primitives';
import { pluralize } from '../lib/format';
import type { LibraryStats } from '../lib/progress';

/** Library statistics, reusing the dashboard stat-card styling. */
export function CourseStats({ stats }: { stats: LibraryStats }) {
  return (
    <section className="stats-grid cm-stats" aria-label="Course statistics">
      <article className="stat-card">
        <div className="stat-top">
          <span>Total Courses</span>
          <span className="stat-icon green">
            <BookOpen size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="stat-value">{stats.totalCourses}</div>
        <p>
          {stats.archivedCourses > 0
            ? `In your library · ${stats.archivedCourses} archived`
            : 'In your library'}
        </p>
      </article>
      <article className="stat-card">
        <div className="stat-top">
          <span>Active Courses</span>
          <span className="stat-icon blue">
            <PlayCircle size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="stat-value">{stats.activeCourses}</div>
        <p>
          In progress
          {stats.notStartedCourses > 0 ? ` · ${stats.notStartedCourses} not started` : ''}
        </p>
      </article>
      <article className="stat-card">
        <div className="stat-top">
          <span>Completed Courses</span>
          <span className="stat-icon purple">
            <CheckCircle2 size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="stat-value">{stats.completedCourses}</div>
        <p>Every topic finished</p>
      </article>
      <article className="stat-card">
        <div className="stat-top">
          <span>Overall Learning Progress</span>
          <span className="stat-icon orange">
            <TrendingUp size={16} aria-hidden="true" />
          </span>
        </div>
        <div className="stat-value">
          {stats.percent}
          <span>%</span>
        </div>
        <ProgressBar value={stats.percent} label="Overall learning progress" tone="orange" />
        <p className="cm-stat-caption">
          {stats.completedTopics} of {pluralize(stats.totalTopics, 'topic')} completed
        </p>
      </article>
    </section>
  );
}
