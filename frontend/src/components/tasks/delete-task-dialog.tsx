import { LoaderCircle, Trash2 } from 'lucide-react';
import type { MouseEvent } from 'react';
import { toast } from 'sonner';
import type { Task } from '@/api/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useDeleteTask } from '@/hooks/use-tasks';
import { getErrorMessage } from '@/lib/api-client';

export function DeleteTaskDialog({
  task,
  open,
  onOpenChange,
  onDeleted,
}: {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (task: Task) => void;
}) {
  const deleteTask = useDeleteTask();
  const pending = deleteTask.isPending;

  const onConfirm = (event: MouseEvent) => {
    // Keep the dialog open until the request finishes.
    event.preventDefault();
    if (!task) return;
    deleteTask.mutate(task.id, {
      onSuccess: () => {
        toast.success('Task deleted', { description: task.title });
        onOpenChange(false);
        onDeleted?.(task);
      },
      onError: (error) =>
        toast.error('Could not delete task', {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !pending && onOpenChange(next)}
    >
      <AlertDialogContent>
        <div className="flex gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2 className="size-5" />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">
                “{task?.title}”
              </span>{' '}
              will be removed from your list and board.
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={pending}>
              Cancel
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending && <LoaderCircle className="animate-spin" />}
              Delete task
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
