export const languages = [
  { code: 'en', name: 'English', prefix: '' },
  { code: 'ja', name: '日本語', prefix: '/ja' },
  { code: 'zh-CN', name: '简体中文', prefix: '/zh-CN' }
] as const;

export type Language = (typeof languages)[number]['code'];

export const DEFAULT_LANGUAGE: Language = 'en';

/** Where the language chosen by the user is stored. */
export const STORAGE_KEY = 'language';

function findPrefixed(pathname: string) {
  return languages.find(({ prefix }) => prefix && (pathname === prefix || pathname.startsWith(`${prefix}/`)));
}

/** The URL decides the language, e.g. `/ja/calendar`. */
export function getLanguage(pathname: string): Language {
  return findPrefixed(pathname)?.code ?? DEFAULT_LANGUAGE;
}

/** Removes the language prefix: `/ja/calendar` becomes `/calendar`. */
export function getPagePath(pathname: string): string {
  const prefix = findPrefixed(pathname)?.prefix ?? '';
  const path = pathname.slice(prefix.length).replace(/\/+$/, '');
  return path || '/';
}

/** Adds the language prefix: `/calendar` becomes `/ja/calendar`. */
export function localizePath(path: string, language: Language): string {
  const { prefix } = languages.find(({ code }) => code === language)!;
  return prefix + path;
}
