import type { ComponentProps } from 'react';

export interface ISelectOption<T extends string> {
  value: T;
  label: string;
}

export interface ISelectProps<T extends string> extends Omit<ComponentProps<'select'>, 'value' | 'onChange' | 'children'> {
  options: Array<ISelectOption<T>>;
  value: T;
  onChange: (value: T) => void;
}
