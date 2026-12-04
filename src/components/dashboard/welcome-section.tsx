import { useSyncExternalStore } from 'react';
import { ArrowUpRight, CalendarDays, Plus } from 'lucide-react';
import type { FeatureNotice } from '../ui/primitives';

const subscribeToDate = () => () => {};
const currentLocalDate = () => new Date().toLocaleDateString('en-CA');

export function WelcomeSection({ onNotice }: { onNotice: (notice: FeatureNotice) => void }) {
  const isoDate = useSyncExternalStore(subscribeToDate, currentLocalDate, () => null);
  const date = isoDate
    ? new Intl.DateTimeFormat('en', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(`${isoDate}T12:00:00`))
    : 'Your learning, one day at a time';
  return (
    <section className="welcome-section">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR LEARNING, IN FOCUS</div>
          <h1>
            A good day to grow, Alex <span className="greeting-spark">✳</span>
          </h1>
          <p>Big ambitions start with a little progress. Let’s make some today.</p>
        </div>
        <div className="current-date">
          <CalendarDays size={15} />
          <time dateTime={isoDate ?? undefined}>{date}</time>
        </div>
      </div>
      <div className="welcome-banner">
        <div className="welcome-copy">
          <span className="banner-eyebrow">
            <span /> A LITTLE EVERY DAY GOES A LONG WAY
          </span>
          <h2>
            Your next breakthrough
            <br />
            starts with showing up.
          </h2>
          <p>A focused hour. A new concept. One step closer to your goals.</p>
          <button
            className="banner-link"
            onClick={() =>
              onNotice({
                title: 'Make time for your next step',
                description:
                  'Study session planning is coming in a future phase. You will be able to choose a course, set a focus, and reserve time for learning.',
              })
            }
          >
            Let’s plan your day <ArrowUpRight size={16} />
          </button>
        </div>
        <LearningIllustration />
      </div>
      <div className="quick-actions">
        <span>Make your next move</span>
        <button
          className="button secondary"
          onClick={() =>
            onNotice({
              title: 'Add a course',
              description:
                'Course creation is planned for a future phase. You will be able to organize subjects, topics, and learning goals in your own course workspace.',
            })
          }
        >
          <Plus size={15} />
          Add Course
        </button>
        <button
          className="button secondary"
          onClick={() =>
            onNotice({
              title: 'Plan a study session',
              description:
                'Study scheduling is planned for a future phase. You will be able to select a subject, date, and duration. Nothing is scheduled in this preview.',
            })
          }
        >
          <CalendarDays size={15} />
          Plan Study Session
        </button>
        <button
          className="button secondary"
          onClick={() =>
            onNotice({
              title: 'Add an assignment',
              description:
                'Assignment management is planned for a future phase. You will be able to add tasks, attach them to a course, and track deadlines.',
            })
          }
        >
          <Plus size={15} />
          Add Assignment
        </button>
      </div>
    </section>
  );
}
function LearningIllustration() {
  return (
    <svg className="learning-illustration" viewBox="0 0 400 220" fill="none" aria-hidden="true">
      <circle cx="244" cy="110" r="99" fill="#e0e9d8" />
      <circle cx="244" cy="110" r="80" stroke="#cfddc5" strokeDasharray="3 6" />
      <path d="M79 190H355" stroke="#bccbb3" />
      <ellipse cx="228" cy="188" rx="121" ry="8" fill="#d4dfca" />
      <path d="M111 163L255 149L309 169L163 185Z" fill="#638b6b" />
      <path d="M111 163V176L163 197V185Z" fill="#3a654e" />
      <path d="M163 185L309 169V182L163 197Z" fill="#f8f5e9" />
      <path d="M173 188L300 174M173 192L300 178" stroke="#d2d5c5" />
      <path d="M134 140L265 129L314 148L180 163Z" fill="#e6bd7d" />
      <path d="M134 140V151L180 171V163Z" fill="#be915a" />
      <path d="M180 163L314 148V157L180 171Z" fill="#fffdf3" />
      <path d="M121 114L254 101L301 123L166 139Z" fill="#7e97a1" />
      <path d="M121 114V127L166 147V139Z" fill="#536f7d" />
      <path d="M166 139L301 123V136L166 147Z" fill="#f9f8ef" />
      <path d="M179 141L290 128M179 144L290 132" stroke="#d2d5c5" />
      <path d="M168 61L212 39L276 68L233 89Z" fill="#315740" />
      <path d="M182 70V91Q213 116 247 93V81L233 89Z" fill="#4f7959" />
      <path d="M212 39L276 68L233 89L168 61Z" stroke="#6d8e68" strokeWidth="2" />
      <path d="M223 65L260 83V109" stroke="#e6bd7d" strokeWidth="2" />
      <circle cx="260" cy="112" r="4" fill="#e6bd7d" />
      <path
        d="M324 155V110M324 136Q305 136 306 119Q324 118 324 136M324 125Q343 122 341 106Q326 107 324 125M324 115Q310 110 314 97Q328 102 324 115"
        stroke="#638b6b"
        strokeWidth="3"
        fill="#91ac84"
      />
      <path d="M309 151H339L334 177H314Z" fill="#bdcdb1" />
      <path d="M98 78L101 87L110 90L101 93L98 102L95 93L86 90L95 87Z" fill="#839b69" />
      <path d="M301 41L303 47L309 49L303 51L301 57L299 51L293 49L299 47Z" fill="#d5af70" />
      <circle cx="129" cy="52" r="3" fill="#b2c2a3" />
      <circle cx="345" cy="82" r="3" fill="#b2c2a3" />
      <path d="M80 142L84 146M84 142L80 146" stroke="#a8ba98" strokeWidth="2" />
    </svg>
  );
}
