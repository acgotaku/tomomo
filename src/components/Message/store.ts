import type { IMessage, MessageType } from './Message.types';

let messages: Array<IMessage> = [];
let nextId = 0;
const listeners = new Set<() => void>();

function update(next: Array<IMessage>) {
  messages = next;
  listeners.forEach(listener => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMessages() {
  return messages;
}

export function addMessage(type: MessageType, content: string) {
  update([...messages, { id: nextId++, type, content }]);
}

export function removeMessage(id: number) {
  update(messages.filter(message => message.id !== id));
}
