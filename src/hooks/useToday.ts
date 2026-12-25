import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

function getToday(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}

/** The current date as `year-month-day`, null in the prerendered HTML. */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, getToday, () => null);
}
