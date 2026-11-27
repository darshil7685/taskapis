import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import {
  createTask,
  deleteTask,
  getTask,
  listAllTasks,
  listTasks,
  updateTask,
} from '@/api/tasks';
import type {
  CreateTaskInput,
  PaginatedTasks,
  Task,
  UpdateTaskInput,
} from '@/api/types';

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (page: number, limit: number) =>
    [...taskKeys.lists(), { page, limit }] as const,
  everything: () => [...taskKeys.all, 'everything'] as const,
  detail: (id: number) => [...taskKeys.all, 'detail', id] as const,
};

/** One server-side page of tasks (list view). */
export function useTasksPage(page: number, limit: number) {
  return useQuery({
    queryKey: taskKeys.list(page, limit),
    queryFn: ({ signal }) => listTasks({ page, limit }, signal),
    placeholderData: keepPreviousData,
  });
}

/** Every task across all pages (board view + stats). */
export function useAllTasks() {
  return useQuery({
    queryKey: taskKeys.everything(),
    queryFn: ({ signal }) => listAllTasks(signal),
  });
}

function findCachedTask(queryClient: QueryClient, id: number) {
  const all = queryClient.getQueryData<Task[]>(taskKeys.everything());
  const fromAll = all?.find((task) => task.id === id);
  if (fromAll) return fromAll;

  for (const [, page] of queryClient.getQueriesData<PaginatedTasks>({
    queryKey: taskKeys.lists(),
  })) {
    const match = page?.data.find((task) => task.id === id);
    if (match) return match;
  }
  return undefined;
}

/** A single task (detail sheet). Shows cached data instantly while refetching. */
export function useTask(id: number | null) {
  const queryClient = useQueryClient();
  return useQuery<Task>({
    queryKey: taskKeys.detail(id ?? -1),
    queryFn: ({ signal }) => getTask(id as number, signal),
    enabled: id !== null,
    placeholderData: () =>
      id === null ? undefined : findCachedTask(queryClient, id),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

function applyPatch(task: Task, input: UpdateTaskInput): Task {
  const next: Task = {
    ...task,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.status !== undefined && { status: input.status }),
    updatedAt: new Date().toISOString(),
  };
  if (input.status && input.status !== task.status) {
    next.completedAt =
      input.status === 'DONE' ? new Date().toISOString() : null;
  }
  return next;
}

interface UpdateVariables {
  id: number;
  input: UpdateTaskInput;
}

/** Optimistically patches every cached copy of the task, rolling back on error. */
export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: UpdateVariables) => updateTask(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const snapshot: [QueryKey, unknown][] = queryClient.getQueriesData({
        queryKey: taskKeys.all,
      });

      const patch = (task: Task) =>
        task.id === id ? applyPatch(task, input) : task;

      queryClient.setQueriesData<PaginatedTasks>(
        { queryKey: taskKeys.lists() },
        (old) => old && { ...old, data: old.data.map(patch) },
      );
      queryClient.setQueryData<Task[]>(taskKeys.everything(), (old) =>
        old?.map(patch),
      );
      queryClient.setQueryData<Task>(
        taskKeys.detail(id),
        (old) => old && patch(old),
      );

      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) =>
        queryClient.setQueryData(key, data),
      );
    },
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(task.id), task);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTask(id),
    // Leave the detail query alone: its sheet may still be closing, and a
    // refetch there would 404. Unused detail entries are garbage-collected.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: taskKeys.everything() }),
      ]),
  });
}
