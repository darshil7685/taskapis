import { apiRequest } from '@/lib/api-client';
import type { LoginResponse } from './types';

export function login(username: string, password: string) {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
  });
}
