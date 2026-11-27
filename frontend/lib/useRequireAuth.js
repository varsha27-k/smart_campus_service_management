'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export function useRequireAuth(roles) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const key = roles ? roles.join() : '';

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login');
    else if (roles && !roles.includes(user.role)) router.replace('/dashboard');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, router, key]);

  const allowed = user && (!roles || roles.includes(user.role));
  return { user: allowed ? user : null, loading };
}