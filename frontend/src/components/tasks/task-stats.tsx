import { ListTodo, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAllTasks } from '@/hooks/use-tasks';
import { STATUS_META, TASK_STATUSES } from '@/lib/task-status';
import { cn } from '@/lib/utils';

function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  footer,
  loading,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  iconClassName: string;
  footer: ReactNode;
  loading: boolean;
}) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-14" />
          ) : (
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {value}
            </p>
          )}
        </div>
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            iconClassName,
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
      <div className="mt-4 text-xs text-muted-foreground">
        {loading ? <Skeleton className="h-3 w-24" /> : footer}
      </div>
    </Card>
  );
}

export function TaskStats() {
  const { data: tasks, isPending, isError } = useAllTasks();
  const loading = isPending || isError;

  const total = tasks?.length ?? 0;
  const counts = Object.fromEntries(
    TASK_STATUSES.map((status) => [
      status,
      tasks?.filter((task) => task.status === status).length ?? 0,
    ]),
  ) as Record<(typeof TASK_STATUSES)[number], number>;
  const percent = (count: number) =>
    total === 0 ? 0 : Math.round((count / total) * 100);
  const completion = percent(counts.DONE);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatCard
        label="Total tasks"
        value={total}
        icon={ListTodo}
        iconClassName="bg-primary/10 text-primary"
        loading={loading}
        footer="Across all statuses"
      />
      {(['PENDING', 'IN_PROGRESS'] as const).map((status) => (
        <StatCard
          key={status}
          label={STATUS_META[status].label}
          value={counts[status]}
          icon={STATUS_META[status].icon}
          iconClassName={cn(STATUS_META[status].soft, STATUS_META[status].text)}
          loading={loading}
          footer={`${percent(counts[status])}% of all tasks`}
        />
      ))}
      <StatCard
        label="Done"
        value={counts.DONE}
        icon={STATUS_META.DONE.icon}
        iconClassName={cn(STATUS_META.DONE.soft, STATUS_META.DONE.text)}
        loading={loading}
        footer={
          <div className="flex items-center gap-3">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Completion"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-[width] duration-700"
                style={{ width: `${completion}%` }}
              />
            </div>
            <span className="font-medium text-foreground tabular-nums">
              {completion}%
            </span>
          </div>
        }
      />
    </div>
  );
}
