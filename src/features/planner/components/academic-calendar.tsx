'use client';

import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCalendarSources } from '@/components/calendar/calendar-sources';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/features/courses';
import type { Id } from '@/types';
import { CALENDAR_ITEM_TYPES, CALENDAR_TYPE_LABELS, UPCOMING_DAYS } from '../constants';
import { calendarItems, itemsOn, sourceCalendarItems } from '../lib/calendar';
import {
  addDays,
  addMonths,
  formatDate,
  formatLongDate,
  formatMonthYear,
  formatTime,
  formatTimeRange,
  formatWeekRange,
  isSameMonth,
  minutesToTime,
  monthGrid,
  relativeDay,
  timeToMinutes,
  weekDates,
  weekdayName,
} from '../lib/dates';
import { layoutLanes } from '../lib/sessions';
import type { CalendarItem, CalendarItemType, EventStatus, SessionStatus } from '../types';
import { usePlanner } from '../state/planner-context';
import { PlannerPage } from './planner-page';
import { PanelHeading, SessionStatusBadge, EventStatusBadge, TypeBadge } from './planner-ui';

type View = 'month' | 'week' | 'day';
const VIEWS: Array<{ value: View; label: string }> = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
];

export function AcademicCalendar({ workOnly = false }: { workOnly?: boolean } = {}) {
  return (
    <PlannerPage
      id="planner-calendar-heading"
      eyebrow="STUDY PLANNER / CALENDAR"
      title={workOnly ? 'Work Deadline Calendar' : 'Academic Calendar'}
      subtitle="Study sessions, examinations, deadlines and revision in one place."
      actions={workOnly ? undefined : <CalendarActions />}
    >
      <CalendarContent workOnly={workOnly} />
    </PlannerPage>
  );
}

function CalendarActions() {
  const { openDialog, ready } = usePlanner();
  return (
    <>
      <button
        type="button"
        className="button secondary"
        disabled={!ready}
        onClick={() => openDialog({ kind: 'session-form' })}
      >
        <Plus size={15} aria-hidden="true" /> Add Study Session
      </button>
      <button
        type="button"
        className="button primary"
        disabled={!ready}
        onClick={() => openDialog({ kind: 'event-form' })}
      >
        <CalendarPlus size={15} aria-hidden="true" /> Add Academic Event
      </button>
    </>
  );
}

function useOpenItem() {
  const { openDialog } = usePlanner();
  const router = useRouter();
  return (item: CalendarItem) =>
    item.sourceHref
      ? router.push(item.sourceHref)
      : openDialog(
          item.kind === 'session'
            ? { kind: 'session-details', sessionId: item.id }
            : { kind: 'event-details', eventId: item.id },
        );
}

function itemTimeLabel(item: CalendarItem): string {
  if (item.allDay || !item.startTime) return 'All day';
  return formatTimeRange(item.startTime, item.endTime);
}

function itemAriaLabel(item: CalendarItem): string {
  return `${item.title}, ${CALENDAR_TYPE_LABELS[item.type]}, ${itemTimeLabel(item)}`;
}

function CalendarContent({ workOnly }: { workOnly: boolean }) {
  const { items: sourceItems } = useCalendarSources();
  const { state, today, openDialog } = usePlanner();
  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState(today);
  const [hidden, setHidden] = useState<ReadonlySet<CalendarItemType>>(new Set());
  const visibleTypes = new Set(CALENDAR_ITEM_TYPES.filter((type) => !hidden.has(type)));

  const range = (() => {
    if (view === 'month') {
      const grid = monthGrid(cursor);
      return { from: grid[0]![0]!, to: grid[5]![6]! };
    }
    if (view === 'week') {
      const days = weekDates(cursor);
      return { from: days[0]!, to: days[6]! };
    }
    return { from: cursor, to: cursor };
  })();
  const external = sourceCalendarItems(sourceItems, range.from, range.to);
  const allInRange = [...(workOnly ? [] : calendarItems(state, range.from, range.to)), ...external];
  const items = allInRange.filter((item) => visibleTypes.has(item.type));

  const step = (direction: -1 | 1) => {
    const next =
      view === 'month'
        ? addMonths(cursor, direction)
        : addDays(cursor, view === 'week' ? 7 * direction : direction);
    setCursor(next);
    setSelected(
      view === 'month' ? (isSameMonth(next, today) ? today : next.slice(0, 8) + '01') : next,
    );
  };
  const goToday = () => {
    setCursor(today);
    setSelected(today);
  };
  const openDay = (date: string) => {
    setCursor(date);
    setSelected(date);
    setView('day');
  };
  const title =
    view === 'month'
      ? formatMonthYear(cursor)
      : view === 'week'
        ? formatWeekRange(cursor)
        : formatLongDate(cursor);

  const toggleType = (type: CalendarItemType) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });

  return (
    <>
      <div className="panel pl-calendar-toolbar">
        <div className="pl-calendar-nav">
          <button
            type="button"
            className="icon-button"
            aria-label={`Previous ${view}`}
            onClick={() => step(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="button secondary cm-compact-button" onClick={goToday}>
            Today
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Next ${view}`}
            onClick={() => step(1)}
          >
            <ChevronRight size={16} />
          </button>
          <h2 className="pl-calendar-title" aria-live="polite">
            {title}
          </h2>
        </div>
        <div className="pl-segmented" role="group" aria-label="Calendar view">
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={view === option.value}
              onClick={() => {
                setView(option.value);
                setCursor(selected);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cm-chip-row pl-type-filters" role="group" aria-label="Show event types">
        {CALENDAR_ITEM_TYPES.map((type) => {
          const count = allInRange.filter((item) => item.type === type).length;
          return (
            <button
              key={type}
              type="button"
              className={`cm-chip pl-filter-chip pl-type-${type}`}
              aria-pressed={!hidden.has(type)}
              onClick={() => toggleType(type)}
            >
              <span className="pl-type-dot" aria-hidden="true" />
              {CALENDAR_TYPE_LABELS[type]}
              <span className="cm-chip-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="pl-calendar-layout">
        <div className="pl-calendar-main">
          {view === 'month' && (
            <MonthView
              cursor={cursor}
              items={items}
              selected={selected}
              onSelect={setSelected}
              onOpenDay={openDay}
            />
          )}
          {view === 'week' && (
            <WeekView cursor={cursor} items={items} onOpenDay={openDay} readOnly={workOnly} />
          )}
          {view === 'day' && <DayView date={cursor} items={items} readOnly={workOnly} />}
          {view === 'month' && (
            <SelectedDay
              readOnly={workOnly}
              date={selected}
              items={itemsOn(items, selected)}
              onOpenDay={() => openDay(selected)}
              onAdd={() => openDialog({ kind: 'session-form', defaults: { date: selected } })}
            />
          )}
        </div>
        <UpcomingList visibleTypes={visibleTypes} workOnly={workOnly} />
      </div>
    </>
  );
}

// -------------------------------------------------------------- month

function MonthView({
  cursor,
  items,
  selected,
  onSelect,
  onOpenDay,
}: {
  cursor: string;
  items: CalendarItem[];
  selected: string;
  onSelect: (date: string) => void;
  onOpenDay: (date: string) => void;
}) {
  const { today } = usePlanner();
  const openItem = useOpenItem();
  const grid = monthGrid(cursor);
  return (
    <div className="panel pl-month" role="group" aria-label={`Month of ${formatMonthYear(cursor)}`}>
      <div className="pl-month-head" aria-hidden="true">
        {grid[0]!.map((date) => (
          <span key={date}>{weekdayName(date, true)}</span>
        ))}
      </div>
      {grid.map((week) => (
        <div className="pl-month-row" key={week[0]}>
          {week.map((date) => {
            const dayItems = itemsOn(items, date);
            const outside = !isSameMonth(date, cursor);
            const classes = [
              'pl-month-cell',
              outside && 'is-outside',
              date === today && 'is-today',
              date === selected && 'is-selected',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <div className={classes} key={date}>
                <button
                  type="button"
                  className="pl-day-number"
                  aria-label={`${formatLongDate(date)}${date === today ? ', today' : ''}, ${dayItems.length} item${dayItems.length === 1 ? '' : 's'}`}
                  aria-current={date === today ? 'date' : undefined}
                  aria-pressed={date === selected}
                  onClick={() => onSelect(date)}
                  onDoubleClick={() => onOpenDay(date)}
                >
                  {Number(date.slice(8))}
                </button>
                <ul className="pl-month-items">
                  {dayItems.slice(0, 3).map((item) => (
                    <li key={`${item.kind}-${item.id}`}>
                      <button
                        type="button"
                        className={`pl-chip-item pl-type-${item.type} is-${item.status}`}
                        aria-label={itemAriaLabel(item)}
                        onClick={() => openItem(item)}
                      >
                        {!item.allDay && item.startTime && (
                          <span className="pl-chip-time">
                            {formatTime(item.startTime).replace(':00', '')}
                          </span>
                        )}
                        <span className="pl-chip-title">{item.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {dayItems.length > 3 && (
                  <button type="button" className="pl-more" onClick={() => onOpenDay(date)}>
                    +{dayItems.length - 3} more
                  </button>
                )}
                {dayItems.length > 0 && (
                  <span className="pl-dots" aria-hidden="true">
                    {dayItems.slice(0, 4).map((item) => (
                      <i key={`${item.kind}-${item.id}`} className={`pl-type-${item.type}`} />
                    ))}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ItemRow({ item }: { item: CalendarItem }) {
  const openItem = useOpenItem();
  return (
    <li className={`pl-item-row pl-type-${item.type} is-${item.status}`}>
      <span className="pl-item-bar" aria-hidden="true" />
      <div className="pl-item-body">
        <button
          type="button"
          className="pl-link-button pl-item-title"
          onClick={() => openItem(item)}
        >
          {item.title}
        </button>
        <p>
          <span>{itemTimeLabel(item)}</span>
          <TypeBadge type={item.type} />
          {item.kind === 'session'
            ? item.status !== 'planned' && (
                <SessionStatusBadge status={item.status as SessionStatus} />
              )
            : item.status !== 'scheduled' && (
                <EventStatusBadge status={item.status as EventStatus} />
              )}
        </p>
      </div>
    </li>
  );
}

function SelectedDay({
  date,
  items,
  onOpenDay,
  onAdd,
  readOnly = false,
}: {
  date: string;
  items: CalendarItem[];
  onOpenDay: () => void;
  onAdd: () => void;
  readOnly?: boolean;
}) {
  const { today, openDialog } = usePlanner();
  return (
    <section className="panel pl-panel pl-selected-day" aria-labelledby="pl-selected-day-heading">
      <PanelHeading
        id="pl-selected-day-heading"
        title={formatLongDate(date)}
        subtitle={`${relativeDay(date, today)} · ${items.length} item${items.length === 1 ? '' : 's'}`}
        action={
          <div className="pl-actions">
            <button
              type="button"
              className="button secondary cm-compact-button"
              onClick={onOpenDay}
            >
              Day view
            </button>
            {!readOnly && (
              <>
                <button
                  type="button"
                  className="button secondary cm-compact-button"
                  onClick={onAdd}
                >
                  <Plus size={13} aria-hidden="true" /> Session
                </button>
                <button
                  type="button"
                  className="button secondary cm-compact-button"
                  onClick={() => openDialog({ kind: 'event-form', date })}
                >
                  <Plus size={13} aria-hidden="true" /> Event
                </button>
              </>
            )}
          </div>
        }
      />
      {items.length === 0 ? (
        <p className="cm-muted">Nothing scheduled on this date.</p>
      ) : (
        <ul className="pl-item-list">
          {items.map((item) => (
            <ItemRow key={`${item.kind}-${item.id}`} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}

// --------------------------------------------------------------- week

function WeekView({
  cursor,
  items,
  onOpenDay,
  readOnly = false,
}: {
  cursor: string;
  items: CalendarItem[];
  onOpenDay: (date: string) => void;
  readOnly?: boolean;
}) {
  const { today, openDialog } = usePlanner();
  return (
    <div className="pl-week">
      {weekDates(cursor).map((date) => {
        const dayItems = itemsOn(items, date);
        return (
          <section
            key={date}
            className={date === today ? 'panel pl-week-day is-today' : 'panel pl-week-day'}
            aria-label={formatLongDate(date)}
          >
            <header>
              <button
                type="button"
                className="pl-link-button pl-week-date"
                onClick={() => onOpenDay(date)}
              >
                <span>{weekdayName(date, true)}</span>
                <strong>{Number(date.slice(8))}</strong>
              </button>
              {!readOnly && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Add study session on ${formatLongDate(date)}`}
                  onClick={() => openDialog({ kind: 'session-form', defaults: { date } })}
                >
                  <Plus size={14} />
                </button>
              )}
            </header>
            {dayItems.length === 0 ? (
              <p className="pl-week-empty">Free</p>
            ) : (
              <ul className="pl-item-list">
                {dayItems.map((item) => (
                  <ItemRow key={`${item.kind}-${item.id}`} item={item} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- day

const HOUR_HEIGHT = 52;

function DayView({
  date,
  items,
  readOnly = false,
}: {
  date: string;
  items: CalendarItem[];
  readOnly?: boolean;
}) {
  const { openDialog } = usePlanner();
  const openItem = useOpenItem();
  const dayItems = itemsOn(items, date);
  const allDay = dayItems.filter((item) => item.allDay || !item.startTime);
  const timed = dayItems
    .filter((item) => !item.allDay && item.startTime)
    .map((item) => ({
      item,
      id: `${item.kind}-${item.id}` as Id,
      startTime: item.startTime!,
      endTime:
        item.endTime && timeToMinutes(item.endTime) > timeToMinutes(item.startTime!)
          ? item.endTime
          : minutesToTime(timeToMinutes(item.startTime!) + 60),
    }));
  const earliest = Math.min(
    7,
    ...timed.map((entry) => Math.floor(timeToMinutes(entry.startTime) / 60)),
  );
  const latest = Math.max(
    22,
    ...timed.map((entry) => Math.ceil(timeToMinutes(entry.endTime) / 60)),
  );
  const hours = Array.from({ length: latest - earliest }, (_, index) => earliest + index);
  const lanes = layoutLanes(timed);

  return (
    <div className="panel pl-day">
      {allDay.length > 0 && (
        <ul className="pl-item-list pl-day-allday" aria-label="All-day items">
          {allDay.map((item) => (
            <ItemRow key={`${item.kind}-${item.id}`} item={item} />
          ))}
        </ul>
      )}
      {dayItems.length === 0 && (
        <EmptyState
          compact
          icon={CalendarDays}
          title="Nothing scheduled"
          description={
            readOnly
              ? 'No work deadline recorded on this day. Edit original work to change its deadline.'
              : 'This day is free. Add a study session or an academic event.'
          }
          action={
            !readOnly && (
              <button
                type="button"
                className="button secondary"
                onClick={() => openDialog({ kind: 'session-form', defaults: { date } })}
              >
                <Plus size={14} aria-hidden="true" /> Add study session
              </button>
            )
          }
        />
      )}
      <div className="pl-timeline" style={{ height: hours.length * HOUR_HEIGHT }}>
        {hours.map((hour, index) => (
          <div
            className="pl-hour"
            key={hour}
            style={{ top: index * HOUR_HEIGHT }}
            aria-hidden="true"
          >
            <span>{formatTime(minutesToTime(hour * 60)).replace(':00', '')}</span>
          </div>
        ))}
        <ol className="pl-timeline-items" aria-label="Timed items">
          {timed.map((entry) => {
            const start = timeToMinutes(entry.startTime) - earliest * 60;
            const length = timeToMinutes(entry.endTime) - timeToMinutes(entry.startTime);
            const lane = lanes.get(entry.id) ?? { lane: 0, lanes: 1 };
            return (
              <li
                key={entry.id}
                style={{
                  top: (start / 60) * HOUR_HEIGHT,
                  height: Math.max(26, (length / 60) * HOUR_HEIGHT - 3),
                  left: `calc(${(lane.lane / lane.lanes) * 100}% + 2px)`,
                  width: `calc(${100 / lane.lanes}% - 4px)`,
                }}
              >
                <button
                  type="button"
                  className={`pl-block pl-type-${entry.item.type} is-${entry.item.status}`}
                  aria-label={itemAriaLabel(entry.item)}
                  onClick={() => openItem(entry.item)}
                >
                  <strong>{entry.item.title}</strong>
                  <span>
                    {formatTimeRange(entry.startTime, entry.item.endTime ? entry.endTime : null)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

// ----------------------------------------------------------- upcoming

function UpcomingList({
  visibleTypes,
  workOnly,
}: {
  visibleTypes: ReadonlySet<CalendarItemType>;
  workOnly: boolean;
}) {
  const { items: sources } = useCalendarSources();
  const { state, today } = usePlanner();
  const horizon = addDays(today, UPCOMING_DAYS);
  const upcoming = [
    ...(workOnly ? [] : calendarItems(state, today, horizon, visibleTypes)),
    ...sourceCalendarItems(sources, today, horizon).filter((item) => visibleTypes.has(item.type)),
  ]
    .filter(
      (item) =>
        item.status === 'planned' || item.status === 'in-progress' || item.status === 'scheduled',
    )
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        (a.startTime ?? '').localeCompare(b.startTime ?? ''),
    )
    .slice(0, 10);
  return (
    <aside className="panel pl-panel pl-upcoming" aria-labelledby="pl-calendar-upcoming-heading">
      <PanelHeading
        id="pl-calendar-upcoming-heading"
        title="Upcoming"
        subtitle={`Next ${UPCOMING_DAYS} days`}
      />
      {upcoming.length === 0 ? (
        <p className="cm-muted">Nothing upcoming for the selected types.</p>
      ) : (
        <ul className="pl-item-list pl-upcoming-days">
          {[
            ...new Set(upcoming.map((item) => (item.startDate < today ? today : item.startDate))),
          ].map((date) => (
            <li key={date} className="pl-upcoming-group">
              <span className="pl-upcoming-date">
                {relativeDay(date, today)} · {formatDate(date, { year: false })}
              </span>
              <ul className="pl-item-list">
                {upcoming
                  .filter((item) => (item.startDate < today ? today : item.startDate) === date)
                  .map((item) => (
                    <ItemRow key={`${item.kind}-${item.id}`} item={item} />
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** Reuses the same month/week/day calendar for projected work deadlines. */
export function WorkDeadlineCalendar() {
  const { ready } = usePlanner();
  return (
    <div className="pl-page">
      {ready ? <CalendarContent workOnly /> : <p>Opening deadline calendar…</p>}
    </div>
  );
}
