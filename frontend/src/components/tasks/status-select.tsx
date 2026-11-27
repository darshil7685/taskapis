import { toast } from 'sonner';
import type { Task } from '@/api/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUpdateTask } from '@/hooks/use-tasks';
import { getErrorMessage } from '@/lib/api-client';
import { isTaskStatus, STATUS_META, TASK_STATUSES } from '@/lib/task-status';
import { cn } from '@/lib/utils';

/** Status pill that doubles as a dropdown to change the task's status. */
export function StatusSelect({
  task,
  className,
}: {
  task: Task;
  className?: string;
}) {
  const update = useUpdateTask();
  const meta = STATUS_META[task.status];

  const onValueChange = (value: string) => {
    if (!isTaskStatus(value) || value === task.status) return;
    update.mutate(
      { id: task.id, input: { status: value } },
      {
        onSuccess: () =>
          toast.success(`Moved to ${STATUS_META[value].label}`, {
            description: task.title,
          }),
        onError: (error) =>
          toast.error('Could not update status', {
            description: getErrorMessage(error),
          }),
      },
    );
  };

  return (
    <Select value={task.status} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={`Status: ${meta.label}. Change status`}
        className={cn(
          'h-7 w-auto gap-1.5 rounded-full border-0 bg-transparent px-2.5 text-xs font-medium shadow-none ring-1 ring-inset dark:bg-transparent [&>svg]:size-3.5',
          meta.badge,
          className,
        )}
      >
        <span className={cn('size-1.5 rounded-full', meta.dot)} />
        <SelectValue>{meta.label}</SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-40">
        {TASK_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            <span
              className={cn('size-2 rounded-full', STATUS_META[status].dot)}
            />
            {STATUS_META[status].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
