import cls from 'clsx';
import type { ISelectProps } from './Select.types';
import styles from './select.module.css';

const Select = <T extends string>({
  options,
  onChange,
  className,
  ...rest
}: ISelectProps<T>) => (
  <select
    className={cls(styles.select, className)}
    onChange={event => onChange(event.target.value as T)}
    {...rest}
  >
    {options.map(({ value, label }) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </select>
);

export default Select;
