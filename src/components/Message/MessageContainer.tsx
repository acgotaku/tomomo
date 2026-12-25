import { useSyncExternalStore } from 'react';
import ErrorIcon from '@/assets/icons/error.svg?react';
import SuccessIcon from '@/assets/icons/success.svg?react';
import WarningIcon from '@/assets/icons/warning.svg?react';
import { getMessages, removeMessage, subscribe } from './store';
import styles from './message.module.css';

const icons = {
  success: SuccessIcon,
  warning: WarningIcon,
  error: ErrorIcon
};

const MessageContainer = () => {
  const messages = useSyncExternalStore(subscribe, getMessages, getMessages);

  return (
    <div className={styles.container} role="status">
      {messages.map(({ id, type, content }) => {
        const Icon = icons[type];
        return (
          <div
            key={id}
            className={styles.message}
            onAnimationEnd={() => removeMessage(id)}
          >
            <Icon className={styles.icon} />
            <p className={styles.text}>{content}</p>
          </div>
        );
      })}
    </div>
  );
};

export default MessageContainer;
