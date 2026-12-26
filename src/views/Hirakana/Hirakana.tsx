import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Select, Textarea } from '@/components';
import { useCopy } from '@/hooks/useCopy';
import viewStyles from '@/styles/view.module.css';
import { convertKana, type KanaStyle, type Width } from '@/utils/hirakana';
import styles from './hirakana.module.css';

const Hirakana = () => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [width, setWidth] = useState<Width>('full');
  const [kanaStyle, setKanaStyle] = useState<KanaStyle>('katakana');
  const convertedText = convertKana(text, kanaStyle, width);
  const copy = useCopy();

  return (
    <div className={viewStyles.view}>
      <h1 className={viewStyles.title}>{t('views.hirakana.title')}</h1>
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
            <Button
              color="primary"
              onClick={() => copy(convertedText)}
              disabled={!convertedText}
            >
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
