import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Lang from '../Lang';
import styles from './header.module.css';

const Header = () => {
  const { t } = useTranslation();

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>
        <Link to="/">{t('common.title')}</Link>
      </h1>
      <Lang />
    </header>
  );
};

export default Header;
