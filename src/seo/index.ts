import { DEFAULT_LANGUAGE, getI18n, getLanguage, getPagePath, languages, localizePath } from '@/i18n';

const SITE_URL = 'https://tomomo.org';

/** The pages to prerender, in the order of the home page. */
export const pages = [
  { path: '/', name: 'home', view: 'Home' },
  { path: '/calendar', name: 'calendar', view: 'Calendar' },
  { path: '/hirakana', name: 'hirakana', view: 'Hirakana' },
  { path: '/width_checker', name: 'widthChecker', view: 'WidthChecker' },
  { path: '/qrcode', name: 'qrcode', view: 'QRCode' },
  { path: '/text_image', name: 'textImage', view: 'TextImage' }
] as const;

export interface PageMeta {
  title: string;
  /** Missing on the 404 page, which must not be indexed. */
  description?: string;
  url?: string;
  /** The same page in every language. */
  alternates: Array<{ language: string; url: string }>;
}

export function getPageMeta(pathname: string): PageMeta {
  const path = getPagePath(pathname);
  const page = pages.find(item => item.path === path);
  if (!page) {
    return { title: '404 | Tomomo', alternates: [] };
  }

  const language = getLanguage(pathname);
  const { t } = getI18n(language);
  const title = t(`views.${page.name}.title`);

  return {
    title: page.name === 'home' ? title : `${title} | Tomomo`,
    description: t(`views.${page.name}.description`),
    url: SITE_URL + localizePath(path, language),
    alternates: [
      ...languages.map(({ code }) => ({
        language: code as string,
        url: SITE_URL + localizePath(path, code)
      })),
      {
        language: 'x-default',
        url: SITE_URL + localizePath(path, DEFAULT_LANGUAGE)
      }
    ]
  };
}
