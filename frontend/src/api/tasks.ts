import { apiRequest } from '@/lib/api-client';
import type {
  CreateTaskInput,
  DeleteTaskResponse,
  PaginatedTasks,
  PaginationParams,
  Task,
  UpdateTaskInput,
} from './types';

export const MAX_PAGE_SIZE = 100;
export const PAGE_SIZES = [10, 20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 10;

export function listTasks(
  { page, limit }: PaginationParams,
  signal?: AbortSignal,
) {
  return apiRequest<PaginatedTasks>('/tasks', {
    query: { page, limit },
    signal,
  });
}

/** Loads every task by walking all pages at the maximum page size. */
export async function listAllTasks(signal?: AbortSignal): Promise<Task[]> {
  const first = await listTasks({ page: 1, limit: MAX_PAGE_SIZE }, signal);
  const pageCount = Math.ceil(first.total / MAX_PAGE_SIZE);
  if (pageCount <= 1) return first.data;

  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) =>
      listTasks({ page: i + 2, limit: MAX_PAGE_SIZE }, signal),
    ),
  );
  return [first, ...rest].flatMap((page) => page.data);
}

export function getTask(id: number, signal?: AbortSignal) {
  return apiRequest<Task>(`/tasks/${id}`, { signal });
}

export function createTask(input: CreateTaskInput) {
  return apiRequest<Task>('/tasks', { method: 'POST', body: input });
}

export function updateTask(id: number, input: UpdateTaskInput) {
  // Only send persisted fields; the API rejects unknown properties.
  const { title, description, status } = input;
  return apiRequest<Task>(`/tasks/${id}`, {
    method: 'PATCH',
    body: { title, description, status },
  });
}

export function deleteTask(id: number) {
  return apiRequest<DeleteTaskResponse>(`/tasks/${id}`, { method: 'DELETE' });
}
