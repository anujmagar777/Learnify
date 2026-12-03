'use client';

import React, { useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { clearStoredUser } from '@/lib/authClient';
import { UserDetailContext } from '@/context/UserDetailContext';

// Sign out immediately on page load, then redirect home.
export default function SignOutPage() {
  const router = useRouter();
  const { setUserDetail } = useContext(UserDetailContext);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // Tell the server to clear the session.
        await axios.post('/api/auth/sign-out');
      } catch {
        // ignore
      } finally {
        // Clean up local user data and cached headers.
        clearStoredUser();
        delete axios.defaults.headers.common['x-user-email'];
        // Root layout does not remount on client navigation; drop stale user state.
        setUserDetail(null);
        if (alive) router.replace('/');
      }
    })();
    return () => {
      alive = false;
    };
  }, [router, setUserDetail]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-foreground">Signing out...</h1>
        <p className="text-muted-foreground mt-2">
          Redirecting you to the home page.
        </p>
      </div>
    </div>
  );
}
