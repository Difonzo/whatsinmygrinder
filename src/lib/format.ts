export function splitOrigins(origin: string | null): string[] {
  return origin
    ? origin
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
    : [];
}

export function dateLabel(date: string | null): string {
  if (!date) return '—';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.valueOf())
    ? date
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
}

export function display(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

export function titleCase(value: string | null): string {
  if (!value) return '—';
  return value.replace(/(^|[^\p{L}])(\p{L})/gu, (_, prefix, letter) => prefix + letter.toUpperCase());
}

export function durationLabel(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return '—';
  const whole = Math.round(seconds);
  const minutes = Math.floor(whole / 60);
  const remaining = whole % 60;
  return minutes ? `${minutes}:${String(remaining).padStart(2, '0')}` : `${remaining}s`;
}
