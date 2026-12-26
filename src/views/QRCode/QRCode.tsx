import { useTranslation } from 'react-i18next';
import viewStyles from '@/styles/view.module.css';
import Generator from './Generator';
import Reader from './Reader';
import styles from './qrcode.module.css';

const QRCode = () => {
  const { t } = useTranslation();

  return (
    <div className={viewStyles.view}>
      <h1 className={viewStyles.title}>{t('views.qrcode.title')}</h1>
      <section className={styles.section}>
        <h2 className={styles.subtitle}>{t('views.qrcode.create')}</h2>
        <Generator />
      </section>
      <section className={styles.section}>
        <h2 className={styles.subtitle}>{t('views.qrcode.read')}</h2>
        <Reader />
      </section>
    </div>
  );
};

export default QRCode;
