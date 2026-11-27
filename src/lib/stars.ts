export function starParts(rating: number | null): ('full' | 'half' | 'empty')[] {
  return Array.from({ length: 5 }, (_, index) => {
    const amount = (rating ?? 0) - index;
    return amount >= 1 ? 'full' : amount >= 0.5 ? 'half' : 'empty';
  });
}
