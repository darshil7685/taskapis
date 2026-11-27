import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="bg-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-96" />
      <Logo className="absolute top-6 left-6" />
      <p className="bg-gradient-to-br from-indigo-500 to-fuchsia-500 bg-clip-text text-8xl font-bold tracking-tighter text-transparent">
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Button asChild className="mt-8">
        <Link to="/tasks">
          <ArrowLeft />
          Back to tasks
        </Link>
      </Button>
    </div>
  );
}
