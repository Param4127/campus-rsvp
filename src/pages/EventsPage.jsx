import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  formatEventDateRange,
  formatKolkataShortDate,
  getKolkataDateKey,
} from '../lib/format';
import EventsCalendar from '../components/EventsCalendar';

export default function EventsPage({ lang }) {
  const [events, setEvents] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDate, setSelectedDate] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          setError(
            lang === 'hi'
              ? 'Supabase कॉन्फ़िगर नहीं है। कृपया .env.example से .env.local बनाएँ।'
              : 'Supabase is not configured yet. Copy .env.example to .env.local and add your project URL and publishable key.'
          );
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');

      const { data, error: queryError } = await supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .order('starts_at', { ascending: true });

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
        setEvents([]);
      } else {
        setEvents(data ?? []);
      }
      setLoading(false);
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, [lang]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.category).filter(Boolean)));
    return ['All', ...unique];
  }, [events]);

  const dateKeys = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => getKolkataDateKey(e.starts_at))));
    return ['All', ...unique];
  }, [events]);

  const festivalDateRange = useMemo(() => {
    if (dateKeys.length <= 1) {
      return lang === 'hi' ? 'आगामी तिथियाँ' : 'Upcoming dates';
    }
    const first = formatKolkataShortDate(dateKeys[1], lang);
    const last = formatKolkataShortDate(dateKeys[dateKeys.length - 1], lang);
    return first === last ? first : `${first} – ${last}`;
  }, [dateKeys, lang]);

  const featuredEvent = useMemo(() => {
    return events.find((e) => e.is_outdoor) ?? events[0] ?? null;
  }, [events]);

  const normalizedQuery = useMemo(() => {
    return searchQuery.trim().replace(/\s+/g, ' ').toLowerCase();
  }, [searchQuery]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
      const matchesDate =
        selectedDate === 'All' || getKolkataDateKey(e.starts_at) === selectedDate;

      if (!matchesCategory || !matchesDate) return false;
      if (!normalizedQuery) return true;

      const haystack = [e.title_en, e.title_hi, e.club_name, e.venue]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [events, selectedCategory, selectedDate, normalizedQuery]);

  function handleExploreSchedule() {
    const el = document.getElementById('festival-schedule');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <main className="container">
      <section className="festival-hero enter-motion" aria-labelledby="festival-title">
        <div className="festival-hero-grid">
          <div className="festival-hero-main">
            <span className="festival-pill">
              {lang === 'hi' ? 'डेमो उत्सव हाइलाइट' : 'Featured Demo Festival'}
            </span>
            <h1 id="festival-title">
              {lang === 'hi'
                ? 'उत्सव ’26 — कैंपस विंटर फेस्ट'
                : 'Utsav ’26 — Campus Winter Fest'}
            </h1>
            <p className="festival-subtitle">
              {lang === 'hi'
                ? 'संगीत, टेक कार्यशालाएँ और कैंपस खेल — एक ही स्थान पर दिन-प्रतिदिन का शेड्यूल देखें।'
                : 'Music, hands-on tech workshops, and campus sports — browse the day-by-day schedule and reserve your spot.'}
            </p>

            <dl className="festival-meta">
              <div className="festival-meta-item">
                <dt>{lang === 'hi' ? 'तिथियाँ' : 'Dates'}</dt>
                <dd>{festivalDateRange}</dd>
              </div>
              <div className="festival-meta-item">
                <dt>{lang === 'hi' ? 'स्थान' : 'Venue'}</dt>
                <dd>
                  {lang === 'hi'
                    ? 'मेन लॉन, इनोवेशन लैब और स्पोर्ट्स कॉम्प्लेक्स'
                    : 'Main Lawn, Innovation Lab & Sports Complex'}
                </dd>
              </div>
            </dl>

            <div className="festival-actions">
              <button
                type="button"
                className="btn-primary btn-hero-cta"
                onClick={handleExploreSchedule}
              >
                {lang === 'hi' ? 'शेड्यूल देखें ↓' : 'Explore Schedule ↓'}
              </button>
            </div>
          </div>

          {featuredEvent && (
            <aside className="featured-spotlight" aria-label={lang === 'hi' ? 'मुख्य इवेंट' : 'Featured event'}>
              <div className="badge-row">
                <span className="badge">{featuredEvent.category}</span>
                {featuredEvent.is_outdoor && (
                  <span className="badge outdoor">
                    {lang === 'hi' ? 'आउटडोर' : 'Outdoor'}
                  </span>
                )}
              </div>
              <h2 className="spotlight-title">
                {lang === 'hi' ? featuredEvent.title_hi : featuredEvent.title_en}
              </h2>
              <dl className="spotlight-meta">
                <div>
                  <dt>{lang === 'hi' ? 'तारीख व समय' : 'Date & Time'}</dt>
                  <dd>{formatEventDateRange(featuredEvent.starts_at, featuredEvent.ends_at, lang)}</dd>
                </div>
                <div>
                  <dt>{lang === 'hi' ? 'स्थान' : 'Venue'}</dt>
                  <dd>{featuredEvent.venue}</dd>
                </div>
                <div>
                  <dt>{lang === 'hi' ? 'आयोजक' : 'Host'}</dt>
                  <dd>{featuredEvent.club_name}</dd>
                </div>
              </dl>
              <Link to={`/events/${featuredEvent.slug}`} className="btn-secondary spotlight-cta">
                {lang === 'hi' ? 'इवेंट देखें →' : 'View event →'}
              </Link>
            </aside>
          )}
        </div>
      </section>

      <section id="festival-schedule" className="page-hero" aria-labelledby="schedule-heading">
        <h2 id="schedule-heading" className="schedule-heading">
          {lang === 'hi' ? 'कैंपस इवेंट्स शेड्यूल' : 'Campus Events Schedule'}
        </h2>
        <p>
          {lang === 'hi'
            ? 'दिन और श्रेणी के अनुसार आगामी डेमो क्लब कार्यक्रम देखें।'
            : 'Filter upcoming demo club events by day, category, or calendar.'}
        </p>
      </section>

      {!loading && !error && events.length > 0 && (
        <div className="events-controls">
          <div className="filter-stack">
            <div className="search-row">
              <label htmlFor="event-search-input" className="sr-only">
                {lang === 'hi' ? 'इवेंट खोजें' : 'Search events'}
              </label>
              <input
                id="event-search-input"
                type="search"
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'शीर्षक, क्लब या स्थान से खोजें...'
                    : 'Search by title, club, or venue...'
                }
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  className="nav-btn clear-search-btn"
                  onClick={() => setSearchQuery('')}
                >
                  {lang === 'hi' ? 'खोज हटाएँ' : 'Clear search'}
                </button>
              )}
            </div>

            <div
              className="filter-bar"
              role="group"
              aria-label={lang === 'hi' ? 'श्रेणी फ़िल्टर' : 'Category filter'}
            >
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`filter-chip ${selectedCategory === category ? 'active' : ''}`}
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category === 'All' && lang === 'hi' ? 'सभी श्रेणियाँ' : category}
                </button>
              ))}
            </div>

            <div
              className="filter-bar"
              role="group"
              aria-label={lang === 'hi' ? 'तारीख फ़िल्टर' : 'Date filter'}
            >
              {dateKeys.map((dateKey) => (
                <button
                  key={dateKey}
                  type="button"
                  className={`filter-chip date-chip ${selectedDate === dateKey ? 'active' : ''}`}
                  aria-pressed={selectedDate === dateKey}
                  onClick={() => setSelectedDate(dateKey)}
                >
                  {dateKey === 'All'
                    ? lang === 'hi'
                      ? 'सभी तिथियाँ'
                      : 'All Dates'
                    : formatKolkataShortDate(dateKey, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="view-controls-right">
            <span className="results-count">
              {lang === 'hi'
                ? `${events.length} में से ${filteredEvents.length} इवेंट`
                : `${filteredEvents.length} of ${events.length} events`}
            </span>
            <div
              className="segmented-group view-toggle"
              role="group"
              aria-label={lang === 'hi' ? 'दृश्य बदलें' : 'View mode'}
            >
            <button
              type="button"
              className={`seg-btn ${viewMode === 'list' ? 'active' : ''}`}
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
            >
              {lang === 'hi' ? 'सूची' : 'List'}
            </button>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              aria-pressed={viewMode === 'calendar'}
              onClick={() => setViewMode('calendar')}
            >
              {lang === 'hi' ? 'कैलेंडर' : 'Calendar'}
            </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="state-box" role="status">
          {lang === 'hi' ? 'इवेंट्स लोड हो रहे हैं...' : 'Loading published events...'}
        </div>
      )}

      {!loading && error && (
        <div className="state-box error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredEvents.length === 0 && (
        <div className="state-box">
          <p className="empty-state-text">
            {normalizedQuery
              ? lang === 'hi'
                ? 'आपकी खोज और चयनित फ़िल्टर से कोई इवेंट मेल नहीं खाता।'
                : 'No published events match your search and filters.'
              : lang === 'hi'
                ? 'चयनित श्रेणी या तारीख के लिए कोई प्रकाशित इवेंट नहीं मिला।'
                : 'No published events found for this category or date.'}
          </p>
          {searchQuery.length > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSearchQuery('')}
            >
              {lang === 'hi' ? 'खोज हटाएँ' : 'Clear search'}
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredEvents.length > 0 && viewMode === 'calendar' && (
        <EventsCalendar events={filteredEvents} lang={lang} />
      )}

      {!loading && !error && filteredEvents.length > 0 && viewMode === 'list' && (
        <section className="events-grid" aria-label="Events list">
          {filteredEvents.map((event) => {
            const title = lang === 'hi' ? event.title_hi : event.title_en;
            return (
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
                  <h3 className="event-title">{title}</h3>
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
            );
          })}
        </section>
      )}
    </main>
  );
}
