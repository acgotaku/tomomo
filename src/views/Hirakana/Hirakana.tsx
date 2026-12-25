import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, message, Select, Textarea } from '@/components';
import viewStyles from '@/styles/view.module.css';
import { convertKana, type KanaStyle, type Width } from '@/utils/hirakana';
import styles from './hirakana.module.css';

const Hirakana = () => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [width, setWidth] = useState<Width>('full');
  const [kanaStyle, setKanaStyle] = useState<KanaStyle>('katakana');
  const convertedText = convertKana(text, kanaStyle, width);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(convertedText);
      message.success(t('common.copySuccess'));
    } catch {
      message.warning(t('common.copyFailed'));
    }
  };

  return (
    <div className={viewStyles.view}>
      <h2 className={viewStyles.title}>{t('views.hirakana.title')}</h2>
      <div className={styles.container}>
        <div className={styles.column}>
          <Textarea
            rows={8}
            aria-label={t('views.hirakana.title')}
            value={text}
            onChange={event => setText(event.target.value)}
          />
        </div>
        <div className={styles.column}>
          <div className={styles.options}>
            <Select
              className={styles.select}
              value={width}
              options={[
                { value: 'full', label: t('common.width.full') },
                { value: 'half', label: t('common.width.half') }
              ]}
              onChange={setWidth}
            />
            <Select
              className={styles.select}
              value={kanaStyle}
              options={[
                {
                  value: 'hiragana',
                  label: t('views.hirakana.style.hiragana')
                },
                {
                  value: 'katakana',
                  label: t('views.hirakana.style.katakana')
                }
              ]}
              onChange={setKanaStyle}
            />
            <Button color="primary" onClick={copy} disabled={!convertedText}>
              {t('common.copy')}
            </Button>
          </div>
          <Textarea rows={8} readOnly value={convertedText} />
        </div>
      </div>
    </div>
  );
};

export default Hirakana;
