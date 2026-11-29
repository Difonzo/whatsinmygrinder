export function numberFromPrice(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (!value) return null;
  let text = String(value).replace(/[^\d.,-]/g, '');
  if (!text) return null;
  // "1.234" / "1,234": grouped thousands without decimals.
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, '');
  } else if (/^-?\d{1,3}(?:,\d{3})+$/.test(text)) {
    text = text.replace(/,/g, '');
  } else {
    const lastComma = text.lastIndexOf(',');
    const lastDot = text.lastIndexOf('.');
    if (lastComma > lastDot) {
      // "1.234,56": dot is a thousands separator, comma is the decimal one.
      text = text.replace(/\./g, '').replace(',', '.');
    } else if (lastDot > lastComma) {
      // "1,234.56": comma is a thousands separator, dot is the decimal one.
      text = text.replace(/,/g, '');
    }
  }
  const number = Number.parseFloat(text);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function pick(fields: Record<string, string>, ...aliases: string[]): string {
  for (const alias of aliases) {
    if (fields[alias]) return fields[alias];
  }
  return '';
}

export function firstNonEmpty(...values: (string | null | undefined)[]): string {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0) ?? '';
}

export function titleWords(value: string): string {
  return value.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}
