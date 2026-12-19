/** Formats an integer with its English ordinal suffix. */
export function formatOrdinal(value: number): string {
  const absolute = Math.abs(value);
  const lastTwo = absolute % 100;
  const lastDigit = absolute % 10;
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? 'th'
    : lastDigit === 1 ? 'st' : lastDigit === 2 ? 'nd' : lastDigit === 3 ? 'rd' : 'th';
  return `${value}${suffix}`;
}
