import { createInstance, type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './lang/en';
import ja from './lang/ja';
import zh from './lang/zh-CN';
import { DEFAULT_LANGUAGE, type Language } from './languages';

export * from './languages';

function create(language: Language): i18n {
  const instance = createInstance();
  instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    resources: {
      en: { translation: en },
      ja: { translation: ja },
      'zh-CN': { translation: zh }
    },
    // the resources are bundled, there is nothing to wait for
    initAsync: false,
    interpolation: {
      // React already escapes
      escapeValue: false
    }
  });
  return instance;
}

const instances: Record<Language, i18n> = {
  en: create('en'),
  ja: create('ja'),
  'zh-CN': create('zh-CN')
};

export function getI18n(language: Language): i18n {
  return instances[language];
}
