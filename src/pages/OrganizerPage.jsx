import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { getKolkataDateKey } from '../lib/format';

function buildSlug(title) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Date.now().toString(36).slice(-5);
  return `${base || 'campus-event'}-${suffix}`;
}

export default function OrganizerPage({ lang }) {
  const { user, loading: authLoading, isOrganizer, organizerLoading } = useAuth();
  const navigate = useNavigate();

  const todayKolkata = getKolkataDateKey(new Date());

  const [titleEn, setTitleEn] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionHi, setDescriptionHi] = useState('');
  const [category, setCategory] = useState('Cultural');
  const [clubName, setClubName] = useState('');
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState(todayKolkata);
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');
  const [capacity, setCapacity] = useState('50');
  const [isOutdoor, setIsOutdoor] = useState(false);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publishedEvent, setPublishedEvent] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { state: { from: '/organizer' }, replace: true });
    }
  }, [authLoading, user, navigate]);

  async function handlePublish(e) {
    e.preventDefault();
    setError('');
    setPublishedEvent(null);

    if (!titleEn.trim() || !descriptionEn.trim() || !category.trim() || !clubName.trim() || !venue.trim()) {
      setError(
        lang === 'hi'
          ? 'कृपया सभी आवश्यक फ़ील्ड भरें।'
          : 'Please fill in all required fields.'
      );
      return;
    }

    if (!eventDate || !startTime || !endTime) {
      setError(
        lang === 'hi'
          ? 'कृपया तारीख, प्रारंभ समय और समाप्ति समय चुनें।'
          : 'Please select an event date, start time, and end time.'
      );
      return;
    }

    const startsAtIso = `${eventDate}T${startTime}:00+05:30`;
    const endsAtIso = `${eventDate}T${endTime}:00+05:30`;
    const startsMs = Date.parse(startsAtIso);
    const endsMs = Date.parse(endsAtIso);

    if (!Number.isFinite(startsMs) || !Number.isFinite(endsMs) || endsMs <= startsMs) {
      setError(
        lang === 'hi'
          ? 'समाप्ति समय प्रारंभ समय के बाद होना चाहिए (Asia/Kolkata)।'
          : 'End time must be after start time (Asia/Kolkata).'
      );
      return;
    }

    const parsedCapacity = Number(capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
      setError(
        lang === 'hi'
          ? 'क्षमता 0 से अधिक पूर्ण संख्या होनी चाहिए।'
          : 'Capacity must be a whole number greater than 0.'
      );
      return;
    }

    let parsedLat = null;
    let parsedLon = null;
    if (isOutdoor && (latitude.trim() !== '' || longitude.trim() !== '')) {
      parsedLat = Number(latitude);
      parsedLon = Number(longitude);
      if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon)) {
        setError(
          lang === 'hi'
            ? 'कृपया मान्य अक्षांश और देशांतर संख्या दर्ज करें।'
            : 'Please enter valid numeric latitude and longitude.'
        );
        return;
      }
    }

    if (!supabase) {
      setError('Supabase is not configured.');
      return;
    }

    setSubmitting(true);
    const payload = {
      slug: buildSlug(titleEn),
      title_en: titleEn.trim(),
      title_hi: titleHi.trim() || titleEn.trim(),
      description_en: descriptionEn.trim(),
      description_hi: descriptionHi.trim() || descriptionEn.trim(),
      category: category.trim(),
      club_name: clubName.trim(),
      venue: venue.trim(),
      is_outdoor: isOutdoor,
      latitude: parsedLat,
      longitude: parsedLon,
      starts_at: startsAtIso,
      ends_at: endsAtIso,
      capacity: parsedCapacity,
      is_published: true,
    };

    const { data, error: insertError } = await supabase
      .from('events')
      .insert(payload)
      .select('id, slug, title_en, title_hi')
      .single();

    setSubmitting(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setPublishedEvent(data);
    setTitleEn('');
    setTitleHi('');
    setDescriptionEn('');
    setDescriptionHi('');
    setClubName('');
    setVenue('');
    setLatitude('');
    setLongitude('');
    setIsOutdoor(false);
  }

  if (authLoading || organizerLoading) {
    return (
      <main className="container">
        <div className="state-box" role="status">
          {lang === 'hi' ? 'आयोजक अनुमति जाँची जा रही है...' : 'Checking organizer access...'}
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  if (!isOrganizer) {
    return (
      <main className="container">
        <section className="detail-card">
          <h1>{lang === 'hi' ? 'आयोजक प्रवेश' : 'Organizer Access'}</h1>
          <div className="state-box error form-feedback" role="alert">
            {lang === 'hi'
              ? 'यह खाता इवेंट प्रकाशित करने के लिए अधिकृत नहीं है।'
              : 'Your account is not authorized to publish events.'}
          </div>
          <Link to="/" className="back-link">
            {lang === 'hi' ? '← इवेंट्स पर वापस जाएँ' : '← Back to Events'}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <section className="page-hero">
        <h1>{lang === 'hi' ? 'नया इवेंट प्रकाशित करें' : 'Create & Publish Event'}</h1>
        <p>
          {lang === 'hi'
            ? 'सभी समय Asia/Kolkata (IST) में सहेजे जाते हैं।'
            : 'All event dates and times are saved in Asia/Kolkata (IST).'}
        </p>
      </section>

      <section className="detail-card">
        {error && (
          <div className="state-box error form-feedback" role="alert">
            {error}
          </div>
        )}

        {publishedEvent && (
          <div className="state-box success form-feedback" role="status">
            <p>
              {lang === 'hi' ? 'इवेंट प्रकाशित हो गया: ' : 'Event published: '}
              <strong>{lang === 'hi' ? publishedEvent.title_hi : publishedEvent.title_en}</strong>
            </p>
            <div className="action-row">
              <Link to={`/events/${publishedEvent.slug}`} className="btn-secondary">
                {lang === 'hi' ? 'इवेंट विवरण देखें →' : 'View Event Detail →'}
              </Link>
              <Link to="/" className="back-link">
                {lang === 'hi' ? 'सभी इवेंट्स देखें' : 'View on Events Page'}
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handlePublish} className="auth-form" noValidate>
          <div className="form-grid">
            <label className="form-field">
              <span>{lang === 'hi' ? 'शीर्षक (English) *' : 'Title (English) *'}</span>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'शीर्षक (हिंदी)' : 'Title (Hindi, optional)'}</span>
              <input
                type="text"
                value={titleHi}
                onChange={(e) => setTitleHi(e.target.value)}
              />
            </label>
          </div>

          <label className="form-field">
            <span>{lang === 'hi' ? 'विवरण (English) *' : 'Description (English) *'}</span>
            <textarea
              rows={3}
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              required
            />
          </label>

          <label className="form-field">
            <span>{lang === 'hi' ? 'विवरण (हिंदी)' : 'Description (Hindi, optional)'}</span>
            <textarea
              rows={2}
              value={descriptionHi}
              onChange={(e) => setDescriptionHi(e.target.value)}
            />
          </label>

          <div className="form-grid">
            <label className="form-field">
              <span>{lang === 'hi' ? 'श्रेणी *' : 'Category *'}</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Cultural">Cultural</option>
                <option value="Tech">Tech</option>
                <option value="Sports">Sports</option>
              </select>
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'क्षमता *' : 'Capacity *'}</span>
              <input
                type="number"
                min={1}
                step={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="form-grid">
            <label className="form-field">
              <span>{lang === 'hi' ? 'क्लब का नाम *' : 'Club Name *'}</span>
              <input
                type="text"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'स्थान *' : 'Venue *'}</span>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>{lang === 'hi' ? 'तारीख (IST) *' : 'Date (IST) *'}</span>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'प्रारंभ समय *' : 'Start Time *'}</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'समाप्ति समय *' : 'End Time *'}</span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </label>
          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={isOutdoor}
              onChange={(e) => setIsOutdoor(e.target.checked)}
            />
            <span>{lang === 'hi' ? 'आउटडोर इवेंट' : 'Outdoor event'}</span>
          </label>

          {isOutdoor && (
            <div className="form-grid">
              <label className="form-field">
                <span>{lang === 'hi' ? 'अक्षांश (वैकल्पिक)' : 'Latitude (optional)'}</span>
                <input
                  type="text"
                  placeholder="28.5450"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
              </label>

              <label className="form-field">
                <span>{lang === 'hi' ? 'देशांतर (वैकल्पिक)' : 'Longitude (optional)'}</span>
                <input
                  type="text"
                  placeholder="77.1926"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </label>
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? lang === 'hi'
                ? 'प्रकाशित हो रहा है...'
                : 'Publishing...'
              : lang === 'hi'
                ? 'इवेंट प्रकाशित करें'
                : 'Publish Event'}
          </button>
        </form>
      </section>
    </main>
  );
}
