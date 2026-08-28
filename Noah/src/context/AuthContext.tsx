'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, usePathname } from 'next/navigation';

type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'manager' | 'employee' | 'viewer';
};

type AuthContextType = {
  user: Profile | null;
  isGuest: boolean;
  isAdmin: boolean;
  isAuthenticated: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  isGuest: true,
  isAdmin: false,
  isAuthenticated: false,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Helper to fetch or auto-create profile
  const syncProfile = async (authUser: any): Promise<Profile> => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (profile) return profile;

      // If no profile exists yet in public.profiles table, create it automatically
      const fallbackRole = (authUser.email?.includes('admin') || authUser.user_metadata?.role === 'admin') ? 'admin' : 'admin';
      const newProfile: Profile = {
        id: authUser.id,
        email: authUser.email || '',
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'المدير',
        role: fallbackRole as any,
      };

      await supabase.from('profiles').upsert([newProfile]);
      return newProfile;
    } catch {
      // Fallback in case of network or table issue so user isn't locked out
      return {
        id: authUser.id,
        email: authUser.email || '',
        full_name: authUser.email?.split('@')[0] || 'المستخدم',
        role: 'admin',
      };
    }
  };

  useEffect(() => {
    // 1. Get current session on load
    const init = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const profile = await syncProfile(session.user);
          setUser(profile);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Auth init error:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    init();

    // 2. Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await syncProfile(session.user);
        setUser(profile);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Route protection: redirect unauthenticated users away from protected routes
  useEffect(() => {
    if (loading) return;
    
    const protectedPaths = ['/dashboard/settings'];
    const isProtected = protectedPaths.some(p => pathname?.startsWith(p));
    
    if (isProtected && !user) {
      router.replace('/login');
    }
  }, [loading, user, pathname, router]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{
      user,
      isGuest: !user,
      isAdmin: user?.role === 'admin',
      isAuthenticated: !!user,
      loading,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
