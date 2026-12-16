import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatEventDateRange,
  formatKolkataDateHeading,
  getKolkataDateKey,
} from '../lib/format';

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

function makeDateKey(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export default function EventsCalendar({ events, lang }) {
  const todayKey = useMemo(() => getKolkataDateKey(new Date()), []);
  const initial = parseDateKey(todayKey);

  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const dayButtonRefs = useRef({});

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const event of events) {
      const key = getKolkataDateKey(event.starts_at);
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key).push(event);
    }
    return map;
  }, [events]);

  const monthLabel = useMemo(() => {
    const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const d = new Date(Date.UTC(viewYear, viewMonth, 1));
    return new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    }).format(d);
  }, [viewYear, viewMonth, lang]);

  const weekdayLabels = useMemo(() => {
    const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const fmt = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short' });
    // 2024-01-07 is a Sunday
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 7 + i))));
  }, [lang]);

  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();

  const calendarCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        day,
        dateKey: makeDateKey(viewYear, viewMonth, day),
      });
    }
    return cells;
  }, [firstWeekday, daysInMonth, viewYear, viewMonth]);

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    const t = parseDateKey(todayKey);
    setViewYear(t.year);
    setViewMonth(t.month);
    setSelectedDateKey(todayKey);
  }

  function handleDayKeyDown(e, day) {
    let nextDay = null;
    if (e.key === 'ArrowRight') nextDay = day + 1;
    else if (e.key === 'ArrowLeft') nextDay = day - 1;
    else if (e.key === 'ArrowDown') nextDay = day + 7;
    else if (e.key === 'ArrowUp') nextDay = day - 7;
    else if (e.key === 'Home') nextDay = 1;
    else if (e.key === 'End') nextDay = daysInMonth;

    if (nextDay === null) return;
    e.preventDefault();

    if (nextDay < 1) {
      goPrevMonth();
      return;
    }
    if (nextDay > daysInMonth) {
      goNextMonth();
      return;
    }

    const nextKey = makeDateKey(viewYear, viewMonth, nextDay);
    setSelectedDateKey(nextKey);
    dayButtonRefs.current[nextKey]?.focus();
  }

  const selectedEvents = eventsByDate.get(selectedDateKey) ?? [];

  return (
    <section className="calendar-section" aria-label={lang === 'hi' ? 'इवेंट कैलेंडर' : 'Events calendar'}>
      <div className="calendar-card">
        <div className="calendar-toolbar">
          <h2 className="calendar-month-title">{monthLabel}</h2>
          <div className="calendar-nav">
            <button
              type="button"
              className="nav-btn"
              onClick={goPrevMonth}
              aria-label={lang === 'hi' ? 'पिछला महीना' : 'Previous month'}
            >
              {lang === 'hi' ? '‹ पिछला' : '‹ Prev'}
            </button>
            <button type="button" className="nav-btn" onClick={goToday}>
              {lang === 'hi' ? 'आज' : 'Today'}
            </button>
            <button
              type="button"
              className="nav-btn"
              onClick={goNextMonth}
              aria-label={lang === 'hi' ? 'अगला महीना' : 'Next month'}
            >
              {lang === 'hi' ? 'अगला ›' : 'Next ›'}
            </button>
          </div>
        </div>

        <div className="calendar-grid" role="grid" aria-label={monthLabel}>
          {weekdayLabels.map((label) => (
            <div key={label} className="calendar-weekday" role="columnheader">
              {label}
            </div>
          ))}

          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="calendar-cell empty" aria-hidden="true" />;
            }

            const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const count = dayEvents.length;

            const ariaLabel =
              lang === 'hi'
                ? `${formatKolkataDateHeading(cell.dateKey, lang)}, ${count} इवेंट`
                : `${formatKolkataDateHeading(cell.dateKey, lang)}, ${count} ${count === 1 ? 'event' : 'events'}`;

            return (
              <button
                key={cell.dateKey}
                ref={(el) => {
                  dayButtonRefs.current[cell.dateKey] = el;
                }}
                type="button"
                className={`calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${count > 0 ? 'has-events' : ''}`}
                aria-pressed={isSelected}
                aria-label={ariaLabel}
                onClick={() => setSelectedDateKey(cell.dateKey)}
                onKeyDown={(e) => handleDayKeyDown(e, cell.day)}
              >
                <span className="calendar-day-num">{cell.day}</span>
                {count > 0 && (
                  <span className="calendar-event-dot" aria-hidden="true">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="calendar-selected-panel">
        <h2 className="selected-date-heading">
          {formatKolkataDateHeading(selectedDateKey, lang)}
        </h2>

        {selectedEvents.length === 0 ? (
          <div className="state-box">
            {lang === 'hi'
              ? 'इस तारीख को कोई इवेंट निर्धारित नहीं है।'
              : 'No events scheduled on this date.'}
          </div>
        ) : (
          <div className="events-grid">
            {selectedEvents.map((event) => (
              <Link key={event.id} to={`/events/${event.slug}`} className="event-card">
                <div>
                  <div className="badge-row">
                    <span className="badge">{event.category}</span>
                    {event.is_outdoor && (
                      <span className="badge outdoor">
                        {lang === 'hi' ? 'आउटडोर' : 'Outdoor'}
                      </span>
                    )}
                  </div>
                  <h3 className="event-title">
                    {lang === 'hi' ? event.title_hi : event.title_en}
                  </h3>
                  <p className="event-meta">{event.club_name}</p>
                  <p className="event-meta">{event.venue}</p>
                  <p className="event-meta">
                    {formatEventDateRange(event.starts_at, event.ends_at, lang)}
                  </p>
                </div>
                <div className="card-footer">
                  <span>
                    {lang === 'hi' ? `क्षमता: ${event.capacity}` : `Capacity: ${event.capacity}`}
                  </span>
                  <span>{lang === 'hi' ? 'विवरण देखें →' : 'View details →'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
