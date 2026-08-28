'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

type StatCard = { label: string; value: number; icon: string; color: string; href?: string };
type RecentRecord = { id: string; module_name: string; module_icon: string; module_id: string; created_at: string; profiles: { full_name: string | null; email: string } | null };

export default function DashboardPage() {
  const { user, isGuest } = useAuth();
  const [stats, setStats] = useState<StatCard[]>([]);
  const [recent, setRecent] = useState<RecentRecord[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);

    // Active modules
    const { data: mods } = await supabase
      .from('modules').select('id, name, icon').eq('is_active', true).order('order_index');

    // Total records count
    const { count: totalRecords } = await supabase
      .from('records').select('*', { count: 'exact', head: true });

    // Total tags count
    const { count: totalTags } = await supabase
      .from('tags').select('*', { count: 'exact', head: true });

    // Recent records (last 8)
    const { data: recentData } = await supabase
      .from('records')
      .select('id, created_at, module_id, profiles(full_name, email), modules(name, icon)')
      .order('created_at', { ascending: false })
      .limit(8);

    if (mods) setModules(mods);

    setStats([
      { label: 'الأقسام النشطة', value: mods?.length || 0, icon: '📂', color: 'var(--primary)', href: '/dashboard/settings/modules' },
      { label: 'إجمالي السجلات', value: totalRecords || 0, icon: '📋', color: 'var(--success)', href: undefined },
      { label: 'الوسوم المُنشأة', value: totalTags || 0, icon: '🏷️', color: '#7048e8', href: undefined },
    ]);

    if (recentData) {
      setRecent(recentData.map((r: any) => ({
        id: r.id,
        module_name: r.modules?.name || '—',
        module_icon: r.modules?.icon || '📄',
        module_id: r.module_id,
        created_at: r.created_at,
        profiles: r.profiles,
      })));
    }

    setLoading(false);
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير';
    if (hour < 18) return 'مساء الخير';
    return 'مساء النور';
  };

  return (
    <div className="animate-fade-in">
      {/* ── Welcome ───────────────────────────────────────────── */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>
          {greeting()}، {user?.full_name?.split(' ')[0] || (isGuest ? 'زائر' : 'مستخدم')} 👋
        </h1>
        <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
          {new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* ── Stats ─────────────────────────────────────────────── */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-4" style={{ height: '100px', background: 'linear-gradient(90deg, var(--surface-hover) 25%, var(--surface) 50%, var(--surface-hover) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
          ))}
          <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {stats.map(stat => (
            <div
              key={stat.label}
              className="card p-4"
              style={{ cursor: stat.href ? 'pointer' : 'default', borderRight: `4px solid ${stat.color}` }}
              onClick={() => stat.href && (window.location.href = stat.href)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p className="text-muted text-sm">{stat.label}</p>
                  <p style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.25rem', color: stat.color }}>{stat.value.toLocaleString('ar-SA')}</p>
                </div>
                <span style={{ fontSize: '1.75rem' }}>{stat.icon}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* ── Modules Quick Access ─────────────────────────────── */}
        <div className="card p-4">
          <h2 style={{ fontSize: '1rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>⚡ الأقسام</span>
            {!isGuest && (
              <Link href="/dashboard/settings/modules" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 500 }}>إدارة</Link>
            )}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {modules.map(mod => (
              <Link
                key={mod.id}
                href={`/dashboard/m/${mod.id}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-md)',
                  transition: 'var(--transition)',
                }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--surface-hover)')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = '')}
              >
                <span style={{ fontSize: '1.1rem' }}>{mod.icon}</span>
                <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{mod.name}</span>
                <span style={{ marginRight: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>←</span>
              </Link>
            ))}
            {modules.length === 0 && (
              <p className="text-muted text-sm" style={{ padding: '0.5rem' }}>لا توجد أقسام نشطة</p>
            )}
          </div>
        </div>

        {/* ── Recent Activity ──────────────────────────────────── */}
        <div className="card p-4">
          <h2 style={{ fontSize: '1rem', marginBottom: '1.25rem' }}>🕐 آخر النشاطات</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {loading ? (
              <p className="text-muted text-sm">جاري التحميل...</p>
            ) : recent.length === 0 ? (
              <p className="text-muted text-sm">لا توجد نشاطات بعد.</p>
            ) : (
              recent.map((r, i) => (
                <Link
                  key={r.id}
                  href={`/dashboard/m/${r.module_id}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.5rem', borderRadius: 'var(--radius-md)',
                    borderBottom: i < recent.length - 1 ? '1px solid var(--border)' : 'none',
                    paddingBottom: '0.75rem',
                  }}
                >
                  <span style={{ fontSize: '1.2rem', flexShrink: 0 }}>{r.module_icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 500, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      سجل جديد في {r.module_name}
                    </p>
                    <p className="text-muted text-sm">
                      {r.profiles?.full_name || r.profiles?.email || 'مجهول'} ·{' '}
                      {new Date(r.created_at).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
