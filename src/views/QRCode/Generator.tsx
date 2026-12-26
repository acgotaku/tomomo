import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Button, Select, Textarea } from '@/components';
import { useHydrated } from '@/hooks/useHydrated';
import { decodeBase64 } from '@/utils/base64';
import { downloadFile } from '@/utils/file';
import {
  createPNG,
  createSVG,
  encodeQRCode,
  type Matrix
} from '@/utils/qrcode';
import styles from './qrcode.module.css';

type InputType = 'text' | 'base64';

const SIZE = 320;

function createQRCode(
  text: string,
  type: InputType
): { matrix?: Matrix; error?: 'invalidBase64' | 'tooLong' } {
  const data = type === 'base64' ? decodeBase64(text) : text;
  if (!data) {
    return text ? { error: 'invalidBase64' } : {};
  }
  if (!data.length) {
    return {};
  }
  const matrix = encodeQRCode(data);
  return matrix ? { matrix } : { error: 'tooLong' };
}

const Generator = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const hydrated = useHydrated();
  const [type, setType] = useState<InputType>('text');
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? ((hydrated && searchParams.get('text')) || '');
  const { matrix, error } = useMemo(
    () => createQRCode(text, type),
    [text, type]
  );
  const svg = useMemo(() => matrix && createSVG(matrix), [matrix]);

  return (
    <div className={styles.container}>
      <div className={styles.column}>
        <Select
          className={styles.select}
          aria-label={t('views.qrcode.inputType')}
          value={type}
          options={[
            { value: 'text', label: t('views.qrcode.text') },
            { value: 'base64', label: t('views.qrcode.base64') }
          ]}
          onChange={setType}
        />
        <Textarea
          rows={8}
          aria-label={t(`views.qrcode.${type}`)}
          placeholder={t(`views.qrcode.${type}Placeholder`)}
          value={text}
          onChange={event => setEdited(event.target.value)}
        />
      </div>
      <div className={styles.output}>
        {matrix && svg && (
          <>
            <img
              className={styles.image}
              src={svg}
              width={SIZE}
              height={SIZE}
              alt="QR Code"
            />
            <div className={styles.download}>
              <Button onClick={() => downloadFile(svg, 'qrcode.svg')}>
                {t('views.qrcode.download', { format: 'SVG' })}
              </Button>
              <Button
                onClick={() => downloadFile(createPNG(matrix), 'qrcode.png')}
              >
                {t('views.qrcode.download', { format: 'PNG' })}
              </Button>
            </div>
          </>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {t(`views.qrcode.${error}`)}
          </p>
        )}
      </div>
    </div>
  );
};

export default Generator;
