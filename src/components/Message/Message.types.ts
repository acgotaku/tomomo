export type MessageType = 'success' | 'warning' | 'error';

export interface IMessage {
  id: number;
  type: MessageType;
  content: string;
}
