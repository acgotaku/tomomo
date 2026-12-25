import { useTranslation } from 'react-i18next';
import { Input } from '@/components';
import styles from './calendar.module.css';

interface IDateInputsProps {
  values: Record<DateField, string>;
  validity: Record<DateField, boolean>;
  onChange: (field: DateField, value: string) => void;
}

export type DateField = 'year' | 'month' | 'day';

const fields = ['year', 'month', 'day'] as const;

const DateInputs = ({ values, validity, onChange }: IDateInputsProps) => {
  const { t } = useTranslation();

  return (
    <div className={styles.date}>
      {fields.map(field => (
        <label key={field} className={styles.field}>
          <Input
            type="number"
            inputMode="numeric"
            className={styles.input}
            value={values[field]}
            invalid={!validity[field]}
            onChange={event => onChange(field, event.target.value)}
          />
          <span className={styles.unit}>{t(`common.${field}`)}</span>
        </label>
      ))}
    </div>
  );
};

export default DateInputs;
