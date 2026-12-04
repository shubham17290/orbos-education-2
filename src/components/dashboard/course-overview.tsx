import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Code2,
  Cpu,
  Database,
  MoreHorizontal,
} from 'lucide-react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import Link from 'next/link';
import { completion, courses } from '../../data/dashboard';
import { ProgressBar, SectionHeading, type FeatureNotice } from '../ui/primitives';
const icons = [Cpu, Code2, Database, Code2];
export function CourseOverview({ onNotice }: { onNotice: (notice: FeatureNotice) => void }) {
  return (
    <section className="courses-section">
      <SectionHeading
        title="Pick up where you left off"
        subtitle="Your active courses, all in one place."
        action={
          <Link className="text-action" href="/courses">
            All courses
            <ArrowUpRight size={14} />
          </Link>
        }
      />
      <div className="course-grid">
        {courses.map((course, i) => {
          const Icon = icons[i] ?? BookOpen;
          const percent = completion(course.completed, course.total);
          return (
            <article className="course-card" key={course.id}>
              <div className="course-top">
                <div className={`course-icon ${course.tone}`}>
                  <Icon size={23} strokeWidth={1.7} />
                </div>
                <Dropdown.Root>
                  <Dropdown.Trigger asChild>
                    <button
                      className="icon-button course-more"
                      aria-label={`Options for ${course.name}`}
                    >
                      <MoreHorizontal size={19} />
                    </button>
                  </Dropdown.Trigger>
                  <Dropdown.Portal>
                    <Dropdown.Content className="dropdown" align="end" sideOffset={5}>
                      <Dropdown.Item
                        className="dropdown-item"
                        onSelect={() =>
                          onNotice({
                            title: course.name,
                            description: `This illustrative course includes ${course.total} topics, with ${course.completed} shown as completed. Course details and learning tools are planned for a future phase.`,
                          })
                        }
                      >
                        <BookOpen size={15} />
                        About this sample course
                      </Dropdown.Item>
                    </Dropdown.Content>
                  </Dropdown.Portal>
                </Dropdown.Root>
              </div>
              <span className="course-category">{course.category}</span>
              <h3>{course.name}</h3>
              <p className="course-topic">Last explored: {course.lastTopic}</p>
              <div className="course-progress-label">
                <span>Course progress</span>
                <strong>{percent}%</strong>
              </div>
              <ProgressBar value={percent} label={`${course.name} completion`} tone={course.tone} />
              <div className="course-footer">
                <span>
                  <BookOpen size={13} />
                  {course.completed}/{course.total} topics
                </span>
                <Link
                  href={`/courses/${course.id}`}
                  aria-label={`Continue learning ${course.name}`}
                >
                  Continue
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
