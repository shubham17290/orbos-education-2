'use client';

import { ArrowRight, CheckCircle2, Clock, FolderPlus, PartyPopper, PlayCircle } from 'lucide-react';
import { ProgressBar } from '@/components/ui/primitives';
import { formatDuration, pluralize } from '../lib/format';
import { getNextRecommendedTopic, type CourseProgress } from '../lib/progress';
import { useCourses } from '../state/courses-context';
import type { LearningActivity } from '../types';
import { useCourseDetail } from './course-detail-context';
import { LearningHistory } from './learning-history';
import { TopicStatusIcon, topicStatusLabel } from './status-badge';

/** Overview tab: progress, statistics, next topic, section summary, recent activity. */
export function CourseOverview({
  progress,
  activities,
}: {
  progress: CourseProgress;
  activities: LearningActivity[];
}) {
  const { state, setTopicStatus } = useCourses();
  const { course, readOnly, addSection, showTab } = useCourseDetail();
  const next = getNextRecommendedTopic(state, course.id);
  const remainingMinutes = progress.sections
    .flatMap((section) => section.topics)
    .filter((topic) => topic.status !== 'completed')
    .reduce((sum, topic) => sum + (topic.estimatedMinutes ?? 0), 0);

  return (
    <div className="cm-overview-grid">
      <section className="panel cm-panel cm-next" aria-labelledby="next-topic-heading">
        <div className="section-heading">
          <div>
            <h2 id="next-topic-heading">Next recommended topic</h2>
            <p>The first unfinished topic in curriculum order.</p>
          </div>
        </div>
        {next ? (
          <div className="cm-next-body">
            <p className="cm-muted">{next.section.title}</p>
            <h3 className="cm-next-title">
              <TopicStatusIcon status={next.topic.status} />
              {next.topic.title}
            </h3>
            <p className="cm-next-meta">
              <span>{topicStatusLabel(next.topic.status)}</span>
              {formatDuration(next.topic.estimatedMinutes) && (
                <span>
                  <Clock size={12} aria-hidden="true" />{' '}
                  {formatDuration(next.topic.estimatedMinutes)}
                </span>
              )}
            </p>
            <div className="cm-button-row">
              {!readOnly && next.topic.status === 'not-started' && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setTopicStatus(next.topic.id, 'in-progress')}
                >
                  <PlayCircle size={14} aria-hidden="true" />
                  Start topic
                </button>
              )}
              {!readOnly && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setTopicStatus(next.topic.id, 'completed')}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Mark completed
                </button>
              )}
              <button type="button" className="text-action" onClick={() => showTab('curriculum')}>
                View curriculum <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : progress.hasTopics ? (
          <div className="cm-next-body">
            <h3 className="cm-next-title">
              <PartyPopper size={18} aria-hidden="true" className="cm-topic-icon completed" />
              Every topic is complete
            </h3>
            <p className="cm-muted">
              Reopen a topic from the curriculum if you want to revisit it.
            </p>
          </div>
        ) : (
          <div className="cm-next-body">
            <h3 className="cm-next-title">No topics yet</h3>
            <p className="cm-muted">
              Add a section and its topics to build this course’s curriculum.
            </p>
            {!readOnly && (
              <div className="cm-button-row">
                <button type="button" className="button primary" onClick={addSection}>
                  <FolderPlus size={14} aria-hidden="true" />
                  Add section
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="panel cm-panel" aria-labelledby="stats-heading">
        <div className="section-heading">
          <div>
            <h2 id="stats-heading">Learning statistics</h2>
            <p>Calculated from the topics in this course.</p>
          </div>
        </div>
        <dl className="cm-stat-list">
          <div>
            <dt>Completed topics</dt>
            <dd>{progress.completedTopics}</dd>
          </div>
          <div>
            <dt>In progress</dt>
            <dd>{progress.inProgressTopics}</dd>
          </div>
          <div>
            <dt>Not started</dt>
            <dd>{progress.pendingTopics}</dd>
          </div>
          <div>
            <dt>Sections completed</dt>
            <dd>
              {progress.completedSections}/{progress.totalSections}
            </dd>
          </div>
          <div>
            <dt>Estimated time remaining</dt>
            <dd>{formatDuration(remainingMinutes) ?? '—'}</dd>
          </div>
          <div>
            <dt>Course progress</dt>
            <dd>{progress.percent}%</dd>
          </div>
        </dl>
      </section>

      <section className="panel cm-panel" aria-labelledby="section-summary-heading">
        <div className="section-heading">
          <div>
            <h2 id="section-summary-heading">Section completion</h2>
            <p>{pluralize(progress.totalSections, 'section')}, each calculated independently.</p>
          </div>
        </div>
        {progress.sections.length === 0 ? (
          <p className="cm-muted cm-panel-empty">No sections yet.</p>
        ) : (
          <ul className="cm-section-summary">
            {progress.sections.map(
              ({ section, completedTopics, totalTopics, percent, hasTopics }) => (
                <li key={section.id}>
                  <div className="course-progress-label">
                    <span>{section.title}</span>
                    <strong>
                      {hasTopics ? `${completedTopics}/${totalTopics} · ${percent}%` : 'No topics'}
                    </strong>
                  </div>
                  <ProgressBar
                    value={percent}
                    label={`${section.title} completion`}
                    tone={course.tone}
                  />
                </li>
              ),
            )}
          </ul>
        )}
      </section>

      <section className="panel cm-panel" aria-labelledby="recent-activity-heading">
        <div className="section-heading">
          <div>
            <h2 id="recent-activity-heading">Recent learning activity</h2>
            <p>The latest events for this course.</p>
          </div>
          {activities.length > 0 && (
            <button type="button" className="text-action" onClick={() => showTab('activity')}>
              View all <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <LearningHistory activities={activities} courses={state.courses} limit={4} />
      </section>
    </div>
  );
}
