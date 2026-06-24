import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { defaultLanguage, supportedLanguages, translations } from '../i18n/translations';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'rra-language';

const getBrowserLanguage = () => {
  if (typeof navigator === 'undefined') {
    return defaultLanguage;
  }

  const preferred = (navigator.language || navigator.userLanguage || '').toLowerCase();
  if (preferred.startsWith('fr')) return 'fr';
  if (preferred.startsWith('rw')) return 'rw';
  return defaultLanguage;
};

const resolvePath = (source, path) => path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), source);

const interpolate = (value, params = {}) => {
  if (typeof value !== 'string') return value;
  return value.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const replacement = params[key];
    return replacement === undefined || replacement === null ? '' : String(replacement);
  });
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    if (typeof window === 'undefined') return defaultLanguage;
    return localStorage.getItem(STORAGE_KEY) || getBrowserLanguage();
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (nextLanguage) => {
    const safeLanguage = supportedLanguages.some((item) => item.code === nextLanguage) ? nextLanguage : defaultLanguage;
    setLanguageState(safeLanguage);
  };

  const locale = useMemo(() => {
    const match = supportedLanguages.find((item) => item.code === language);
    return match?.locale || 'en-US';
  }, [language]);

  const t = (path, params = {}) => {
    const activeTranslations = translations[language] || translations[defaultLanguage];
    const fallbackTranslations = translations[defaultLanguage];
    const rawValue = resolvePath(activeTranslations, path) ?? resolvePath(fallbackTranslations, path) ?? path;
    return interpolate(rawValue, params);
  };

  const value = useMemo(() => ({
    language,
    setLanguage,
    locale,
    t,
    supportedLanguages
  }), [language, locale]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

