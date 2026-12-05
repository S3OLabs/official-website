import { apiClient } from './apiClient';
import type { User } from '@/types';
export const userService = { me: () => apiClient<User>('/v1/auth/me') };
