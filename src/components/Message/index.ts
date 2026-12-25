import { addMessage } from './store';

export { default as MessageContainer } from './MessageContainer';

const message = {
  success: (content: string) => addMessage('success', content),
  warning: (content: string) => addMessage('warning', content),
  error: (content: string) => addMessage('error', content)
};

export default message;
