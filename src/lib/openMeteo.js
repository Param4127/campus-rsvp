const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const IST_TIMEZONE = 'Asia/Kolkata';
const REQUEST_TIMEOUT_MS = 5000;
const FORECAST_DAYS = 16;

function getKolkataDateAndHour(isoTimestamp) {
  const date = new Date(isoTimestamp);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  const dateKey = `${map.year}-${map.month}-${map.day}`;
  return {
    dateKey,
    hourKey: `${dateKey}T${hour}:00`,
  };
}

function isWithinForecastWindow(startsAt) {
  const now = new Date();
  const eventDate = new Date(startsAt);
  const diffDays = (eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= FORECAST_DAYS;
}

export async function fetchOutdoorEventWeather({ latitude, longitude, startsAt }) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return { status: 'invalid-coordinates' };
  }

  if (!isWithinForecastWindow(startsAt)) {
    return { status: 'outside-window' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const url = new URL(OPEN_METEO_BASE_URL);
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set('hourly', 'temperature_2m,precipitation_probability');
    url.searchParams.set('timezone', IST_TIMEZONE);
    url.searchParams.set('forecast_days', String(FORECAST_DAYS));

    const response = await fetch(url.toString(), { signal: controller.signal });
    if (!response.ok) {
      return { status: 'unavailable' };
    }

    const data = await response.json();
    const times = data?.hourly?.time;
    const temps = data?.hourly?.temperature_2m;
    const rainProbs = data?.hourly?.precipitation_probability;

    if (!Array.isArray(times) || !Array.isArray(temps) || !Array.isArray(rainProbs)) {
      return { status: 'unavailable' };
    }

    const { dateKey, hourKey } = getKolkataDateAndHour(startsAt);
    let idx = times.indexOf(hourKey);
    if (idx === -1) {
      idx = times.findIndex((t) => t.startsWith(`${dateKey}T`));
    }

    if (idx === -1) {
      return { status: 'outside-window' };
    }

    return {
      status: 'ok',
      forecastTime: times[idx],
      temperatureC: temps[idx],
      rainChancePercent: rainProbs[idx],
    };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

export function formatForecastHour(forecastTime, lang = 'en') {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const date = new Date(`${forecastTime}+05:30`);
  return (
    new Intl.DateTimeFormat(locale, {
      timeZone: IST_TIMEZONE,
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST'
  );
}
