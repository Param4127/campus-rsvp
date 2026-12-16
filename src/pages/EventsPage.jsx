import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatEventDateRange } from '../lib/format';
import EventsCalendar from '../components/EventsCalendar';

export default function EventsPage({ lang }) {
  const [events, setEvents] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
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
              ? 'Supabase कॉन्फ़िगर नहीं है। कृपया .env.example से .env बनाएँ।'
              : 'Supabase is not configured yet. Copy .env.example to .env and add your project URL and publishable key.'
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

  const filteredEvents = useMemo(() => {
    if (selectedCategory === 'All') return events;
    return events.filter((e) => e.category === selectedCategory);
  }, [events, selectedCategory]);

  return (
    <main className="container">
      <section className="page-hero">
        <h1>{lang === 'hi' ? 'कैंपस इवेंट्स' : 'Campus Events'}</h1>
        <p>
          {lang === 'hi'
            ? 'आगामी क्लब और कैंपस कार्यक्रम देखें।'
            : 'Browse upcoming club and campus events.'}
        </p>
      </section>

      {!loading && !error && events.length > 0 && (
        <div className="events-controls">
          <div className="filter-bar" role="group" aria-label={lang === 'hi' ? 'श्रेणी फ़िल्टर' : 'Category filter'}>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`filter-chip ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category)}
              >
                {category === 'All' && lang === 'hi' ? 'सभी' : category}
              </button>
            ))}
          </div>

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
          {lang === 'hi'
            ? 'इस श्रेणी में कोई प्रकाशित इवेंट नहीं मिला।'
            : 'No published events found for this category.'}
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
                  <h2 className="event-title">{title}</h2>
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
