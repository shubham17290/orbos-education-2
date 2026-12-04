import { Info } from 'lucide-react';
import { academicProgress } from '../../data/dashboard';
import { ProgressBar, SectionHeading } from '../ui/primitives';
export function AcademicProgress() {
  return (
    <section className="panel academic-panel">
      <SectionHeading
        title="The bigger picture"
        subtitle="A balanced view of your learning journey."
        action={
          <span className="subtle-icon" title="Illustrative progress, not actual academic results">
            <Info size={16} />
          </span>
        }
      />
      <div className="academic-progress-list">
        {academicProgress.map((item) => (
          <div className="academic-progress-item" key={item.label}>
            <div>
              <span>
                <i className={`legend-dot ${item.tone}`} />
                {item.label}
              </span>
              <strong>{item.value}%</strong>
            </div>
            <ProgressBar value={item.value} label={item.label} tone={item.tone} />
          </div>
        ))}
      </div>
      <div className="academic-note">
        <span>✧</span>
        <p>
          Progress isn’t always a straight line.
          <br />
          <strong>Keep going. You’re building something.</strong>
        </p>
      </div>
    </section>
  );
}
