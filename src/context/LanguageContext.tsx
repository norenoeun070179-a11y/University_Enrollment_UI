import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import i18n from '../i18n';
import request from '../utils/request';

export type AppLanguage = 'en' | 'km' | string;

export type LanguageContextValue = {
  reloadLanguage: () => Promise<void>;
  changeLanguage: (lang: AppLanguage) => Promise<void>;
  language: AppLanguage;
};

const defaultValue: LanguageContextValue = {
  reloadLanguage: async () => {},
  changeLanguage: async () => {},
  language: 'en',
};

const LanguageContext = createContext<LanguageContextValue>(defaultValue);

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<AppLanguage>('en');

  const reloadLanguage = useCallback(async () => {
    try {
      const response = await request<{ language?: string; data?: { language?: string } }>('/setting', 'GET');
      const setting = response?.data ?? response;
      const lang = (setting?.language || 'en').toLowerCase();
      const nextLanguage = lang === 'km' || lang === 'khmer' ? 'km' : 'en';
      await i18n.changeLanguage(nextLanguage);
      setLanguage(nextLanguage);
    } catch (error) {
      console.error('Failed to reload language:', error);
      await i18n.changeLanguage('en');
      setLanguage('en');
    }
  }, []);

  const changeLanguage = useCallback(async (lang: AppLanguage) => {
    const nextLanguage = lang === 'km' ? 'km' : 'en';
    await i18n.changeLanguage(nextLanguage);
    setLanguage(nextLanguage);
  }, []);

  const value = useMemo<LanguageContextValue>(() => ({ reloadLanguage, changeLanguage, language }), [reloadLanguage, changeLanguage, language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export default LanguageContext;
