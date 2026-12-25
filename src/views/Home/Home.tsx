import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLanguage } from '@/hooks/useLanguage';
import calendarIcon from '@/assets/images/calendar.png';
import hirakanaIcon from '@/assets/images/hirakana.png';
import qrcodeIcon from '@/assets/images/qr_code.png';
import textImageIcon from '@/assets/images/text_image.png';
import widthCheckerIcon from '@/assets/images/width_checker.png';
import styles from './home.module.css';

const tools = [
  { path: '/calendar', name: 'calendar', icon: calendarIcon },
  { path: '/hirakana', name: 'hirakana', icon: hirakanaIcon },
  { path: '/width_checker', name: 'widthChecker', icon: widthCheckerIcon },
  { path: '/qrcode', name: 'qrcode', icon: qrcodeIcon },
  { path: '/text_image', name: 'textImage', icon: textImageIcon }
] as const;

const Home = () => {
  const { t } = useTranslation();
  const { localize } = useLanguage();

  return (
    <nav className={styles.nav}>
      {tools.map(({ path, name, icon }) => (
        <Link key={path} to={localize(path)} className={styles.link}>
          <img src={icon} width="128" height="128" alt="" />
          <span className={styles.text}>{t(`views.${name}.title`)}</span>
        </Link>
      ))}
    </nav>
  );
};

export default Home;
