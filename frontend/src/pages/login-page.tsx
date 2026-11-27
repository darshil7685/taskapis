import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
  SquareKanban,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Logo, LogoMark } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/auth-context';
import { ApiError, getErrorMessage } from '@/lib/api-client';
import { STATUS_META, type TaskStatus } from '@/lib/task-status';
import { cn } from '@/lib/utils';

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username'),
  password: z.string().min(1, 'Enter your password'),
});

type LoginValues = z.infer<typeof schema>;

const PREVIEW: { title: string; status: TaskStatus }[] = [
  { title: 'Design onboarding flow', status: 'DONE' },
  { title: 'Ship API pagination', status: 'IN_PROGRESS' },
  { title: 'Plan Q1 roadmap review', status: 'PENDING' },
];

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
      <div className="bg-grid absolute inset-0 text-white/[0.06] [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]" />
      <div className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-fuchsia-400/30 blur-3xl" />
      <div className="absolute -bottom-40 -left-24 size-[32rem] rounded-full bg-indigo-400/40 blur-3xl" />

      <div className="relative flex items-center gap-2.5">
        <LogoMark className="bg-none bg-white/15 shadow-none ring-white/30" />
        <span className="text-[15px] font-semibold tracking-tight">Tasks</span>
      </div>

      <div className="relative max-w-lg">
        <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl">
          Plan, track and ship your work in one place.
        </h1>
        <p className="mt-5 text-lg text-pretty text-white/75">
          Organise tasks in a list or drag them across a board, and always know
          what&apos;s pending, in progress and done.
        </p>

        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl shadow-indigo-950/30 backdrop-blur-md">
          {PREVIEW.map(({ title, status }) => (
            <div
              key={title}
              className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 odd:bg-white/5"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <span
                  className={cn('size-2 rounded-full', STATUS_META[status].dot)}
                />
                {title}
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                {STATUS_META[status].label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <ul className="relative flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4" /> Secure sign-in
        </li>
        <li className="flex items-center gap-2">
          <SquareKanban className="size-4" /> Kanban board
        </li>
        <li className="flex items-center gap-2">
          <Mail className="size-4" /> Email notifications
        </li>
      </ul>
    </aside>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });

  // On success the auth state changes and <PublicOnlyRoute> redirects.
  const onSubmit = handleSubmit(async ({ username, password }) => {
    setServerError(null);
    try {
      await login(username, password);
    } catch (error) {
      setServerError(
        error instanceof ApiError && error.status === 401
          ? 'Invalid username or password.'
          : getErrorMessage(error),
      );
    }
  });

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel />

      <main className="relative flex flex-col items-center justify-center px-6 py-12">
        <div className="bg-glow pointer-events-none absolute inset-x-0 top-0 h-80 lg:hidden" />
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <div className="relative w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />

          <h2 className="text-2xl font-semibold tracking-tight">
            Welcome back
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in to your account to manage your tasks.
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-5">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive animate-in fade-in-0 slide-in-from-top-1"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                {serverError}
              </div>
            )}

            <FormField
              id="username"
              label="Username"
              error={errors.username?.message}
            >
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  autoComplete="username"
                  autoFocus
                  placeholder="Your username"
                  className="h-11 pl-9"
                  aria-invalid={!!errors.username}
                  aria-describedby={errors.username ? 'username-error' : undefined}
                  {...register('username')}
                />
              </div>
            </FormField>

            <FormField
              id="password"
              label="Password"
              error={errors.password?.message}
            >
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11 pr-10 pl-9"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </FormField>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="mt-1 w-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight />
                </>
              )}
            </Button>
          </form>

          <p className="mt-10 text-center text-xs text-muted-foreground">
            Accounts are managed by your administrator.
          </p>
        </div>
      </main>
    </div>
  );
}
