import cls from 'clsx';
import type { IInputProps } from './Input.types';
import styles from './input.module.css';

const Input = ({
  invalid = false,
  type = 'text',
  className,
  ...rest
}: IInputProps) => (
  <input
    type={type}
    autoComplete="off"
    aria-invalid={invalid}
    className={cls(styles.input, { [styles.invalid]: invalid }, className)}
    {...rest}
  />
);

export default Input;
