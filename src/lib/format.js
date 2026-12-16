const IST_TIMEZONE = 'Asia/Kolkata';

export function formatEventDateRange(startsAt, endsAt, lang = 'en') {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  const datePart = new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(start);

  const timeFmt = new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return `${datePart} · ${timeFmt.format(start)} – ${timeFmt.format(end)} IST`;
}

export function getKolkataDateKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function formatKolkataDateHeading(dateKey, lang = 'en') {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const date = new Date(`${dateKey}T00:00:00+05:30`);
  return new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatKolkataShortDate(dateKey, lang = 'en') {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const date = new Date(`${dateKey}T00:00:00+05:30`);
  return new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
  }).format(date);
}
