import type { ReactNode } from 'react';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import Link from 'next/link';
import { activities } from '../../data/dashboard';
import { SectionHeading } from '../ui/primitives';
export function UpcomingActivities({ examinations }: { examinations?: ReactNode }) {
  return (
    <section className="panel upcoming-panel">
      <SectionHeading
        title="On your horizon"
        subtitle="A little structure for the days ahead."
        action={
          <Link className="text-action" href="/planner">
            View planner
            <ArrowUpRight size={14} />
          </Link>
        }
      />
      <div className="activities-list">
        {activities.map((activity) => (
          <article className="academic-activity" key={activity.id}>
            <div className={`date-block ${activity.tone}`}>
              <span>{activity.month}</span>
              <strong>{activity.day}</strong>
            </div>
            <div className="academic-activity-copy">
              <div className="activity-title">
                <h3>{activity.title}</h3>
                <span className={`badge ${activity.status === 'Due soon' ? 'orange' : 'neutral'}`}>
                  {activity.status === 'Due soon' && <span className="badge-dot" />}
                  {activity.status}
                </span>
              </div>
              <p>{activity.course}</p>
              <div className="activity-meta">
                <span>
                  <Clock3 size={12} />
                  {activity.time}
                </span>
                <span className="meta-dot">·</span>
                <span>{activity.type}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      {examinations}
      <div className="panel-bottom">
        <span className="live-dot" /> A clear plan makes space for great work.
      </div>
    </section>
  );
}
