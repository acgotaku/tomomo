import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import LanguageIcon from '@/assets/icons/language.svg?react';
import { useClickOutside } from '@/hooks/useClickOutside';
import { languages } from '@/i18n';
import styles from './lang.module.css';

const Lang = () => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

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
      {open && (
        <ul className={styles.list}>
          {languages.map(({ code, name }) => (
            <li key={code} className={styles.item}>
              <button
                type="button"
                lang={code}
                className={styles.select}
                onClick={() => {
                  i18n.changeLanguage(code);
                  close();
                }}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Lang;
