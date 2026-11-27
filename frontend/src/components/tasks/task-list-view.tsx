import { CircleCheck, ClipboardList, Plus } from 'lucide-react';
import { useEffect, type MouseEvent } from 'react';
import type { Task } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTasksPage } from '@/hooks/use-tasks';
import { cn, formatDateTime, formatRelative } from '@/lib/utils';
import { Pagination } from './pagination';
import { EmptyState, ErrorState } from './states';
import { StatusSelect } from './status-select';
import { TaskActionsMenu, type TaskActions } from './task-actions-menu';

interface TaskListViewProps extends TaskActions {
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onCreate: () => void;
}

/**
 * Row clicks open the task, except when the click came from an interactive
 * control inside the row or from a portalled menu (React bubbles those too).
 */
function isRowClick(event: MouseEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  if (!event.currentTarget.contains(target)) return false;
  return !target.closest('button, a, input, [role="combobox"], [role="menuitem"]');
}

function CompletedCell({ task }: { task: Task }) {
  if (!task.completedAt) {
    return <span className="text-muted-foreground/50">—</span>;
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"
      title={formatDateTime(task.completedAt)}
    >
      <CircleCheck className="size-3.5" />
      {formatRelative(task.completedAt)}
    </span>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="h-4 w-10" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
          <Skeleton className="hidden h-4 w-20 md:block" />
        </div>
      ))}
    </div>
  );
}

export function TaskListView({
  page,
  limit,
  onPageChange,
  onLimitChange,
  onCreate,
  onView,
  onEdit,
  onDelete,
}: TaskListViewProps) {
  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } =
    useTasksPage(page, limit);

  // If the current page no longer exists (e.g. after deleting its last task),
  // jump back to the last page that does.
  useEffect(() => {
    if (data && data.data.length === 0 && data.total > 0 && page > 1) {
      onPageChange(Math.max(1, Math.ceil(data.total / limit)));
    }
  }, [data, page, limit, onPageChange]);

  const actions = { onView, onEdit, onDelete };

  if (isPending) {
    return (
      <Card className="overflow-hidden">
        <ListSkeleton />
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Card>
    );
  }

  if (data.total === 0) {
    return (
      <Card>
        <EmptyState
          icon={ClipboardList}
          title="No tasks yet"
          description="Create your first task to start tracking your work."
          action={
            <Button onClick={onCreate}>
              <Plus />
              New task
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      {/* Desktop: table */}
      <div className="hidden md:block">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <th scope="col" className="w-20 px-4 py-3 font-medium">
                ID
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Task
              </th>
              <th scope="col" className="w-40 px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="w-36 px-4 py-3 font-medium">
                Created
              </th>
              <th scope="col" className="w-40 px-4 py-3 font-medium">
                Completed
              </th>
              <th scope="col" className="w-14 px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody
            className={cn(
              'divide-y transition-opacity',
              isPlaceholderData && 'opacity-60',
            )}
          >
            {data.data.map((task) => (
              <tr
                key={task.id}
                onClick={(event) => isRowClick(event) && onView(task)}
                className="group cursor-pointer transition-colors hover:bg-muted/40"
              >
                <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                  #{task.id}
                </td>
                <td className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => onView(task)}
                    className="block max-w-full cursor-pointer truncate text-left font-medium transition-colors group-hover:text-primary focus-visible:underline focus-visible:outline-none"
                  >
                    {task.title}
                  </button>
                  {task.description && (
                    <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                      {task.description}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  <StatusSelect task={task} />
                </td>
                <td
                  className="px-4 py-3.5 whitespace-nowrap text-muted-foreground"
                  title={formatDateTime(task.createdAt)}
                >
                  {formatRelative(task.createdAt)}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <CompletedCell task={task} />
                </td>
                <td className="px-2 py-3.5 text-right">
                  <TaskActionsMenu task={task} {...actions} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked cards */}
      <ul
        className={cn(
          'divide-y transition-opacity md:hidden',
          isPlaceholderData && 'opacity-60',
        )}
      >
        {data.data.map((task) => (
          <li
            key={task.id}
            onClick={(event) => isRowClick(event) && onView(task)}
            className="flex cursor-pointer items-start gap-3 px-4 py-4 active:bg-muted/40"
          >
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs text-muted-foreground">
                #{task.id} · {formatRelative(task.createdAt)}
              </p>
              <button
                type="button"
                onClick={() => onView(task)}
                className="mt-1 line-clamp-2 cursor-pointer text-left font-medium"
              >
                {task.title}
              </button>
              {task.description && (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {task.description}
                </p>
              )}
              <div className="mt-3 flex items-center gap-3 text-xs">
                <StatusSelect task={task} />
                {task.completedAt && <CompletedCell task={task} />}
              </div>
            </div>
            <TaskActionsMenu task={task} {...actions} />
          </li>
        ))}
      </ul>

      <Pagination
        page={page}
        limit={limit}
        total={data.total}
        isFetching={isFetching}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </Card>
  );
}
