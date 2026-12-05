'use client';
import { createContext, useMemo } from 'react';
import type { User } from '@/types';
export const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: false });
export function AuthProvider({ children, user = null }: { children: React.ReactNode; user?: User | null }) { const value = useMemo(() => ({ user, loading: false }), [user]); return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>; }
