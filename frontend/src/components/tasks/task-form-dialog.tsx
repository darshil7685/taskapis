import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, LoaderCircle, Mail } from 'lucide-react';
import { ToggleGroup } from 'radix-ui';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import type { Task, TaskStatus, UpdateTaskInput } from '@/api/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCreateTask, useUpdateTask } from '@/hooks/use-tasks';
import { ApiError, getErrorMessage } from '@/lib/api-client';
import { STATUS_META, TASK_STATUSES } from '@/lib/task-status';
import { cn } from '@/lib/utils';

const TITLE_MAX = 255;

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(TITLE_MAX, `Title must be ${TITLE_MAX} characters or fewer`),
  description: z.string(),
  status: z.enum(TASK_STATUSES),
  notifyEmail: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.email().safeParse(value).success,
      'Enter a valid email address',
    ),
});

type FormValues = z.infer<typeof schema>;
type FieldName = keyof FormValues;
const FIELD_NAMES: FieldName[] = ['title', 'description', 'status', 'notifyEmail'];

export interface TaskFormState {
  open: boolean;
  mode: 'create' | 'edit';
  task?: Task;
  defaultStatus?: TaskStatus;
}

interface TaskFormProps {
  mode: 'create' | 'edit';
  task?: Task;
  defaultStatus?: TaskStatus;
  onDone: () => void;
}

function capitalize(message: string) {
  return message.charAt(0).toUpperCase() + message.slice(1);
}

function TaskForm({ mode, task, defaultStatus, onDone }: TaskFormProps) {
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const [formError, setFormError] = useState<string[] | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      status: task?.status ?? defaultStatus ?? 'PENDING',
      notifyEmail: '',
    },
  });

  const titleLength = useWatch({ control, name: 'title' }).length;

  /** Map NestJS validation messages ("title should not be empty") onto fields. */
  const applyServerError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 400) {
      const unmatched: string[] = [];
      for (const message of error.messages) {
        const field = FIELD_NAMES.find((name) => message.startsWith(`${name} `));
        if (field) setError(field, { message: capitalize(message) });
        else unmatched.push(message);
      }
      setFormError(unmatched.length ? unmatched : null);
      return;
    }
    setFormError([getErrorMessage(error)]);
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const description = values.description.trim();

    try {
      if (mode === 'create') {
        const created = await createTask.mutateAsync({
          title: values.title,
          description: description || undefined,
          status: values.status,
          notifyEmail: values.notifyEmail || undefined,
        });
        toast.success('Task created', {
          description: values.notifyEmail
            ? `A notification email is on its way to ${values.notifyEmail}.`
            : created.title,
        });
      } else if (task) {
        // Send only what changed.
        const input: UpdateTaskInput = {};
        if (values.title !== task.title) input.title = values.title;
        const nextDescription = description === '' ? null : description;
        if (nextDescription !== task.description) {
          input.description = nextDescription;
        }
        if (values.status !== task.status) input.status = values.status;

        if (Object.keys(input).length > 0) {
          await updateTask.mutateAsync({ id: task.id, input });
          toast.success('Changes saved', { description: values.title });
        }
      }
      onDone();
    } catch (error) {
      applyServerError(error);
    }
  });

  const isEdit = mode === 'edit';

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>
          {isEdit ? 'Edit task' : 'New task'}
          {isEdit && task && (
            <span className="ml-2 font-mono text-sm font-normal text-muted-foreground">
              #{task.id}
            </span>
          )}
        </DialogTitle>
        <DialogDescription>
          {isEdit
            ? 'Update the details of this task.'
            : 'Add a task and choose where it starts on your board.'}
        </DialogDescription>
      </DialogHeader>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <ul className="space-y-0.5">
            {formError.map((message) => (
              <li key={message}>{capitalize(message)}</li>
            ))}
          </ul>
        </div>
      )}

      <FormField
        id="task-title"
        label="Title"
        required
        error={errors.title?.message}
        aside={
          <span
            className={cn(
              'text-xs text-muted-foreground tabular-nums',
              titleLength > TITLE_MAX && 'text-destructive',
            )}
          >
            {titleLength}/{TITLE_MAX}
          </span>
        }
      >
        <Input
          id="task-title"
          placeholder="e.g. Prepare the sprint review"
          autoFocus
          autoComplete="off"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
          {...register('title')}
        />
      </FormField>

      <FormField
        id="task-description"
        label="Description"
        optional
        error={errors.description?.message}
      >
        <Textarea
          id="task-description"
          placeholder="Add more context, links or acceptance criteria…"
          aria-invalid={!!errors.description}
          {...register('description')}
        />
      </FormField>

      <FormField id="task-status" label="Status" error={errors.status?.message}>
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <ToggleGroup.Root
              id="task-status"
              type="single"
              value={field.value}
              onValueChange={(value) => value && field.onChange(value)}
              aria-label="Status"
              className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
            >
              {TASK_STATUSES.map((status) => {
                const meta = STATUS_META[status];
                return (
                  <ToggleGroup.Item
                    key={status}
                    value={status}
                    className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-all outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
                  >
                    <span className={cn('size-2 rounded-full', meta.dot)} />
                    {meta.label}
                  </ToggleGroup.Item>
                );
              })}
            </ToggleGroup.Root>
          )}
        />
      </FormField>

      {!isEdit && (
        <FormField
          id="task-notify"
          label="Notify by email"
          optional
          error={errors.notifyEmail?.message}
          hint="We'll send a “task created” email to this address. It isn't stored on the task."
        >
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="task-notify"
              type="email"
              inputMode="email"
              placeholder="teammate@example.com"
              autoComplete="email"
              className="pl-9"
              aria-invalid={!!errors.notifyEmail}
              {...register('notifyEmail')}
            />
          </div>
        </FormField>
      )}

      <DialogFooter className="pt-1">
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="animate-spin" />}
          {isEdit ? 'Save changes' : 'Create task'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TaskFormDialog({
  state,
  onOpenChange,
}: {
  state: TaskFormState;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={state.open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {/* Remounts (fresh defaults) for each task / mode. */}
        <TaskForm
          key={`${state.mode}-${state.task?.id ?? 'new'}-${state.defaultStatus ?? ''}`}
          mode={state.mode}
          task={state.task}
          defaultStatus={state.defaultStatus}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
