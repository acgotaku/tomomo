import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './lang/en';
import ja from './lang/ja';
import zh from './lang/zh-CN';

const STORAGE_KEY = 'language';
const DEFAULT_LANGUAGE = 'en';

export const languages = [
  { code: 'en', name: 'English' },
  { code: 'ja', name: '日本語' },
  { code: 'zh-CN', name: '简体中文' }
];

i18n.on('languageChanged', lang => {
  document.documentElement.lang = lang;
  localStorage.setItem(STORAGE_KEY, lang);
});

const storedLanguage = localStorage.getItem(STORAGE_KEY);

i18n.use(initReactI18next).init({
  lng: languages.some(({ code }) => code === storedLanguage) ? storedLanguage! : DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  resources: {
    en: { translation: en },
    ja: { translation: ja },
    'zh-CN': { translation: zh }
  },
  interpolation: {
    // React already escapes
    escapeValue: false
  }
});

export default i18n;
