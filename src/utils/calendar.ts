export const eras = ['reiwa', 'heisei', 'showa', 'taisho', 'meiji'] as const;

export type Era = (typeof eras)[number];

interface EraInfo {
  // the year before the first year of the era
  baseYear: number;
  start: Date;
  startLabel: string;
}

function createEra(year: number, month: number, day: number): EraInfo {
  return {
    baseYear: year - 1,
    start: new Date(year, month - 1, day),
    startLabel: [year, month, day].map(value => String(value).padStart(2, '0')).join('-')
  };
}

export const eraInfo: Record<Era, EraInfo> = {
  reiwa: createEra(2019, 5, 1),
  heisei: createEra(1989, 1, 8),
  showa: createEra(1926, 12, 25),
  taisho: createEra(1912, 7, 30),
  meiji: createEra(1868, 9, 8)
};

function getDayCountOfMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** The values are kept as typed, so that incomplete input is not lost. */
export interface CalendarState {
  era: Era;
  japanYear: string;
  westYear: string;
  month: string;
  day: string;
}

export interface CalendarValidity {
  japanYear: boolean;
  westYear: boolean;
  month: boolean;
  day: boolean;
}

function toNumber(value: string): number {
  return value === '' ? NaN : Number(value);
}

export function validate(state: CalendarState): CalendarValidity {
  const westYear = toNumber(state.westYear);
  const month = toNumber(state.month);
  const day = toNumber(state.day);
  const validMonth = Number.isInteger(month) && month >= 1 && month <= 12;
  const maxDay = validMonth ? getDayCountOfMonth(westYear || 2000, month) : 31;

  return {
    japanYear: toNumber(state.japanYear) >= 1,
    westYear: westYear >= eraInfo.meiji.baseYear + 1,
    month: validMonth,
    day: Number.isInteger(day) && day >= 1 && day <= maxDay
  };
}

/** Updates the western year after the Japanese date was edited. */
export function syncWestYear(state: CalendarState): CalendarState {
  if (!validate(state).japanYear) {
    return state;
  }
  const westYear = eraInfo[state.era].baseYear + Number(state.japanYear);
  return { ...state, westYear: String(westYear) };
}

/** Updates the Japanese year after the western date was edited. */
export function syncJapanYear(state: CalendarState): CalendarState {
  const { westYear, month, day } = validate(state);
  if (!westYear || !month || !day) {
    return state;
  }
  const year = Number(state.westYear);
  const date = new Date(year, Number(state.month) - 1, Number(state.day));
  const era = eras.find(name => date >= eraInfo[name].start);
  // earlier than the Meiji era
  if (!era) {
    return state;
  }
  return { ...state, era, japanYear: String(year - eraInfo[era].baseYear) };
}

export const emptyCalendarState: CalendarState = {
  era: 'reiwa',
  japanYear: '',
  westYear: '',
  month: '',
  day: ''
};

/** @param today formatted as `year-month-day` */
export function createCalendarState(today: string): CalendarState {
  const [westYear, month, day] = today.split('-');
  return syncJapanYear({ ...emptyCalendarState, westYear, month, day });
}
