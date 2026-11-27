import {
  CalendarCheck,
  CalendarClock,
  FileSearch,
  History,
  LoaderCircle,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { Task } from '@/api/types';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useTask } from '@/hooks/use-tasks';
import { ApiError } from '@/lib/api-client';
import { cn, formatDateTime, formatRelative } from '@/lib/utils';
import { EmptyState, ErrorState } from './states';
import { StatusSelect } from './status-select';

interface DetailActions {
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

function TimelineItem({
  icon: Icon,
  label,
  iso,
  emptyText,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  iso: string | null;
  emptyText?: string;
  accent?: string;
}) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      <span
        className={cn(
          'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground',
          iso && accent,
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 pt-1">
        <p className="text-sm font-medium">{label}</p>
        {iso ? (
          <p className="text-[13px] text-muted-foreground">
            {formatDateTime(iso)}{' '}
            <span className="text-muted-foreground/70">
              · {formatRelative(iso)}
            </span>
          </p>
        ) : (
          <p className="text-[13px] text-muted-foreground/70">{emptyText}</p>
        )}
      </div>
    </li>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <SheetTitle className="sr-only">Loading task</SheetTitle>
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-7 w-3/4" />
      <Skeleton className="h-7 w-28 rounded-full" />
      <div className="space-y-2 pt-4">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}

function TaskDetails({ id, onEdit, onDelete }: DetailActions & { id: number }) {
  const { data: task, isPending, isError, error, refetch, isFetching } =
    useTask(id);

  if (isPending) return <DetailSkeleton />;

  if (isError) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="flex flex-1 items-center">
        <SheetTitle className="sr-only">Task unavailable</SheetTitle>
        {notFound ? (
          <EmptyState
            icon={FileSearch}
            title="Task not found"
            description="It may have been deleted. Refresh the list to see the latest tasks."
            className="w-full"
          />
        ) : (
          <ErrorState
            error={error}
            onRetry={() => void refetch()}
            className="w-full"
          />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="border-b px-6 pt-6 pb-5">
        <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          TASK-{task.id}
          {isFetching && (
            <LoaderCircle className="size-3 animate-spin" aria-label="Refreshing" />
          )}
        </p>
        <SheetTitle className="mt-2 pr-8 break-words">{task.title}</SheetTitle>
        <SheetDescription className="sr-only">
          Details, status and activity for this task.
        </SheetDescription>
        <div className="mt-4">
          <StatusSelect task={task} />
        </div>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
        <section>
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Description
          </h3>
          {task.description ? (
            <p className="mt-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap">
              {task.description}
            </p>
          ) : (
            <p className="mt-2.5 text-sm text-muted-foreground italic">
              No description provided.
            </p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Activity
          </h3>
          <ol className="relative mt-4 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
            <TimelineItem
              icon={CalendarClock}
              label="Created"
              iso={task.createdAt}
              accent="text-primary border-primary/30"
            />
            <TimelineItem
              icon={History}
              label="Last updated"
              iso={task.updatedAt}
              accent="text-sky-600 border-sky-500/30 dark:text-sky-400"
            />
            <TimelineItem
              icon={CalendarCheck}
              label="Completed"
              iso={task.completedAt}
              emptyText="Not completed yet"
              accent="text-emerald-600 border-emerald-500/30 bg-emerald-500/10 dark:text-emerald-400"
            />
          </ol>
        </section>
      </div>

      <div className="flex gap-2 border-t bg-muted/30 px-6 py-4">
        <Button variant="outline" className="flex-1" onClick={() => onEdit(task)}>
          <Pencil />
          Edit
        </Button>
        <Button
          variant="outline"
          className="flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onDelete(task)}
        >
          <Trash2 />
          Delete
        </Button>
      </div>
    </>
  );
}

export function TaskDetailSheet({
  taskId,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: DetailActions & {
  taskId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent aria-describedby={undefined}>
        {taskId !== null && (
          <TaskDetails id={taskId} onEdit={onEdit} onDelete={onDelete} />
        )}
      </SheetContent>
    </Sheet>
  );
}
