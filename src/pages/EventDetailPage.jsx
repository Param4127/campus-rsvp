import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatEventDateRange } from '../lib/format';
import { fetchOutdoorEventWeather, formatForecastHour } from '../lib/openMeteo';
import { useAuth } from '../context/AuthContext';

export default function EventDetailPage({ lang }) {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState(null);
  const [confirmedCount, setConfirmedCount] = useState(null);
  const [countError, setCountError] = useState('');
  const [myBooking, setMyBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [clashState, setClashState] = useState(null);
  const [weatherState, setWeatherState] = useState({ status: 'idle' });

  const loadBookingState = useCallback(
    async (eventId) => {
      if (!supabase) return;

      const { data: countData, error: rpcCountError } = await supabase.rpc(
        'get_event_confirmed_count',
        { p_event_id: eventId }
      );

      if (rpcCountError || countData === null || countData === undefined) {
        setCountError(
          rpcCountError?.message ||
            (lang === 'hi'
              ? 'उपलब्धता लोड नहीं हो सकी।'
              : 'Availability could not be loaded.')
        );
      } else {
        const parsedCount = Number(countData);
        if (Number.isFinite(parsedCount)) {
          setConfirmedCount(parsedCount);
          setCountError('');
        } else {
          setCountError(
            lang === 'hi'
              ? 'उपलब्धता लोड नहीं हो सकी।'
              : 'Availability could not be loaded.'
          );
        }
      }

      if (user) {
        const { data: bookingRow, error: bookingError } = await supabase
          .from('bookings')
          .select('id, status')
          .eq('event_id', eventId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (bookingError) {
          setActionError(bookingError.message);
        } else {
          setMyBooking(bookingRow ?? null);
        }
      } else {
        setMyBooking(null);
      }
    },
    [user, lang]
  );

  useEffect(() => {
    let active = true;

    async function loadEvent() {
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
      setActionError('');
      setCountError('');

      const { data, error: queryError } = await supabase
        .from('events')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
        setEvent(null);
      } else {
        setEvent(data);
        if (data) {
          await loadBookingState(data.id);
        }
      }
      setLoading(false);
    }

    loadEvent();
    return () => {
      active = false;
    };
  }, [slug, lang, loadBookingState]);

  useEffect(() => {
    if (
      !event ||
      !event.is_outdoor ||
      !Number.isFinite(event.latitude) ||
      !Number.isFinite(event.longitude)
    ) {
      setWeatherState({ status: 'idle' });
      return;
    }

    let active = true;
    setWeatherState({ status: 'loading' });

    fetchOutdoorEventWeather({
      latitude: event.latitude,
      longitude: event.longitude,
      startsAt: event.starts_at,
    }).then((result) => {
      if (active) {
        setWeatherState(result);
      }
    });

    return () => {
      active = false;
    };
  }, [event]);

  async function performReserve() {
    if (!supabase || !event) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');
    setClashState(null);

    const { data, error: rpcError } = await supabase.rpc('reserve_event', {
      p_event_id: event.id,
    });

    const rawRow = Array.isArray(data) ? data[0] : data;
    let confirmedRow =
      rawRow && typeof rawRow === 'object' && (rawRow.id || rawRow.booking_id) && rawRow.status === 'confirmed'
        ? { ...rawRow, id: rawRow.id ?? rawRow.booking_id }
        : null;

    if (!rpcError && !confirmedRow) {
      const { data: verifiedRow, error: verifyError } = await supabase
        .from('bookings')
        .select('id, status')
        .eq('event_id', event.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!verifyError && verifiedRow?.id && verifiedRow.status === 'confirmed') {
        confirmedRow = verifiedRow;
      }
    }

    if (rpcError) {
      setActionError(rpcError.message);
    } else if (!confirmedRow) {
      setActionError(
        lang === 'hi'
          ? `बुकिंग की पुष्टि नहीं हो सकी (RPC प्रतिक्रिया: ${JSON.stringify(data)})`
          : `Reservation could not be confirmed (RPC response: ${JSON.stringify(data)}).`
      );
    } else {
      setMyBooking(confirmedRow);
      setActionSuccess(
        lang === 'hi' ? 'आपकी सीट आरक्षित हो गई है!' : 'Your spot is reserved!'
      );
      await loadBookingState(event.id);
    }
    setActionLoading(false);
  }

  async function handleReserve() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (!supabase || !event) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');
    setClashState(null);

    const { data: existingBookings, error: clashQueryError } = await supabase
      .from('bookings')
      .select('id, status, events (id, title_en, title_hi, starts_at, ends_at)')
      .eq('user_id', user.id)
      .eq('status', 'confirmed');

    if (clashQueryError) {
      setActionLoading(false);
      setClashState({ status: 'error', message: clashQueryError.message });
      return;
    }

    const targetStart = Date.parse(event.starts_at);
    const targetEnd = Date.parse(event.ends_at);

    const clashes = (existingBookings ?? [])
      .map((b) => b.events)
      .filter((other) => {
        if (!other || other.id === event.id) return false;
        const otherStart = Date.parse(other.starts_at);
        const otherEnd = Date.parse(other.ends_at);
        return targetStart < otherEnd && otherStart < targetEnd;
      });

    if (clashes.length > 0) {
      setActionLoading(false);
      setClashState({ status: 'clash', events: clashes });
      return;
    }

    await performReserve();
  }

  async function handleCancel() {
    if (!supabase || !myBooking || !event) return;

    setActionLoading(true);
    setActionError('');
    setActionSuccess('');

    const { data, error: rpcError } = await supabase.rpc('cancel_booking', {
      p_booking_id: myBooking.id,
    });

    const rawRow = Array.isArray(data) ? data[0] : data;
    let cancelledRow =
      rawRow && typeof rawRow === 'object' && (rawRow.id || rawRow.booking_id) && rawRow.status === 'cancelled'
        ? { ...rawRow, id: rawRow.id ?? rawRow.booking_id }
        : null;

    if (!rpcError && !cancelledRow) {
      const { data: verifiedRow, error: verifyError } = await supabase
        .from('bookings')
        .select('id, status')
        .eq('event_id', event.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!verifyError && verifiedRow?.status === 'cancelled') {
        cancelledRow = verifiedRow;
      }
    }

    if (rpcError) {
      setActionError(rpcError.message);
    } else if (!cancelledRow) {
      setActionError(
        lang === 'hi'
          ? `बुकिंग रद्द नहीं हो सकी (RPC प्रतिक्रिया: ${JSON.stringify(data)})`
          : `Cancellation could not be confirmed (RPC response: ${JSON.stringify(data)}).`
      );
    } else {
      setMyBooking(cancelledRow);
      setActionSuccess(
        lang === 'hi' ? 'आपकी बुकिंग रद्द कर दी गई है।' : 'Your booking has been cancelled.'
      );
      await loadBookingState(event.id);
    }
    setActionLoading(false);
  }

  const isReserved = myBooking?.status === 'confirmed';
  const hasCount = typeof confirmedCount === 'number' && !countError;
  const spotsLeft = event && hasCount ? Math.max(0, event.capacity - confirmedCount) : null;
  const isFull = event && hasCount ? spotsLeft === 0 && !isReserved : false;

  return (
    <main className="container">
      <Link to="/" className="back-link">
        {lang === 'hi' ? '← सभी इवेंट्स पर वापस जाएँ' : '← Back to all events'}
      </Link>

      {loading && (
        <div className="state-box" role="status">
          {lang === 'hi' ? 'इवेंट विवरण लोड हो रहा है...' : 'Loading event details...'}
        </div>
      )}

      {!loading && error && (
        <div className="state-box error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && !event && (
        <div className="state-box">
          {lang === 'hi' ? 'यह इवेंट नहीं मिला।' : 'Event not found.'}
        </div>
      )}

      {!loading && !error && event && (
        <article className="detail-card">
          <div className="badge-row">
            <span className="badge">{event.category}</span>
            {event.is_outdoor && (
              <span className="badge outdoor">
                {lang === 'hi' ? 'आउटडोर' : 'Outdoor'}
              </span>
            )}
            {isReserved && (
              <span className="badge reserved">
                {lang === 'hi' ? 'सीट आरक्षित' : 'Spot Reserved'}
              </span>
            )}
          </div>

          <h1>{lang === 'hi' ? event.title_hi : event.title_en}</h1>

          <p className="detail-description">
            {lang === 'hi' ? event.description_hi : event.description_en}
          </p>

          <dl className="detail-list">
            <div className="detail-item">
              <dt>{lang === 'hi' ? 'क्लब' : 'Club'}</dt>
              <dd>{event.club_name}</dd>
            </div>
            <div className="detail-item">
              <dt>{lang === 'hi' ? 'स्थान' : 'Venue'}</dt>
              <dd>{event.venue}</dd>
            </div>
            <div className="detail-item">
              <dt>{lang === 'hi' ? 'समय' : 'Schedule'}</dt>
              <dd>{formatEventDateRange(event.starts_at, event.ends_at, lang)}</dd>
            </div>
            <div className="detail-item">
              <dt>{lang === 'hi' ? 'क्षमता / शेष सीटें' : 'Capacity / Spots Left'}</dt>
              <dd>
                {countError ? (
                  <span>
                    {lang === 'hi'
                      ? 'उपलब्धता लोड नहीं हो सकी'
                      : 'Availability could not be loaded'}
                  </span>
                ) : hasCount ? (
                  <>
                    {spotsLeft} / {event.capacity}{' '}
                    {lang === 'hi' ? 'शेष' : 'available'}
                  </>
                ) : (
                  <span>{lang === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}</span>
                )}
              </dd>
            </div>
            {event.latitude != null && event.longitude != null && (
              <div className="detail-item">
                <dt>{lang === 'hi' ? 'निर्देशांक' : 'Coordinates'}</dt>
                <dd>
                  {event.latitude}, {event.longitude}
                </dd>
              </div>
            )}
          </dl>

          {event.is_outdoor &&
            Number.isFinite(event.latitude) &&
            Number.isFinite(event.longitude) && (
              <section className="weather-box" aria-label="Weather forecast">
                <div className="weather-header">
                  <h2>
                    {lang === 'hi'
                      ? 'आउटडोर इवेंट मौसम पूर्वानुमान'
                      : 'Outdoor Event Weather Forecast'}
                  </h2>
                  <a
                    href="https://open-meteo.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="weather-attribution"
                  >
                    {lang === 'hi' ? 'डेटा: Open-Meteo' : 'Weather data by Open-Meteo'}
                  </a>
                </div>

                {weatherState.status === 'loading' && (
                  <p className="weather-status">
                    {lang === 'hi'
                      ? 'मौसम पूर्वानुमान लोड हो रहा है...'
                      : 'Checking weather forecast...'}
                  </p>
                )}

                {weatherState.status === 'outside-window' && (
                  <p className="weather-status">
                    {lang === 'hi'
                      ? 'इस इवेंट की तारीख 16-दिन की पूर्वानुमान सीमा से बाहर है।'
                      : 'Forecast unavailable: event date is outside the 16-day forecast window.'}
                  </p>
                )}

                {weatherState.status === 'unavailable' && (
                  <p className="weather-status">
                    {lang === 'hi'
                      ? 'मौसम पूर्वानुमान अभी उपलब्ध नहीं है। आप फिर भी अपनी सीट आरक्षित कर सकते हैं।'
                      : 'Weather forecast is currently unavailable. You can still reserve your spot.'}
                  </p>
                )}

                {weatherState.status === 'ok' && (
                  <dl className="weather-metrics">
                    <div className="detail-item">
                      <dt>{lang === 'hi' ? 'पूर्वानुमान समय' : 'Forecast Time'}</dt>
                      <dd>{formatForecastHour(weatherState.forecastTime, lang)}</dd>
                    </div>
                    <div className="detail-item">
                      <dt>{lang === 'hi' ? 'तापमान' : 'Temperature'}</dt>
                      <dd>{weatherState.temperatureC} °C</dd>
                    </div>
                    <div className="detail-item">
                      <dt>{lang === 'hi' ? 'बारिश की संभावना' : 'Rain Chance'}</dt>
                      <dd>{weatherState.rainChancePercent}%</dd>
                    </div>
                  </dl>
                )}
              </section>
            )}

          <div className="booking-actions">
            {actionError && (
              <div className="state-box error form-feedback" role="alert">
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="state-box success form-feedback" role="status">
                {actionSuccess}
              </div>
            )}

            {clashState?.status === 'clash' && (
              <div className="clash-box" role="alert">
                <p className="clash-title">
                  {lang === 'hi'
                    ? 'समय का टकराव मिला — आपकी पहले से एक पुष्ट बुकिंग है:'
                    : 'Schedule clash detected — you already have a confirmed booking:'}
                </p>
                <ul className="clash-list">
                  {clashState.events.map((c) => (
                    <li key={c.id}>
                      <strong>{lang === 'hi' ? c.title_hi : c.title_en}</strong>
                      <span> — {formatEventDateRange(c.starts_at, c.ends_at, lang)}</span>
                    </li>
                  ))}
                </ul>
                <div className="action-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setClashState(null)}
                    disabled={actionLoading}
                  >
                    {lang === 'hi' ? 'मेरा शेड्यूल बनाए रखें' : 'Keep my schedule'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={performReserve}
                    disabled={actionLoading}
                  >
                    {actionLoading
                      ? lang === 'hi'
                        ? 'आरक्षित किया जा रहा है...'
                        : 'Reserving...'
                      : lang === 'hi'
                        ? 'फिर भी आरक्षित करें'
                        : 'Reserve anyway'}
                  </button>
                </div>
              </div>
            )}

            {clashState?.status === 'error' && (
              <div className="clash-box" role="alert">
                <p className="clash-title">
                  {lang === 'hi'
                    ? 'अभी आपके शेड्यूल की जांच नहीं हो सकी।'
                    : 'Your schedule could not be checked right now.'}
                </p>
                <div className="action-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleReserve}
                    disabled={actionLoading}
                  >
                    {lang === 'hi' ? 'पुनः जांचें' : 'Retry check'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={performReserve}
                    disabled={actionLoading}
                  >
                    {actionLoading
                      ? lang === 'hi'
                        ? 'आरक्षित किया जा रहा है...'
                        : 'Reserving...'
                      : lang === 'hi'
                        ? 'फिर भी आरक्षित करें'
                        : 'Reserve anyway'}
                  </button>
                </div>
              </div>
            )}

            {isReserved ? (
              <div className="action-row">
                <Link to="/bookings" className="btn-secondary">
                  {lang === 'hi' ? 'मेरी बुकिंग देखें' : 'View My Bookings'}
                </Link>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={handleCancel}
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? lang === 'hi'
                      ? 'रद्द हो रहा है...'
                      : 'Cancelling...'
                    : lang === 'hi'
                      ? 'बुकिंग रद्द करें'
                      : 'Cancel booking'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={handleReserve}
                disabled={actionLoading || isFull}
              >
                {actionLoading
                  ? lang === 'hi'
                    ? 'आरक्षित किया जा रहा है...'
                    : 'Reserving...'
                  : isFull
                    ? lang === 'hi'
                      ? 'सभी सीटें भर गई हैं'
                      : 'Event Full'
                    : !user
                      ? lang === 'hi'
                        ? 'सीट आरक्षित करने के लिए लॉग इन करें'
                        : 'Log in to Reserve a spot'
                      : lang === 'hi'
                        ? 'सीट आरक्षित करें'
                        : 'Reserve a spot'}
              </button>
            )}
          </div>
        </article>
      )}
    </main>
  );
}
