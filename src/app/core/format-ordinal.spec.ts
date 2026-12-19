import { formatOrdinal } from './format-ordinal';

describe('formatOrdinal', () => {
  it.each([
    [1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'],
    [11, '11th'], [12, '12th'], [13, '13th'],
    [21, '21st'], [22, '22nd'], [23, '23rd'],
    [101, '101st'], [111, '111th'], [112, '112th'], [113, '113th'],
    [0, '0th'], [-1, '-1st'], [-12, '-12th'],
  ])('formats %i as %s', (value, expected) => {
    expect(formatOrdinal(value)).toBe(expected);
  });

  it('keeps dynamic ordinal suffixes out of app templates and TypeScript', () => {
    const sources = (import.meta as GlobImportMeta).glob('../**/*.{ts,html,scss}', { eager: true, query: '?raw', import: 'default' });
    const patterns = [
      new RegExp(String.raw`\$\{\s*[^}]+\}\s*(?:th|st|nd|rd)\b`, 'i'),
      new RegExp(String.raw`\{\{\s*[^}]+\s*\}\}\s*(?:th|st|nd|rd)\b`, 'i'),
    ];
    for (const [file, source] of Object.entries(sources)) {
      expect(patterns.some(pattern => pattern.test(source)), `Hardcoded dynamic ordinal in ${file}`).toBe(false);
    }
  });
});

interface GlobImportMeta extends ImportMeta {
  glob(pattern: string, options: { eager: true; query: '?raw'; import: 'default' }): Record<string, string>;
}
