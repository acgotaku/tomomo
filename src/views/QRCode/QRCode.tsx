import { toDataURL } from 'qrcode';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Textarea } from '@/components';
import { useHydrated } from '@/hooks/useHydrated';
import viewStyles from '@/styles/view.module.css';
import styles from './qrcode.module.css';

const SIZE = 200;

async function createQRCode(text: string): Promise<string> {
  try {
    return text ? await toDataURL(text, { width: SIZE }) : '';
  } catch {
    // the text is too long
    return '';
  }
}

const QRCode = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const hydrated = useHydrated();
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? ((hydrated && searchParams.get('text')) || '');
  const [url, setURL] = useState('');

  useEffect(() => {
    let outdated = false;
    createQRCode(text).then(result => {
      if (!outdated) {
        setURL(result);
      }
    });
    return () => {
      outdated = true;
    };
  }, [text]);

  return (
    <div className={viewStyles.view}>
      <h1 className={viewStyles.title}>{t('views.qrcode.title')}</h1>
      <div className={styles.container}>
        <div className={styles.column}>
          <Textarea
            rows={8}
            aria-label={t('views.qrcode.title')}
            value={text}
            onChange={event => setEdited(event.target.value)}
          />
        </div>
        <div className={styles.image}>
          {url && <img src={url} width={SIZE} height={SIZE} alt="QR Code" />}
        </div>
      </div>
    </div>
  );
};

export default QRCode;
