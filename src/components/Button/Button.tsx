import cls from 'clsx';
import type { IButtonProps } from './Button.types';
import styles from './button.module.css';

const Button = ({
  color = 'standard',
  type = 'button',
  className,
  ...rest
}: IButtonProps) => (
  <button
    type={type}
    className={cls(styles.button, styles[color], className)}
    {...rest}
  />
);

export default Button;
