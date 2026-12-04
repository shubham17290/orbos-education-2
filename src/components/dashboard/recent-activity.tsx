import { BookOpen, Check, ClipboardList, Clock3, GraduationCap } from 'lucide-react';
import { recentActivity } from '../../data/dashboard';
import { SectionHeading, TextAction, type FeatureNotice } from '../ui/primitives';
const icons = { check: Check, clock: Clock3, book: BookOpen, assignment: ClipboardList };
export function RecentActivity({
  onNotice,
  preparationActivity,
}: {
  onNotice: (notice: FeatureNotice) => void;
  preparationActivity?: string;
}) {
  return (
    <section className="panel recent-panel">
      <SectionHeading
        title="Little wins, lately"
        subtitle="Every step is part of your story."
        action={
          <TextAction
            onClick={() =>
              onNotice({
                title: 'Your learning story',
                description:
                  'The dashboard shows four illustrative events, not actual account activity. A full activity history is planned for a future phase.',
              })
            }
          >
            View all
          </TextAction>
        }
      />
      <ol className="timeline">
        {preparationActivity && (
          <li>
            <span className="timeline-icon purple">
              <GraduationCap size={15} />
            </span>
            <div>
              <h3>Examination preparation updated</h3>
              <p>{preparationActivity}</p>
            </div>
            <span className="activity-time">This session</span>
          </li>
        )}
        {recentActivity.map((activity) => {
          const Icon = icons[activity.icon as keyof typeof icons];
          return (
            <li key={activity.id}>
              <span className={`timeline-icon ${activity.tone}`}>
                <Icon size={15} />
              </span>
              <div>
                <h3>{activity.title}</h3>
                <p>{activity.detail}</p>
              </div>
              <span className="activity-time">{activity.time}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
