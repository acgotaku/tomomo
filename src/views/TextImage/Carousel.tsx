import cls from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components';
import styles from './carousel.module.css';

// the carousel has settled when no scroll event fires for this long
const SCROLL_END_DELAY = 100;

interface ICarouselProps {
  images: Array<string>;
  alt: string;
  width: number;
  height: number;
  disabled: boolean;
  onDownload: (index: number) => void;
}

const Carousel = ({
  images,
  alt,
  width,
  height,
  disabled,
  onDownload
}: ICarouselProps) => {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef(0);
  const [index, setIndex] = useState(0);
  const last = images.length - 1;
  // there may be fewer images than before
  const current = Math.min(index, last);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const goTo = (next: number) => {
    // update at once, so that quick clicks are not lost during the animation
    setIndex(next);
    const track = trackRef.current!;
    track.scrollLeft = next * track.clientWidth;
  };

  const handleScroll = () => {
    clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const track = trackRef.current!;
      setIndex(Math.round(track.scrollLeft / track.clientWidth));
    }, SCROLL_END_DELAY);
  };

  return (
    <div className={styles.carousel}>
      <div
        ref={trackRef}
        className={styles.track}
        tabIndex={0}
        onScroll={handleScroll}
      >
        {images.map((image, i) => (
          <div key={i} className={styles.slide}>
            <img
              src={image}
              width={width}
              height={height}
              className={styles.image}
              alt={`${alt} ${i + 1}`}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        className={cls(styles.arrow, styles.prev)}
        disabled={current === 0}
        title={t('views.textImage.prev')}
        aria-label={t('views.textImage.prev')}
        onClick={() => goTo(current - 1)}
      />
      <button
        type="button"
        className={cls(styles.arrow, styles.next)}
        disabled={current === last}
        title={t('views.textImage.next')}
        aria-label={t('views.textImage.next')}
        onClick={() => goTo(current + 1)}
      />
      <div className={styles.footer}>
        <span className={styles.counter} aria-live="polite">
          {current + 1} / {images.length}
        </span>
        <Button disabled={disabled} onClick={() => onDownload(current)}>
          {t('views.textImage.download')}
        </Button>
      </div>
    </div>
  );
};

export default Carousel;
