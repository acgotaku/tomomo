import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components';
import viewStyles from '@/styles/view.module.css';
import {
  createCalendarState,
  eraInfo,
  eras,
  syncJapanYear,
  syncWestYear,
  validate,
  type CalendarState
} from '@/utils/calendar';
import DateInputs, { type DateField } from './DateInputs';
import styles from './calendar.module.css';

const Calendar = () => {
  const { t } = useTranslation();
  const [state, setState] = useState(() => createCalendarState(new Date()));
  const validity = validate(state);
  const { era, japanYear, westYear, month, day } = state;

  const updateJapan = (changes: Partial<CalendarState>) =>
    setState(prev => syncWestYear({ ...prev, ...changes }));
  const updateWest = (changes: Partial<CalendarState>) =>
    setState(prev => syncJapanYear({ ...prev, ...changes }));

  return (
    <div className={viewStyles.view}>
      <h2 className={viewStyles.title}>{t('views.calendar.title')}</h2>
      <div className={styles.container}>
        <section>
          <h3 className={styles.subtitle}>{t('views.calendar.japan')}</h3>
          <div className={styles.japan}>
            <Select
              className={styles.era}
              aria-label={t('views.calendar.notes.era')}
              value={era}
              options={eras.map(value => ({
                value,
                label: t(`views.calendar.era.${value}`)
              }))}
              onChange={value => updateJapan({ era: value })}
            />
            <DateInputs
              values={{ year: japanYear, month, day }}
              validity={{ ...validity, year: validity.japanYear }}
              onChange={(field: DateField, value) =>
                updateJapan({ [field === 'year' ? 'japanYear' : field]: value })
              }
            />
          </div>
        </section>
        <section>
          <h3 className={styles.subtitle}>{t('views.calendar.west')}</h3>
          <DateInputs
            values={{ year: westYear, month, day }}
            validity={{ ...validity, year: validity.westYear }}
            onChange={(field: DateField, value) =>
              updateWest({ [field === 'year' ? 'westYear' : field]: value })
            }
          />
        </section>
      </div>
      <div className={styles.notes}>
        <table className={styles.table}>
          <thead>
            <tr>
              <td>{t('views.calendar.notes.era')}</td>
              <td>{t('views.calendar.notes.startingDate')}</td>
            </tr>
          </thead>
          <tbody>
            {eras.map(name => (
              <tr key={name}>
                <td>{t(`views.calendar.era.${name}`)}</td>
                <td>{eraInfo[name].startLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Calendar;
