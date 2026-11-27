import type { TaskStatus } from '@/lib/task-status';

export type { TaskStatus };

/** Mirrors the Prisma `Task` model returned by the API (dates are ISO strings). */
export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  completedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /tasks` response. */
export interface PaginatedTasks {
  data: Task[];
  total: number;
  page: number;
  limit: number;
}

export interface PaginationParams {
  page: number;
  /** 1–100 (enforced by the API). */
  limit: number;
}

/** `POST /tasks` body. */
export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  /** Recipient of the "task created" email. Not stored on the task. */
  notifyEmail?: string;
}

/** `PATCH /tasks/:id` body — only persisted fields. */
export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
}

/** `POST /auth/login` response. */
export interface LoginResponse {
  accessToken: string;
}

/** `DELETE /tasks/:id` response. */
export interface DeleteTaskResponse {
  message: string;
}
