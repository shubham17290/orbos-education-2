import { toHours } from '../lib/dates';

export interface BarDatum {
  key: string;
  label: string;
  /** Long label for the accessible table (e.g. full date). */
  description?: string;
  planned: number;
  completed: number;
  highlight?: boolean;
}

function niceMax(minutes: number): number {
  const hours = Math.max(1, Math.ceil(minutes / 60));
  if (hours <= 4) return 4 * 60;
  if (hours <= 6) return 6 * 60;
  if (hours <= 8) return 8 * 60;
  return Math.ceil(hours / 4) * 4 * 60;
}

/**
 * Planned-vs-completed grouped bar chart (values in minutes, labelled in
 * hours). Pure CSS, like the Phase 01 dashboard chart. The bars are hidden
 * from assistive tech and the same numbers are exposed as a table.
 */
export function BarChart({
  data,
  caption,
  showPlanned = true,
}: {
  data: BarDatum[];
  caption: string;
  showPlanned?: boolean;
}) {
  const max = niceMax(
    Math.max(0, ...data.map((d) => Math.max(showPlanned ? d.planned : 0, d.completed))),
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(max * ratio));
  return (
    <figure className="pl-chart">
      <div className="pl-chart-body" aria-hidden="true">
        <div className="pl-chart-axis">
          {ticks.map((tick) => (
            <span key={tick}>{toHours(tick)}h</span>
          ))}
        </div>
        <div className="pl-chart-plot">
          <div className="pl-chart-grid">
            {ticks.map((tick) => (
              <span key={tick} />
            ))}
          </div>
          <div
            className="pl-chart-columns"
            style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
          >
            {data.map((datum) => (
              <div className="pl-chart-column" key={datum.key}>
                <div className="pl-chart-bars">
                  {showPlanned && (
                    <span
                      className="pl-bar pl-bar-planned"
                      style={{ height: `${(datum.planned / max) * 100}%` }}
                      title={`${datum.label}: ${toHours(datum.planned)} h planned`}
                    />
                  )}
                  <span
                    className="pl-bar pl-bar-completed"
                    style={{ height: `${(datum.completed / max) * 100}%` }}
                    title={`${datum.label}: ${toHours(datum.completed)} h completed`}
                  />
                </div>
                <span
                  className={datum.highlight ? 'pl-chart-label is-highlight' : 'pl-chart-label'}
                >
                  {datum.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="pl-chart-legend">
        {showPlanned && (
          <span>
            <i className="pl-swatch-planned" aria-hidden="true" /> Planned
          </span>
        )}
        <span>
          <i className="pl-swatch-completed" aria-hidden="true" /> Completed
        </span>
      </figcaption>
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              {showPlanned && <th scope="col">Planned hours</th>}
              <th scope="col">Completed hours</th>
            </tr>
          </thead>
          <tbody>
            {data.map((datum) => (
              <tr key={datum.key}>
                <th scope="row">{datum.description ?? datum.label}</th>
                {showPlanned && <td>{toHours(datum.planned)}</td>}
                <td>{toHours(datum.completed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
