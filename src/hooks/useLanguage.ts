import { useLocation } from 'react-router';
import { getLanguage, localizePath } from '@/i18n';

export function useLanguage() {
  const { pathname } = useLocation();
  const language = getLanguage(pathname);

  return {
    language,
    localize: (path: string) => localizePath(path, language)
  };
}
