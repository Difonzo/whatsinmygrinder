export const SLUG_PATTERN = /^[a-z0-9-]+$/;

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

export function makeSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
