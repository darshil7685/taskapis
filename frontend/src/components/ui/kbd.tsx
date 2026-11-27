import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'pointer-events-none inline-flex h-5 min-w-5 items-center justify-center rounded border border-current/20 bg-current/10 px-1 font-sans text-[11px] font-medium opacity-80',
        className,
      )}
      {...props}
    />
  );
}
