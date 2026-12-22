import { useLocales } from 'expo-localization';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { loadJson, saveJson } from './storage';
import { STRINGS, type Language, type Strings } from './strings';

type LanguageState = {
  language: Language;
  t: Strings;
  /** For the outermost view of each screen; everything inside follows it. */
  direction: { direction: 'ltr' | 'rtl' };
  rtl: boolean;
  setLanguage: (language: Language) => void;
};

const FILE = 'language.json';

export function parseLanguage(text: string): Language | null {
  try {
    const language = JSON.parse(text)?.language;
    return language === 'en' || language === 'ar' ? language : null;
  } catch {
    return null;
  }
}

/** The first phone language the app has, else English. */
export function pickLanguage(phone: { languageCode: string | null }[]): Language {
  for (const { languageCode } of phone) {
    if (languageCode === 'en' || languageCode === 'ar') return languageCode;
  }
  return 'en';
}

const Context = createContext<LanguageState | null>(null);

/** Uses the phone's language until the user picks one in the app. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const phone = useLocales();
  const [chosen, setChosen] = useState(() => loadJson(FILE, parseLanguage));
  const language = chosen ?? pickLanguage(phone);

  const value = useMemo<LanguageState>(() => {
    const rtl = language === 'ar';
    return {
      language,
      t: STRINGS[language],
      direction: { direction: rtl ? 'rtl' : 'ltr' },
      rtl,
      setLanguage(next) {
        setChosen(next);
        saveJson(FILE, { language: next });
      },
    };
  }, [language]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLanguage(): LanguageState {
  const state = useContext(Context);
  if (!state) throw new Error('useLanguage must be used inside LanguageProvider');
  return state;
}
