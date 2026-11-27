import { CircleCheck, CircleDashed, Timer, type LucideIcon } from 'lucide-react';

export const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

interface StatusMeta {
  label: string;
  icon: LucideIcon;
  /** Solid dot colour. */
  dot: string;
  /** Pill / badge colours. */
  badge: string;
  /** Text colour for icons. */
  text: string;
  /** Soft background used for board columns and stat accents. */
  soft: string;
}

export const STATUS_META: Record<TaskStatus, StatusMeta> = {
  PENDING: {
    label: 'Pending',
    icon: CircleDashed,
    dot: 'bg-amber-500',
    badge:
      'bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300',
    text: 'text-amber-600 dark:text-amber-400',
    soft: 'bg-amber-500/10',
  },
  IN_PROGRESS: {
    label: 'In progress',
    icon: Timer,
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300',
    text: 'text-sky-600 dark:text-sky-400',
    soft: 'bg-sky-500/10',
  },
  DONE: {
    label: 'Done',
    icon: CircleCheck,
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300',
    text: 'text-emerald-600 dark:text-emerald-400',
    soft: 'bg-emerald-500/10',
  },
};

export function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    typeof value === 'string' &&
    (TASK_STATUSES as readonly string[]).includes(value)
  );
}
