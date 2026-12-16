import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatEventDateRange } from '../lib/format';
import { useAuth } from '../context/AuthContext';

export default function MyBookingsPage({ lang }) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { state: { from: '/bookings' }, replace: true });
    }
  }, [authLoading, user, navigate]);

  const loadBookings = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: queryError } = await supabase
      .from('bookings')
      .select('id, status, created_at, events (*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      setBookings([]);
    } else {
      setBookings(data ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      loadBookings();
    }
  }, [user, loadBookings]);

  async function handleCancel(bookingId) {
    if (!supabase) return;
    setCancellingId(bookingId);
    setError('');

    const { error: rpcError } = await supabase.rpc('cancel_booking', {
      p_booking_id: bookingId,
    });

    if (rpcError) {
      setError(rpcError.message);
    } else {
      await loadBookings();
    }
    setCancellingId('');
  }

  return (
    <main className="container">
      <section className="page-hero">
        <h1>{lang === 'hi' ? 'मेरी बुकिंग' : 'My Bookings'}</h1>
        <p>
          {lang === 'hi'
            ? 'आपके द्वारा आरक्षित सभी कैंपस इवेंट्स।'
            : 'Manage your reserved campus events.'}
        </p>
      </section>

      {(authLoading || loading) && (
        <div className="state-box" role="status">
          {lang === 'hi' ? 'बुकिंग लोड हो रही हैं...' : 'Loading your bookings...'}
        </div>
      )}

      {!loading && error && (
        <div className="state-box error" role="alert">
          {error}
        </div>
      )}

      {!authLoading && !loading && !error && bookings.length === 0 && (
        <div className="state-box">
          <p>
            {lang === 'hi'
              ? 'अभी तक कोई बुकिंग नहीं है।'
              : 'You have not reserved any events yet.'}
          </p>
          <Link to="/" className="back-link">
            {lang === 'hi' ? 'इवेंट्स देखें →' : 'Browse events →'}
          </Link>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <section className="events-grid" aria-label="My bookings list">
          {bookings.map((booking) => {
            const event = booking.events;
            if (!event) return null;
            const isConfirmed = booking.status === 'confirmed';

            return (
              <article key={booking.id} className="event-card">
                <div>
                  <div className="badge-row">
                    <span className="badge">{event.category}</span>
                    <span className={`badge ${isConfirmed ? 'reserved' : 'cancelled'}`}>
                      {isConfirmed
                        ? lang === 'hi'
                          ? 'पुष्ट'
                          : 'Confirmed'
                        : lang === 'hi'
                          ? 'रद्द'
                          : 'Cancelled'}
                    </span>
                  </div>
                  <h2 className="event-title">
                    <Link to={`/events/${event.slug}`}>
                      {lang === 'hi' ? event.title_hi : event.title_en}
                    </Link>
                  </h2>
                  <p className="event-meta">{event.club_name}</p>
                  <p className="event-meta">{event.venue}</p>
                  <p className="event-meta">
                    {formatEventDateRange(event.starts_at, event.ends_at, lang)}
                  </p>
                </div>

                <div className="card-footer">
                  <Link to={`/events/${event.slug}`}>
                    {lang === 'hi' ? 'विवरण देखें →' : 'Event details →'}
                  </Link>
                  {isConfirmed && (
                    <button
                      type="button"
                      className="btn-danger-sm"
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancellingId === booking.id}
                    >
                      {cancellingId === booking.id
                        ? lang === 'hi'
                          ? 'रद्द हो रहा है...'
                          : 'Cancelling...'
                        : lang === 'hi'
                          ? 'बुकिंग रद्द करें'
                          : 'Cancel'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
