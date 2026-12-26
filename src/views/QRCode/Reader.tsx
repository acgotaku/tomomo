import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Textarea } from '@/components';
import { useCopy } from '@/hooks/useCopy';
import { encodeBase64 } from '@/utils/base64';
import { readImage } from '@/utils/file';
import { decodeQRCode, type QRCodeContent } from '@/utils/qrcode';
import styles from './qrcode.module.css';

const MAX_IMAGE_SIZE = 3200;

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(' ');

interface IResultProps {
  label: string;
  value: string;
}

const Result = ({ label, value }: IResultProps) => {
  const { t } = useTranslation();
  const copy = useCopy();
  const id = useId();

  return (
    <div className={styles.result}>
      <div className={styles.resultHeader}>
        <label htmlFor={id}>{label}</label>
        <Button onClick={() => copy(value)}>{t('common.copy')}</Button>
      </div>
      <Textarea id={id} rows={4} readOnly value={value} />
    </div>
  );
};

const RawData = ({ bytes }: { bytes: Uint8Array }) => {
  const { t } = useTranslation();

  return (
    <>
      <Result label={t('views.qrcode.rawData')} value={toHex(bytes)} />
      <Result label={t('views.qrcode.base64')} value={encodeBase64(bytes)} />
    </>
  );
};

const Reader = () => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [content, setContent] = useState<QRCodeContent>();
  const [error, setError] = useState<'invalidImage' | 'notFound'>();

  const read = async (file: File) => {
    setReading(true);
    setContent(undefined);
    setError(undefined);
    try {
      const result = decodeQRCode(await readImage(file, MAX_IMAGE_SIZE));
      setContent(result);
      setError(result ? undefined : 'notFound');
    } catch {
      setError('invalidImage');
    }
    setReading(false);
  };

  return (
    <div className={styles.reader}>
      <div className={styles.upload}>
        <Button
          color="primary"
          disabled={reading}
          onClick={() => inputRef.current?.click()}
        >
          {t(reading ? 'views.qrcode.reading' : 'views.qrcode.upload')}
        </Button>
        <span className={styles.hint}>{t('views.qrcode.hint')}</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={event => {
            const file = event.target.files?.[0];
            // the same file can be selected again
            event.target.value = '';
            if (file) {
              read(file);
            }
          }}
        />
      </div>
      <div role="status">
        {error && <p className={styles.error}>{t(`views.qrcode.${error}`)}</p>}
        {content?.guessed && (
          <p className={styles.hint}>{t('views.qrcode.guessed')}</p>
        )}
      </div>
      {content?.text !== undefined && (
        <Result label={t('views.qrcode.text')} value={content.text} />
      )}
      {content &&
        (content.text === undefined || content.guessed ? (
          <RawData bytes={content.bytes} />
        ) : (
          <details className={styles.details}>
            <summary>{t('views.qrcode.details')}</summary>
            <RawData bytes={content.bytes} />
          </details>
        ))}
    </div>
  );
};

export default Reader;
