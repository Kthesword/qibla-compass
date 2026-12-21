import { parseLanguage, pickLanguage } from '../LanguageContext';
import { DIAL_LETTERS, STRINGS } from '../strings';

test('uses the first phone language the app has, else English', () => {
  expect(pickLanguage([{ languageCode: 'ar' }, { languageCode: 'en' }])).toBe('ar');
  expect(pickLanguage([{ languageCode: 'am' }, { languageCode: 'ar' }])).toBe('ar');
  expect(pickLanguage([{ languageCode: 'am' }])).toBe('en');
  expect(pickLanguage([{ languageCode: null }])).toBe('en');
});

test('ignores a damaged saved language', () => {
  expect(parseLanguage('{"language":"ar"}')).toBe('ar');
  expect(parseLanguage('{"language":"xx"}')).toBeNull();
  expect(parseLanguage('null')).toBeNull();
  expect(parseLanguage('{')).toBeNull();
});

test('every text is translated, with its numbers and names kept', () => {
  const read = (value: unknown): string => (typeof value === 'function' ? value('42', 'X') : String(value));
  for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
    const en = read(STRINGS.en[key]);
    const ar = read(STRINGS.ar[key]);
    expect(ar).not.toBe(en);
    expect(ar.includes('42')).toBe(en.includes('42'));
    expect(ar).not.toContain('undefined');
  }
  for (const language of ['en', 'ar'] as const) {
    expect(STRINGS[language].points).toHaveLength(8);
    expect(STRINGS[language].accuracy).toHaveLength(4);
    expect(new Set(DIAL_LETTERS[language]).size).toBe(4);
  }
});
