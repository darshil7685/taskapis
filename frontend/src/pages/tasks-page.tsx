import { LayoutList, Plus, SquareKanban } from 'lucide-react';
import { ToggleGroup } from 'radix-ui';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/api/tasks';
import type { Task, TaskStatus } from '@/api/types';
import { DeleteTaskDialog } from '@/components/tasks/delete-task-dialog';
import { TaskBoardView } from '@/components/tasks/task-board-view';
import { TaskDetailSheet } from '@/components/tasks/task-detail-sheet';
import {
  TaskFormDialog,
  type TaskFormState,
} from '@/components/tasks/task-form-dialog';
import { TaskListView } from '@/components/tasks/task-list-view';
import { TaskStats } from '@/components/tasks/task-stats';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { useAuth } from '@/context/auth-context';
import { isEditableTarget } from '@/lib/utils';

type View = 'list' | 'board';

function readPage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

function readLimit(value: string | null) {
  const limit = Number(value);
  return (PAGE_SIZES as readonly number[]).includes(limit)
    ? limit
    : DEFAULT_PAGE_SIZE;
}

export function TasksPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'board' ? 'board' : 'list';
  const page = readPage(params.get('page'));
  const limit = readLimit(params.get('limit'));

  const [form, setForm] = useState<TaskFormState>({ open: false, mode: 'create' });
  const [detail, setDetail] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  const [toDelete, setToDelete] = useState<{ open: boolean; task: Task | null }>({
    open: false,
    task: null,
  });

  const updateParams = useCallback(
    (patch: Record<string, string | null>, replace = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === null) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  const onPageChange = useCallback(
    (nextPage: number) =>
      updateParams({ page: nextPage > 1 ? String(nextPage) : null }),
    [updateParams],
  );
  const onLimitChange = (nextLimit: number) =>
    updateParams(
      {
        limit: nextLimit === DEFAULT_PAGE_SIZE ? null : String(nextLimit),
        page: null,
      },
      true,
    );
  const onViewChange = (next: View) =>
    updateParams({ view: next === 'board' ? 'board' : null });

  const openCreate = (status?: TaskStatus) =>
    setForm({ open: true, mode: 'create', defaultStatus: status });
  const openEdit = (task: Task) => setForm({ open: true, mode: 'edit', task });
  const openDetail = (task: Task) => setDetail({ open: true, id: task.id });
  const openDelete = (task: Task) => setToDelete({ open: true, task });

  // "N" opens the new-task dialog.
  const overlayOpen = form.open || detail.open || toDelete.open;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (overlayOpen || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() !== 'n') return;
      const target = event.target as HTMLElement | null;
      if (isEditableTarget(target)) return;
      if (target?.closest?.('[role="menu"], [role="listbox"]')) return;
      event.preventDefault();
      setForm({ open: true, mode: 'create' });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayOpen]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Tasks
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Welcome back
            {user ? (
              <>
                , <span className="font-medium text-foreground">{user.username}</span>
              </>
            ) : null}
            . Here&apos;s everything on your plate.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ToggleGroup.Root
            type="single"
            value={view}
            onValueChange={(value) => value && onViewChange(value as View)}
            aria-label="View"
            className="flex rounded-lg border bg-card p-0.5 shadow-xs"
          >
            {(
              [
                { value: 'list', label: 'List', icon: LayoutList },
                { value: 'board', label: 'Board', icon: SquareKanban },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <ToggleGroup.Item
                key={value}
                value={value}
                aria-label={`${label} view`}
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=on]:bg-accent data-[state=on]:text-foreground"
              >
                <Icon className="size-4" />
                {label}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>

          <Button onClick={() => openCreate()} className="ml-auto sm:ml-0">
            <Plus />
            New task
            <Kbd className="ml-1 hidden sm:inline-flex">N</Kbd>
          </Button>
        </div>
      </div>

      <TaskStats />

      {view === 'list' ? (
        <TaskListView
          page={page}
          limit={limit}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          onCreate={() => openCreate()}
          onView={openDetail}
          onEdit={openEdit}
          onDelete={openDelete}
        />
      ) : (
        <TaskBoardView onView={openDetail} onCreate={openCreate} />
      )}

      <TaskFormDialog
        state={form}
        onOpenChange={(open) => setForm((state) => ({ ...state, open }))}
      />
      <TaskDetailSheet
        taskId={detail.id}
        open={detail.open}
        onOpenChange={(open) => setDetail((state) => ({ ...state, open }))}
        onEdit={openEdit}
        onDelete={openDelete}
      />
      <DeleteTaskDialog
        task={toDelete.task}
        open={toDelete.open}
        onOpenChange={(open) => setToDelete((state) => ({ ...state, open }))}
        onDeleted={(task) => {
          if (detail.id === task.id) {
            setDetail((state) => ({ ...state, open: false }));
          }
        }}
      />
    </div>
  );
}
