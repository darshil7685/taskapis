import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { CircleCheck, Clock, GripVertical, Plus } from 'lucide-react';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Task, TaskStatus } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAllTasks, useUpdateTask } from '@/hooks/use-tasks';
import { getErrorMessage } from '@/lib/api-client';
import { isTaskStatus, STATUS_META, TASK_STATUSES } from '@/lib/task-status';
import { cn, formatDateTime, formatRelative } from '@/lib/utils';
import { ErrorState } from './states';

interface TaskBoardViewProps {
  onView: (task: Task) => void;
  onCreate: (status: TaskStatus) => void;
}

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Arrow keys jump a picked-up card straight to the previous / next column. */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates },
) => {
  const step = KEY_STEPS[event.code];
  if (!step) return undefined;
  event.preventDefault();

  const overIndex = TASK_STATUSES.indexOf(context.over?.id as TaskStatus);
  const nextIndex = Math.min(
    TASK_STATUSES.length - 1,
    Math.max(0, (overIndex === -1 ? 0 : overIndex) + step),
  );
  const rect = context.droppableRects.get(TASK_STATUSES[nextIndex]);
  if (!rect) return currentCoordinates;
  return { x: rect.left + 12, y: rect.top + 56 };
};

const columnLabel = (id: UniqueIdentifier | undefined) =>
  isTaskStatus(id) ? STATUS_META[id].label : 'no column';

/* ------------------------------------------------------------------------- */

function TaskCard({
  task,
  isOverlay,
  className,
  ...props
}: ComponentProps<'article'> & { task: Task; isOverlay?: boolean }) {
  const completedAt = task.status === 'DONE' ? task.completedAt : null;
  return (
    <article
      className={cn(
        'group relative cursor-grab touch-manipulation rounded-xl border bg-card p-3.5 shadow-xs transition-[box-shadow,border-color,opacity] outline-none select-none hover:border-primary/30 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40 active:cursor-grabbing',
        isOverlay && 'rotate-[1.5deg] cursor-grabbing border-primary/40 shadow-xl shadow-black/10',
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="line-clamp-2 text-sm leading-snug font-medium">
          {task.title}
        </h4>
        <GripVertical className="mt-0.5 size-4 shrink-0 text-muted-foreground/40 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
          {task.description}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-mono">#{task.id}</span>
        {completedAt ? (
          <span
            className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
            title={`Completed ${formatDateTime(completedAt)}`}
          >
            <CircleCheck className="size-3.5" />
            {formatRelative(completedAt)}
          </span>
        ) : (
          <span
            className="flex items-center gap-1"
            title={`Created ${formatDateTime(task.createdAt)}`}
          >
            <Clock className="size-3.5" />
            {formatRelative(task.createdAt)}
          </span>
        )}
      </div>
    </article>
  );
}

function DraggableTaskCard({
  task,
  onView,
}: {
  task: Task;
  onView: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
  });

  return (
    <TaskCard
      ref={setNodeRef}
      task={task}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable task"
      aria-label={`${task.title}, ${STATUS_META[task.status].label}`}
      onClick={() => onView(task)}
      onKeyDown={(event) => {
        // Enter opens the task; Space picks it up (handled by the sensor).
        if (event.key === 'Enter' && !isDragging) {
          event.preventDefault();
          onView(task);
          return;
        }
        listeners?.onKeyDown?.(event);
      }}
      className={cn(isDragging && 'opacity-40')}
    />
  );
}

function BoardColumn({
  status,
  count,
  onCreate,
  children,
}: {
  status: TaskStatus;
  count: number;
  onCreate: (status: TaskStatus) => void;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = STATUS_META[status];

  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label} column`}
      className={cn(
        'flex min-h-[26rem] flex-col rounded-2xl border border-border/70 bg-muted/40 p-2 transition-[background-color,border-color,box-shadow] dark:bg-muted/25',
        isOver && 'border-primary/40 bg-primary/5 ring-4 ring-primary/10',
      )}
    >
      <header className="flex items-center justify-between px-2 pt-1 pb-2.5">
        <div className="flex items-center gap-2">
          <span className={cn('size-2 rounded-full', meta.dot)} />
          <h3 className="text-sm font-semibold">{meta.label}</h3>
          <span className="rounded-full bg-background px-2 py-px text-xs font-medium text-muted-foreground tabular-nums ring-1 ring-border">
            {count}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Add task to ${meta.label}`}
          onClick={() => onCreate(status)}
          className="text-muted-foreground"
        >
          <Plus />
        </Button>
      </header>
      <div className="flex flex-1 flex-col gap-2">
        {children}
        {count === 0 && (
          <div
            className={cn(
              'flex min-h-28 flex-1 items-center justify-center rounded-xl border-2 border-dashed border-border text-sm text-muted-foreground transition-colors',
              isOver && 'border-primary/40 text-primary',
            )}
          >
            Drop tasks here
          </div>
        )}
      </div>
    </section>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TASK_STATUSES.map((status) => (
        <div
          key={status}
          className="space-y-2 rounded-2xl border border-border/70 bg-muted/40 p-3"
        >
          <Skeleton className="mb-3 h-5 w-28" />
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl bg-card" />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------- */

export function TaskBoardView({ onView, onCreate }: TaskBoardViewProps) {
  const { data: tasks, isPending, isError, error, refetch } = useAllTasks();
  const update = useUpdateTask();
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: columnKeyboardCoordinates,
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      },
    }),
  );

  if (isPending) return <BoardSkeleton />;
  if (isError) {
    return (
      <div className="rounded-2xl border bg-card">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const findTask = (id: UniqueIdentifier | undefined) =>
    tasks.find((task) => task.id === id);
  const activeTask = findTask(activeId ?? undefined);

  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${findTask(active.id)?.title ?? 'task'}.`,
    onDragOver: ({ active, over }) =>
      `${findTask(active.id)?.title ?? 'Task'} is over ${columnLabel(over?.id)}.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${findTask(active.id)?.title ?? 'Task'} moved to ${columnLabel(over.id)}.`
        : 'Dropped outside a column. No change.',
    onDragCancel: ({ active }) =>
      `Cancelled moving ${findTask(active.id)?.title ?? 'task'}.`,
  };

  const onDragStart = ({ active }: DragStartEvent) => setActiveId(active.id);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const task = findTask(active.id);
    const status = over?.id;
    if (!task || !isTaskStatus(status) || task.status === status) return;

    update.mutate(
      { id: task.id, input: { status } },
      {
        onSuccess: () =>
          toast.success(`Moved to ${STATUS_META[status].label}`, {
            description: task.title,
          }),
        onError: (err) =>
          toast.error('Could not move task', {
            description: getErrorMessage(err),
          }),
      },
    );
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Press Enter to open this task. Press Space to pick it up, use the arrow keys to move between columns, then press Space or Enter to drop it. Press Escape to cancel.',
        },
      }}
    >
      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);
          return (
            <BoardColumn
              key={status}
              status={status}
              count={columnTasks.length}
              onCreate={onCreate}
            >
              {columnTasks.map((task) => (
                <DraggableTaskCard key={task.id} task={task} onView={onView} />
              ))}
            </BoardColumn>
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
