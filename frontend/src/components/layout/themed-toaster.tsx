import { Toaster } from 'sonner';
import { useTheme } from '@/context/theme-context';

export function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      toastOptions={{ classNames: { toast: 'rounded-xl! font-sans!' } }}
    />
  );
}
