import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import LanguageIcon from '@/assets/icons/language.svg?react';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
  getPagePath,
  languages,
  localizePath,
  STORAGE_KEY,
  type Language
} from '@/i18n';
import styles from './lang.module.css';

const Lang = () => {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  const select = (language: Language) => {
    localStorage.setItem(STORAGE_KEY, language);
    close();
  };

  return (
    <div ref={ref} className={styles.lang}>
      <button
        type="button"
        className={styles.button}
        aria-label={t('common.language')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <LanguageIcon className={styles.icon} />
      </button>
      {/* always rendered, so that crawlers find the other languages */}
      <ul className={styles.list} hidden={!open}>
        {languages.map(({ code, name }) => (
          <li key={code} className={styles.item}>
            <Link
              to={localizePath(getPagePath(pathname), code) + search}
              lang={code}
              hrefLang={code}
              className={styles.select}
              onClick={() => select(code)}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Lang;
