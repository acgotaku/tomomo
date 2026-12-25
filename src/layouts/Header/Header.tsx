import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useLanguage } from '@/hooks/useLanguage';
import { getPagePath } from '@/i18n';
import Lang from '../Lang';
import styles from './header.module.css';

const Header = () => {
  const { t } = useTranslation();
  const { localize } = useLanguage();
  const { pathname } = useLocation();
  // the other pages have their own h1
  const Title = getPagePath(pathname) === '/' ? 'h1' : 'div';

  return (
    <header className={styles.header}>
      <Title className={styles.title}>
        <Link to={localize('/')}>{t('common.title')}</Link>
      </Title>
      <Lang />
    </header>
  );
};

export default Header;
