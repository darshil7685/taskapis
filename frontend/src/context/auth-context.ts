import { createContext, useContext } from 'react';

export interface AuthUser {
  id: number;
  username: string;
  /** Epoch milliseconds when the access token expires. */
  expiresAt: number;
}

export interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: (reason?: 'manual' | 'expired') => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
