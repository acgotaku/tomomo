import type { ComponentProps } from 'react';

export interface IInputProps extends ComponentProps<'input'> {
  invalid?: boolean;
}
