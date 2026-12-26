import { useTranslation } from 'react-i18next';
import { message } from '@/components';

/** Copies a text to the clipboard, and tells whether it worked. */
export function useCopy(): (text: string) => Promise<void> {
  const { t } = useTranslation();

  return async text => {
    try {
      await navigator.clipboard.writeText(text);
      message.success(t('common.copySuccess'));
    } catch {
      message.warning(t('common.copyFailed'));
    }
  };
}
