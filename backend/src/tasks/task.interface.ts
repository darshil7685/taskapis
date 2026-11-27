import { Task } from '@prisma/client';

export interface PaginatedTasks {
  data: Task[];
  total: number;
  page: number;
  limit: number;
}
