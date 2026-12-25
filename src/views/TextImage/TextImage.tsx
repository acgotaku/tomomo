import cls from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, message, Select, Textarea } from '@/components';
import viewStyles from '@/styles/view.module.css';
import { PAGE_WIDTH } from '@/utils/article';
import {
  articleThemes,
  createTheme,
  type ArticleThemeName
} from '@/utils/articleTheme';
import { downloadFile } from '@/utils/file';
import Carousel from './Carousel';
import styles from './text-image.module.css';
import { useArticleImages } from './useArticleImages';

// browsers drop downloads that are triggered too quickly
const DOWNLOAD_INTERVAL = 300;

const sizeOptions = [
  { value: '1440', label: `3:4 (${PAGE_WIDTH}×1440)` },
  { value: '1800', label: `3:5 (${PAGE_WIDTH}×1800)` }
];

const themeNames = Object.keys(articleThemes) as Array<ArticleThemeName>;

const TextImage = () => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [height, setHeight] = useState('1440');
  const [themeName, setThemeName] = useState<ArticleThemeName | 'custom'>(
    'pink'
  );
  const [customColor, setCustomColor] = useState('#ffe4c4');
  const [showCount, setShowCount] = useState(true);
  const [showReadingTime, setShowReadingTime] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const options = useMemo(
    () => ({
      pageHeight: Number(height),
      theme:
        themeName === 'custom'
          ? createTheme(customColor)
          : articleThemes[themeName],
      showCount,
      showReadingTime
    }),
    [height, themeName, customColor, showCount, showReadingTime]
  );
  const handleError = useCallback(
    () => message.error(t('views.textImage.failed')),
    [t]
  );
  const { images, outdated } = useArticleImages(
    title,
    content,
    options,
    handleError
  );
  const busy = outdated || downloading;

  // null while the images are outdated or the page is closed
  const latestImages = useRef<Array<string> | null>(null);
  useEffect(() => {
    latestImages.current = outdated ? null : images;
    return () => {
      latestImages.current = null;
    };
  }, [images, outdated]);

  const download = (index: number) => {
    const name = title.trim().replace(/[\\/:*?"<>|]/g, '_') || 'image';
    const page = String(index + 1).padStart(2, '0');
    downloadFile(images[index], `${name}_${page}.png`);
  };

  const downloadAll = async () => {
    setDownloading(true);
    for (let i = 0; i < images.length; i++) {
      // stop when the article is edited halfway
      if (latestImages.current !== images) {
        break;
      }
      download(i);
      await new Promise(resolve => setTimeout(resolve, DOWNLOAD_INTERVAL));
    }
    setDownloading(false);
  };

  return (
    <div className={viewStyles.view}>
      <h2 className={viewStyles.title}>{t('views.textImage.title')}</h2>
      <div className={styles.container}>
        <div className={styles.origin}>
          <Input
            className={styles.title}
            placeholder={t('views.textImage.titlePlaceholder')}
            value={title}
            onChange={event => setTitle(event.target.value)}
          />
          <Textarea
            rows={20}
            placeholder={t('views.textImage.contentPlaceholder')}
            value={content}
            onChange={event => setContent(event.target.value)}
          />
          <div className={styles.setting}>
            <span className={styles.label}>
              {t('views.textImage.background')}
            </span>
            {themeNames.map(name => (
              <button
                key={name}
                type="button"
                className={cls(styles.swatch, {
                  [styles.active]: name === themeName
                })}
                style={{
                  backgroundColor: articleThemes[name].background,
                  borderColor: articleThemes[name].titleBar
                }}
                title={t(`views.textImage.theme.${name}`)}
                aria-label={t(`views.textImage.theme.${name}`)}
                aria-pressed={name === themeName}
                onClick={() => setThemeName(name)}
              />
            ))}
            <label
              className={cls(styles.custom, {
                [styles.active]: themeName === 'custom'
              })}
            >
              <input
                type="color"
                className={styles.color}
                value={customColor}
                onClick={() => setThemeName('custom')}
                onChange={event => setCustomColor(event.target.value)}
              />
              {t('views.textImage.theme.custom')}
            </label>
          </div>
          <div className={styles.setting}>
            <span className={styles.label}>{t('views.textImage.display')}</span>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={showCount}
                onChange={event => setShowCount(event.target.checked)}
              />{' '}
              {t('views.textImage.showCount')}
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={showReadingTime}
                onChange={event => setShowReadingTime(event.target.checked)}
              />{' '}
              {t('views.textImage.showReadingTime')}
            </label>
          </div>
          <div className={styles.option}>
            <Select
              className={styles.select}
              value={height}
              options={sizeOptions}
              onChange={setHeight}
            />
            <Button
              color="primary"
              disabled={!images.length || busy}
              onClick={downloadAll}
            >
              {t('views.textImage.downloadAll')}
            </Button>
          </div>
        </div>
        <div className={styles.result}>
          {images.length ? (
            <>
              <p className={styles.hint}>
                {t('views.textImage.count', { total: images.length })}
              </p>
              <Carousel
                images={images}
                alt={title}
                width={PAGE_WIDTH}
                height={options.pageHeight}
                disabled={busy}
                onDownload={download}
              />
            </>
          ) : (
            <p className={styles.hint}>{t('views.textImage.empty')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TextImage;
