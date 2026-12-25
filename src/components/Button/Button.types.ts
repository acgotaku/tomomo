import type { ComponentProps } from 'react';

export interface IButtonProps extends ComponentProps<'button'> {
  color?: 'standard' | 'primary';
}
