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
