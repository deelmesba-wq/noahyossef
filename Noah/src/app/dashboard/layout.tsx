'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading } = useAuth();
  const [modules, setModules] = useState<any[]>([]);
  const [modulesLoading, setModulesLoading] = useState(true);

  useEffect(() => {
    const fetchModules = async () => {
      // Supabase RLS automatically filters based on the user's auth state:
      // authenticated users see all active modules, guests see only guest_visible ones.
      const { data } = await supabase
        .from('modules')
        .select('id, name, icon, is_active, is_guest_visible, order_index')
        .eq('is_active', true)
        .order('order_index', { ascending: true });

      if (data) setModules(data);
      setModulesLoading(false);
    };

    fetchModules();
  }, []);

  if (loading || modulesLoading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
        gap: '1rem',
        color: 'var(--text-muted)',
      }}>
        <div style={{
          width: '40px', height: '40px', border: '3px solid var(--border)',
          borderTop: '3px solid var(--primary)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <span>جاري التحميل...</span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      <Sidebar modules={modules} />
      <div style={{ flex: 1, marginRight: '260px', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header />
        <main style={{ flex: 1, padding: '2rem' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
