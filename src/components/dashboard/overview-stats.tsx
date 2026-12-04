import { ArrowUpRight, BookOpen, CheckCheck, Clock3, ListTodo } from 'lucide-react';
import { activities, courses, overallProgress, weeklyTotal } from '../../data/dashboard';
export function OverviewStats() {
  const stats = [
    {
      label: 'Active Courses',
      value: String(courses.length).padStart(2, '0'),
      icon: BookOpen,
      tone: 'green',
      note: 'A world of things to learn',
      trend: '4 learning paths',
    },
    {
      label: 'Upcoming Tasks',
      value: String(activities.length).padStart(2, '0'),
      icon: ListTodo,
      tone: 'orange',
      note: 'A little planning goes a long way',
      trend: 'Over the next 7 days',
    },
    {
      label: 'Study Hours',
      value: String(weeklyTotal),
      suffix: 'hrs',
      icon: Clock3,
      tone: 'purple',
      note: 'Time invested in your future',
      trend: 'This sample week',
    },
    {
      label: 'Learning Progress',
      value: String(overallProgress),
      suffix: '%',
      icon: CheckCheck,
      tone: 'blue',
      note: 'Every bit of progress counts',
      trend: 'Across your courses',
    },
  ];
  return (
    <section className="stats-grid" aria-label="Illustrative overview statistics">
      {stats.map(({ label, value, suffix, icon: Icon, tone, note, trend }) => (
        <article className="stat-card" key={label}>
          <div className="stat-top">
            <span>{label}</span>
            <span className={`stat-icon ${tone}`}>
              <Icon size={18} />
            </span>
          </div>
          <div className="stat-value">
            {value}
            <span>{suffix}</span>
          </div>
          <p>{note}</p>
          <div className="stat-foot">
            <span className={`stat-trend ${tone}`}>
              <ArrowUpRight size={13} />
              {trend}
            </span>
          </div>
        </article>
      ))}
    </section>
  );
}
