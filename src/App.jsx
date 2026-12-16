import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import AuthPage from './pages/AuthPage';
import MyBookingsPage from './pages/MyBookingsPage';
import OrganizerPage from './pages/OrganizerPage';

const THEME_STORAGE_KEY = 'campus-rsvp-theme';
const TEXT_SIZE_STORAGE_KEY = 'campus-rsvp-text-size';

function Navbar({ lang, setLang, theme, setTheme, textSize, setTextSize }) {
  const { user, isOrganizer, signOut } = useAuth();
  const isDark = theme === 'dark';

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">
        {lang === 'hi' ? 'मुख्य सामग्री पर जाएँ' : 'Skip to main content'}
      </a>
      <div className="container header-inner">
        <div className="nav-left">
          <Link to="/" className="brand">
            Campus RSVP
          </Link>
          <nav
            className="nav-links"
            aria-label={lang === 'hi' ? 'मुख्य नेविगेशन' : 'Main navigation'}
          >
            <Link to="/" className="nav-link">
              {lang === 'hi' ? 'इवेंट्स' : 'Events'}
            </Link>
            {user && (
              <Link to="/bookings" className="nav-link">
                {lang === 'hi' ? 'मेरी बुकिंग' : 'My Bookings'}
              </Link>
            )}
            {user && isOrganizer && (
              <Link to="/organizer" className="nav-link">
                {lang === 'hi' ? 'आयोजक' : 'Organizer'}
              </Link>
            )}
          </nav>
        </div>

        <div className="nav-right">
          {user ? (
            <div className="user-controls">
              <span className="user-email" title={user.email}>
                {user.email}
              </span>
              <button type="button" className="nav-btn" onClick={() => signOut()}>
                {lang === 'hi' ? 'लॉग आउट' : 'Log out'}
              </button>
            </div>
          ) : (
            <Link to="/login" className="nav-btn primary">
              {lang === 'hi' ? 'लॉग इन' : 'Log in'}
            </Link>
          )}

          <div
            className="a11y-controls"
            role="group"
            aria-label={lang === 'hi' ? 'प्रदर्शन विकल्प' : 'Display preferences'}
          >
            <button
              type="button"
              className="nav-btn"
              aria-pressed={isDark}
              aria-label={
                isDark
                  ? lang === 'hi'
                    ? 'लाइट मोड चालू करें'
                    : 'Switch to light mode'
                  : lang === 'hi'
                    ? 'डार्क मोड चालू करें'
                    : 'Switch to dark mode'
              }
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
            >
              {isDark
                ? lang === 'hi'
                  ? '☀️ लाइट'
                  : '☀️ Light'
                : lang === 'hi'
                  ? '🌙 डार्क'
                  : '🌙 Dark'}
            </button>

            <div
              className="segmented-group"
              role="group"
              aria-label={lang === 'hi' ? 'फ़ॉन्ट आकार' : 'Text size'}
            >
              {[
                { id: 'normal', labelEn: 'A', labelHi: 'अ', titleEn: 'Normal text', titleHi: 'सामान्य आकार' },
                { id: 'large', labelEn: 'A+', labelHi: 'अ+', titleEn: 'Large text', titleHi: 'बड़ा आकार' },
                { id: 'xlarge', labelEn: 'A++', labelHi: 'अ++', titleEn: 'Extra large text', titleHi: 'अतिरिक्त बड़ा' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn ${textSize === opt.id ? 'active' : ''}`}
                  aria-pressed={textSize === opt.id}
                  aria-label={lang === 'hi' ? opt.titleHi : opt.titleEn}
                  title={lang === 'hi' ? opt.titleHi : opt.titleEn}
                  onClick={() => setTextSize(opt.id)}
                >
                  {lang === 'hi' ? opt.labelHi : opt.labelEn}
                </button>
              ))}
            </div>

            <div
              className="segmented-group"
              role="group"
              aria-label={lang === 'hi' ? 'भाषा चुनें' : 'Language toggle'}
            >
              <button
                type="button"
                className={`seg-btn ${lang === 'en' ? 'active' : ''}`}
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`seg-btn ${lang === 'hi' ? 'active' : ''}`}
                aria-pressed={lang === 'hi'}
                onClick={() => setLang('hi')}
              >
                हिं
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const [lang, setLang] = useState('en');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [textSize, setTextSize] = useState(() => {
    try {
      const saved = localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
      return saved === 'large' || saved === 'xlarge' ? saved : 'normal';
    } catch {
      return 'normal';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    try {
      localStorage.setItem(TEXT_SIZE_STORAGE_KEY, textSize);
    } catch {
      // ignore storage errors
    }
  }, [textSize]);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar
          lang={lang}
          setLang={setLang}
          theme={theme}
          setTheme={setTheme}
          textSize={textSize}
          setTextSize={setTextSize}
        />
        <div id="main-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<EventsPage lang={lang} />} />
            <Route path="/events/:slug" element={<EventDetailPage lang={lang} />} />
            <Route path="/login" element={<AuthPage lang={lang} />} />
            <Route path="/bookings" element={<MyBookingsPage lang={lang} />} />
            <Route path="/organizer" element={<OrganizerPage lang={lang} />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
