import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Select, Textarea } from '@/components';
import viewStyles from '@/styles/view.module.css';
import { checkWidth, type Width } from '@/utils/width';
import styles from './width-checker.module.css';

const WidthChecker = () => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [width, setWidth] = useState<Width>('half');

  return (
    <div className={viewStyles.view}>
      <h1 className={viewStyles.title}>{t('views.widthChecker.title')}</h1>
      <div className={styles.container}>
        <div className={styles.column}>
          <Textarea
            rows={8}
            aria-label={t('views.widthChecker.title')}
            value={text}
            onChange={event => setText(event.target.value)}
          />
        </div>
        <div className={styles.column}>
          <Select
            className={styles.select}
            value={width}
            options={[
              { value: 'full', label: t('common.width.full') },
              { value: 'half', label: t('common.width.half') }
            ]}
            onChange={setWidth}
          />
          <div className={styles.result}>
            {checkWidth(text).map((slice, index) => (
              <span
                key={index}
                className={slice.width === width ? styles.highlight : undefined}
              >
                {slice.content}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WidthChecker;
