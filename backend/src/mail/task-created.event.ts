export interface TaskCreatedEvent {
  taskId: number;
  title: string;
  description: string | null;
  notifyEmail?: string;
  createdAt: string;
}
