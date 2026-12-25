import cls from 'clsx';
import type { ComponentProps } from 'react';
import styles from './textarea.module.css';

const Textarea = ({ className, ...rest }: ComponentProps<'textarea'>) => (
  <textarea className={cls(styles.textarea, className)} {...rest} />
);

export default Textarea;
