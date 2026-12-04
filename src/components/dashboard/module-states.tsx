import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Construction } from 'lucide-react';
import { courses } from '../../data/dashboard';
import { Button } from '../ui/button';

export function UpcomingModule({ title }: { title: string }) {
  return (
    <section className="module-page">
      <span className="eyebrow">YOUR WORKSPACE / {title.toUpperCase()}</span>
      <h1>{title}</h1>
      <div className="module-empty">
        <div className="empty-icon">
          <Construction size={28} />
        </div>
        <span className="badge green">COMING IN A FUTURE PHASE</span>
        <h2>A little more possibility, on the way.</h2>
        <p>
          {title === 'AI Study Assistant'
            ? 'This is a navigation preview only. No AI service is connected and no prompts or data are sent to an AI provider.'
            : `${title} has a home in your workspace. Its tools and workflows will be introduced in a future phase; no records can be created or changed here yet.`}
        </p>
        <Button asChild>
          <Link className="button primary" href="/dashboard">
            <ArrowLeft size={16} />
            Back to overview
          </Link>
        </Button>
      </div>
    </section>
  );
}
export function CoursePlaceholder({ courseId }: { courseId: string }) {
  const course = courses.find((item) => item.id === courseId);
  if (!course) return <DashboardNotFound />;
  return (
    <section className="module-page">
      <Button asChild variant="link">
        <Link className="text-action" href="/dashboard">
          <ArrowLeft size={14} />
          Back to overview
        </Link>
      </Button>
      <h1>{course.name}</h1>
      <div className="module-empty">
        <div className={`course-icon ${course.tone}`}>{course.initials}</div>
        <span className="badge neutral">ILLUSTRATIVE COURSE</span>
        <h2>Your next lesson belongs here.</h2>
        <p>
          Course content and topic tracking are planned for a future phase. The dashboard shows{' '}
          {course.completed} of {course.total} topics completed as sample data only. No learning
          progress is saved.
        </p>
        <Button asChild>
          <Link className="button primary" href="/courses">
            Explore course workspace
            <ArrowUpRight size={16} />
          </Link>
        </Button>
      </div>
    </section>
  );
}
export function DashboardNotFound() {
  return (
    <section className="module-page">
      <h1>Let’s get you back on track.</h1>
      <p>This page doesn’t exist in this preview.</p>
      <Button asChild>
        <Link className="button primary" href="/dashboard">
          <ArrowLeft size={16} />
          Back to overview
        </Link>
      </Button>
    </section>
  );
}
