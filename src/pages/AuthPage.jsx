import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ lang }) {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo = location.state?.from || '/';

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (user) {
      navigate(returnTo, { replace: true });
    }
  }, [user, navigate, returnTo]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(
        lang === 'hi' ? 'कृपया मान्य ईमेल पता दर्ज करें।' : 'Please enter a valid email address.'
      );
      return;
    }

    if (password.length < 6) {
      setError(
        lang === 'hi'
          ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(trimmedEmail, password);
        navigate(returnTo, { replace: true });
      } else {
        const data = await signUp(trimmedEmail, password);
        if (data?.user && !data?.session) {
          setNotice(
            lang === 'hi'
              ? 'खाता बन गया! कृपया लॉग इन करने से पहले अपने ईमेल इनबॉक्स में सत्यापन लिंक की जांच करें।'
              : 'Account created! Please check your email inbox to verify your address before logging in.'
          );
          setMode('login');
          setPassword('');
        } else {
          navigate(returnTo, { replace: true });
        }
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === 'signup';

  return (
    <main className="container auth-container">
      <section className="detail-card auth-card">
        <h1>
          {isSignup
            ? lang === 'hi'
              ? 'छात्र साइन अप'
              : 'Student Sign Up'
            : lang === 'hi'
              ? 'छात्र लॉग इन'
              : 'Student Log In'}
        </h1>
        <p className="event-meta">
          {lang === 'hi'
            ? 'इवेंट में सीट आरक्षित करने के लिए अपने ईमेल से जारी रखें।'
            : 'Use your student email to reserve spots and manage bookings.'}
        </p>

        {error && (
          <div className="state-box error form-feedback" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="state-box success form-feedback" role="status">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <label className="form-field">
            <span>{lang === 'hi' ? 'ईमेल' : 'Email'}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@campus.edu"
              autoComplete="email"
              required
            />
          </label>

          <label className="form-field">
            <span>{lang === 'hi' ? 'पासवर्ड (न्यूनतम 6 अक्षर)' : 'Password (min 6 characters)'}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              minLength={6}
              required
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? lang === 'hi'
                ? 'प्रतीक्षा करें...'
                : 'Please wait...'
              : isSignup
                ? lang === 'hi'
                  ? 'साइन अप करें'
                  : 'Create account'
                : lang === 'hi'
                  ? 'लॉग इन करें'
                  : 'Log in'}
          </button>
        </form>

        <div className="auth-switch">
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(isSignup ? 'login' : 'signup');
              setError('');
              setNotice('');
            }}
          >
            {isSignup
              ? lang === 'hi'
                ? 'पहले से खाता है? लॉग इन करें'
                : 'Already have an account? Log in'
              : lang === 'hi'
                ? 'नया छात्र? खाता बनाएँ'
                : 'New here? Create an account'}
          </button>
        </div>
      </section>
    </main>
  );
}
