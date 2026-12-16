import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ lang }) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { state: { from: '/profile' }, replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    supabase
      .from('profiles')
      .select('full_name, phone')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          setError(queryError.message);
        } else {
          setFullName(data?.full_name || user.user_metadata?.full_name || '');
          setPhone(data?.phone || user.user_metadata?.phone || '');
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    if (!supabase || !user) return;

    setError('');
    setSavedNotice('');

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError(lang === 'hi' ? 'कृपया पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }

    if (trimmedPhone.length < 7) {
      setError(
        lang === 'hi' ? 'कृपया मान्य फ़ोन नंबर दर्ज करें।' : 'Please enter a valid phone number.'
      );
      return;
    }

    setSaving(true);
    const { error: upsertError } = await supabase.from('profiles').upsert(
      {
        user_id: user.id,
        full_name: trimmedName,
        phone: trimmedPhone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    setSaving(false);

    if (upsertError) {
      setError(upsertError.message);
      return;
    }

    setSavedNotice(
      lang === 'hi' ? 'आपकी प्रोफ़ाइल सहेजी गई।' : 'Your profile has been saved.'
    );
  }

  return (
    <main className="container auth-container">
      <section className="detail-card">
        <h1>{lang === 'hi' ? 'छात्र प्रोफ़ाइल' : 'Student Profile'}</h1>
        <p className="event-meta">
          {lang === 'hi'
            ? 'आपका फ़ोन नंबर निजी रहता है और केवल आपको दिखाई देता है।'
            : 'Your phone number is private and visible only to you.'}
        </p>

        {(authLoading || loading) && (
          <div className="state-box" role="status">
            {lang === 'hi' ? 'प्रोफ़ाइल लोड हो रही है...' : 'Loading your profile...'}
          </div>
        )}

        {error && (
          <div className="state-box error form-feedback" role="alert">
            {error}
          </div>
        )}

        {savedNotice && (
          <div className="state-box success form-feedback" role="status">
            {savedNotice}
          </div>
        )}

        {!authLoading && !loading && user && (
          <form onSubmit={handleSave} className="auth-form" noValidate>
            <label className="form-field">
              <span>{lang === 'hi' ? 'ईमेल' : 'Email'}</span>
              <input type="email" value={user.email ?? ''} disabled />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'पूरा नाम' : 'Full Name'}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
              />
            </label>

            <label className="form-field">
              <span>{lang === 'hi' ? 'फ़ोन नंबर (निजी)' : 'Phone Number (private)'}</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                required
              />
            </label>

            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? lang === 'hi'
                  ? 'सहेजा जा रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                  ? 'प्रोफ़ाइल सहेजें'
                  : 'Save Profile'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
