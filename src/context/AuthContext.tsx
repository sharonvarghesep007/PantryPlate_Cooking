import React, { createContext, useContext, useEffect, useState } from 'react';
import type { DietaryTag, UserProfile } from '../types';
import { useKitchen } from './KitchenContext';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (
    email: string,
    displayName: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  saveDietaryTags: (tags: DietaryTag[]) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { setDietaryFilters } = useKitchen();

  useEffect(() => {
    let active = true;
    async function loadMe() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = (await res.json()) as { user: UserProfile | null };
          if (active) {
            setUser(data.user);
            if (data.user && data.user.savedDietaryTags.length > 0) {
              setDietaryFilters(data.user.savedDietaryTags);
            }
          }
        }
      } catch {
        // offline or error
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMe();
    return () => {
      active = false;
    };
  }, [setDietaryFilters]);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as { user?: UserProfile; error?: string };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error || 'Sign in failed.' };
    }
    setUser(data.user);
    if (data.user.savedDietaryTags.length > 0) {
      setDietaryFilters(data.user.savedDietaryTags);
    }
    return { ok: true };
  };

  const register = async (email: string, displayName: string, password: string) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, displayName, password }),
    });
    const data = (await res.json()) as { user?: UserProfile; error?: string };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error || 'Could not create account.' };
    }
    setUser(data.user);
    return { ok: true };
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const saveDietaryTags = async (tags: DietaryTag[]) => {
    setDietaryFilters(tags);
    const res = await fetch('/api/account/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ savedDietaryTags: tags }),
    });
    if (res.ok && user) {
      setUser({ ...user, savedDietaryTags: tags });
      return true;
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, saveDietaryTags }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
