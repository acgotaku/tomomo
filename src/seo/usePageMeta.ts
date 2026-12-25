import { useEffect } from 'react';
import { getLanguage } from '@/i18n';
import { getPageMeta } from '.';

/** Keeps the document head up to date when navigating in the browser. */
export function usePageMeta(pathname: string) {
  useEffect(() => {
    const { title, description, url } = getPageMeta(pathname);
    document.title = title;
    document.documentElement.lang = getLanguage(pathname);
    document.querySelector('meta[name="description"]')?.setAttribute('content', description ?? '');
    if (url) {
      document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    }
  }, [pathname]);
}
