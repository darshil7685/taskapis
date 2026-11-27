import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/context/auth-context';

/** Renders child routes only for signed-in users; otherwise redirects to /login. */
export function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  return <Outlet />;
}

/**
 * Keeps signed-in users away from the login page. After a successful sign-in
 * this sends them back to the page they originally requested.
 */
export function PublicOnlyRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    const from: unknown = (location.state as { from?: unknown } | null)?.from;
    const target =
      typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')
        ? from
        : '/tasks';
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
