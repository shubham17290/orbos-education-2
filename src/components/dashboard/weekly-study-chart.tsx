import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { demoPeriod, studyWeek, weeklyTotal } from '../../data/dashboard';
import { SectionHeading, type FeatureNotice } from '../ui/primitives';
export function WeeklyStudyChart({ onNotice }: { onNotice: (notice: FeatureNotice) => void }) {
  const showPeriodNotice = () =>
    onNotice({
      title: 'Your study history, over time',
      description:
        'Only one illustrative week is available in this preview. Week-by-week study history will be available when session tracking is implemented.',
    });
  return (
    <section className="panel study-panel">
      <SectionHeading
        title="Your week in focus"
        subtitle="Making time for what matters."
        action={<span className="badge neutral">Weekly</span>}
      />
      <div className="chart-summary">
        <div>
          <strong>
            {weeklyTotal}
            <span> hrs</span>
          </strong>
          <p>Total study time</p>
        </div>
        <span className="chart-insight">
          <TrendingUp size={14} />
          One hour at a time
        </span>
      </div>
      <div
        className="study-chart"
        role="img"
        aria-label={`Illustrative study hours for ${demoPeriod}. ${studyWeek.map((day) => `${day.day}: ${day.hours} hours`).join(', ')}. Total: ${weeklyTotal} hours.`}
      >
        <div className="chart-y-axis" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{n}h</span>
          ))}
        </div>
        <div className="chart-plot">
          <div className="chart-gridlines" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((n) => (
              <span key={n} />
            ))}
          </div>
          <div className="chart-bars" aria-hidden="true">
            {studyWeek.map((day) => (
              <div className="chart-column" key={day.day}>
                <div
                  className={`bar ${day.day === 'Thu' ? 'highlight' : ''}`}
                  style={{ height: `${(day.hours / 4) * 100}%` }}
                >
                  <span className="bar-value">{day.hours}h</span>
                </div>
                <span className={`chart-day ${day.day === 'Thu' ? 'highlight' : ''}`}>
                  {day.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-footer">
        <span>
          <i /> Study hours
        </span>
        <div>
          <button className="icon-button" aria-label="Previous week" onClick={showPeriodNotice}>
            <ChevronLeft size={14} />
          </button>
          <span>{demoPeriod}</span>
          <button className="icon-button" aria-label="Next week" onClick={showPeriodNotice}>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
