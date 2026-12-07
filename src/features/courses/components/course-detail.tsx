'use client';

import * as Tabs from '@radix-ui/react-tabs';
import { ArchiveRestore, ArrowLeft, BookX, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ProgressBar } from '@/components/ui/primitives';
import type { Id } from '@/types';
import { CATEGORY_LABELS } from '../constants';
import { useHashTab } from '../hooks/use-hash-tab';
import { formatCalendarDate, pluralize } from '../lib/format';
import { getCourseProgress } from '../lib/progress';
import { useCourses } from '../state/courses-context';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CourseActionsMenu } from './course-actions-menu';
import { CourseDetailContext, type CourseDetailActions } from './course-detail-context';
import { CourseOverview } from './course-overview';
import { CourseVisual } from './course-visual';
import { CurriculumView } from './curriculum-view';
import { EmptyState } from '@/components/ui/empty-state';
import { LearningHistory } from './learning-history';
import { ResourceFormDialog } from './resource-form-dialog';
import { ResourceList } from './resource-list';
import { SectionFormDialog } from './section-form-dialog';
import { SessionNote } from './session-note';
import { CourseStatusBadge } from './status-badge';
import { TopicFormDialog } from './topic-form-dialog';

type Confirm = { kind: 'section' | 'topic' | 'resource'; id: Id } | null;

export function CourseDetail({ courseId }: { courseId: Id }) {
  const courses = useCourses();
  const { state } = courses;
  const router = useRouter();
  const [tab, setTab] = useHashTab();
  const [leaving, setLeaving] = useState(false);
  const [sectionDialog, setSectionDialog] = useState<{ sectionId?: Id } | null>(null);
  const [topicDialog, setTopicDialog] = useState<{ topicId?: Id; sectionId?: Id } | null>(null);
  const [resourceDialog, setResourceDialog] = useState<{ resourceId?: Id; topicId?: Id } | null>(
    null,
  );
  const [confirm, setConfirm] = useState<Confirm>(null);

  const course = state.courses.find((item) => item.id === courseId);
  const progress = useMemo(() => getCourseProgress(state, courseId), [state, courseId]);
  const resources = state.resources.filter((resource) => resource.courseId === courseId);
  const activities = state.activities.filter((entry) => entry.courseId === courseId);

  const actions = useMemo<CourseDetailActions | null>(
    () =>
      course
        ? {
            course,
            readOnly: course.status === 'archived',
            addSection: () => setSectionDialog({}),
            editSection: (sectionId) => setSectionDialog({ sectionId }),
            deleteSection: (id) => setConfirm({ kind: 'section', id }),
            addTopic: (sectionId) => setTopicDialog({ sectionId }),
            editTopic: (topicId) => setTopicDialog({ topicId }),
            deleteTopic: (id) => setConfirm({ kind: 'topic', id }),
            addResource: (topicId) => setResourceDialog({ topicId }),
            editResource: (resourceId) => setResourceDialog({ resourceId }),
            deleteResource: (id) => setConfirm({ kind: 'resource', id }),
            showTab: setTab,
          }
        : null,
    [course, setTab],
  );

  if (leaving) {
    return (
      <section className="cm-page">
        <p className="cm-muted" role="status">
          Course deleted. Returning to My Courses…
        </p>
      </section>
    );
  }

  if (!course || !actions) return <CourseNotFound />;

  const confirmCopy = describeConfirm(confirm, state);

  return (
    <CourseDetailContext.Provider value={actions}>
      <section className="cm-page cm-detail" aria-labelledby="course-detail-title">
        <Link className="text-action cm-back" href="/courses">
          <ArrowLeft size={14} aria-hidden="true" />
          All courses
        </Link>

        <header className="cm-detail-header">
          <CourseVisual tone={course.tone} icon={course.icon} size="lg" />
          <div className="cm-detail-heading">
            <div className="cm-card-meta">
              <span className="course-category">
                {CATEGORY_LABELS[course.category].toUpperCase()}
              </span>
              <CourseStatusBadge status={course.status} />
            </div>
            <h1 id="course-detail-title">{course.title}</h1>
            {course.description && <p className="cm-detail-description">{course.description}</p>}
            {course.instructor && (
              <p className="cm-muted">Instructor or source: {course.instructor}</p>
            )}
          </div>
          <div className="cm-detail-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => courses.openCourseForm({ courseId: course.id })}
            >
              <Pencil size={14} aria-hidden="true" />
              Edit course
            </button>
            <CourseActionsMenu
              course={course}
              showView={false}
              triggerClassName="icon-button cm-menu-trigger"
              onDeleted={() => {
                setLeaving(true);
                router.push('/courses');
              }}
            />
          </div>
        </header>

        {course.status === 'archived' && (
          <div className="cm-archived-banner" role="note">
            <span>This course is archived. Its curriculum is read-only until you restore it.</span>
            <button
              type="button"
              className="button secondary"
              onClick={() => courses.restoreCourse(course.id)}
            >
              <ArchiveRestore size={14} aria-hidden="true" />
              Restore course
            </button>
          </div>
        )}

        <section className="cm-info-strip" aria-label="Course information">
          <div className="cm-info-progress">
            <div className="course-progress-label">
              <span>Overall progress</span>
              <strong>{progress.hasTopics ? `${progress.percent}%` : 'No topics yet'}</strong>
            </div>
            <ProgressBar
              value={progress.percent}
              label={`${course.title} overall progress`}
              tone={course.tone}
            />
          </div>
          <dl className="cm-info-list">
            <div>
              <dt>Start date</dt>
              <dd>{formatCalendarDate(course.startDate) ?? 'Not set'}</dd>
            </div>
            <div>
              <dt>Target completion</dt>
              <dd>{formatCalendarDate(course.targetDate) ?? 'Not set'}</dd>
            </div>
            <div>
              <dt>Sections</dt>
              <dd>{progress.totalSections}</dd>
            </div>
            <div>
              <dt>Topics</dt>
              <dd>{progress.totalTopics}</dd>
            </div>
            <div>
              <dt>Completed topics</dt>
              <dd>{progress.completedTopics}</dd>
            </div>
          </dl>
        </section>

        <Tabs.Root
          value={tab}
          onValueChange={(value) => setTab(value as typeof tab)}
          className="cm-tabs"
          activationMode="manual"
        >
          <Tabs.List className="cm-tab-list" aria-label="Course sections">
            <Tabs.Trigger className="cm-tab" value="overview">
              Overview
            </Tabs.Trigger>
            <Tabs.Trigger className="cm-tab" value="curriculum">
              Curriculum <span className="cm-tab-count">{progress.totalTopics}</span>
            </Tabs.Trigger>
            <Tabs.Trigger className="cm-tab" value="resources">
              Resources <span className="cm-tab-count">{resources.length}</span>
            </Tabs.Trigger>
            <Tabs.Trigger className="cm-tab" value="activity">
              Learning Activity
            </Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="overview" className="cm-tab-panel">
            <CourseOverview progress={progress} activities={activities} />
          </Tabs.Content>
          <Tabs.Content value="curriculum" className="cm-tab-panel">
            <CurriculumView progress={progress} resources={resources} />
          </Tabs.Content>
          <Tabs.Content value="resources" className="cm-tab-panel">
            <ResourceList resources={resources} progress={progress} />
          </Tabs.Content>
          <Tabs.Content value="activity" className="cm-tab-panel">
            <section className="panel cm-panel" aria-labelledby="activity-heading">
              <div className="section-heading">
                <div>
                  <h2 id="activity-heading">Learning activity</h2>
                  <p>
                    Entries marked “Sample” are illustrative. New entries are recorded only for this
                    browser session.
                  </p>
                </div>
              </div>
              <LearningHistory activities={activities} courses={state.courses} />
            </section>
          </Tabs.Content>
        </Tabs.Root>

        <SessionNote compact />
      </section>

      <SectionFormDialog
        courseId={course.id}
        request={sectionDialog}
        onClose={() => setSectionDialog(null)}
      />
      <TopicFormDialog
        courseId={course.id}
        request={topicDialog}
        onClose={() => setTopicDialog(null)}
      />
      <ResourceFormDialog
        courseId={course.id}
        request={resourceDialog}
        onClose={() => setResourceDialog(null)}
      />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === 'section') courses.deleteSection(confirm.id);
          if (confirm.kind === 'topic') courses.deleteTopic(confirm.id);
          if (confirm.kind === 'resource') courses.deleteResource(confirm.id);
        }}
      />
    </CourseDetailContext.Provider>
  );
}

function describeConfirm(
  confirm: Confirm,
  state: ReturnType<typeof useCourses>['state'],
): { title: string; description: string; confirmLabel: string } {
  if (confirm?.kind === 'section') {
    const section = state.sections.find((item) => item.id === confirm.id);
    const topicCount = state.topics.filter((topic) => topic.sectionId === confirm.id).length;
    return {
      title: `Delete section “${section?.title ?? ''}”?`,
      description:
        topicCount > 0
          ? `Its ${pluralize(topicCount, 'topic')} will be deleted too. Resources linked to those topics stay with the course. This cannot be undone.`
          : 'This section has no topics. This cannot be undone.',
      confirmLabel: 'Delete section',
    };
  }
  if (confirm?.kind === 'topic') {
    const topic = state.topics.find((item) => item.id === confirm.id);
    return {
      title: `Delete topic “${topic?.title ?? ''}”?`,
      description:
        'Course progress will be recalculated. Resources linked to this topic stay with the course. This cannot be undone.',
      confirmLabel: 'Delete topic',
    };
  }
  const resource = state.resources.find((item) => item.id === confirm?.id);
  return {
    title: `Delete resource “${resource?.title ?? ''}”?`,
    description: 'The resource will be removed from this course. This cannot be undone.',
    confirmLabel: 'Delete resource',
  };
}

function CourseNotFound() {
  return (
    <section className="cm-page">
      <EmptyState
        icon={BookX}
        headingLevel="h1"
        title="We couldn’t find that course"
        description="It may have been deleted, or it was added in an earlier session — courses created in this preview are kept only until the page is reloaded."
        action={
          <Link className="button primary" href="/courses">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to My Courses
          </Link>
        }
      />
    </section>
  );
}
