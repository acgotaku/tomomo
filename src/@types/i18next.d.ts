import 'i18next';
import type en from '@/i18n/lang/en';

// checks the keys passed to t()
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}
