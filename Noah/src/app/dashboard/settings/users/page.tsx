'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const ROLES = ['admin', 'manager', 'employee', 'viewer'];
const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  manager: 'مدير',
  employee: 'موظف',
  viewer: 'مشاهد',
};
const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  admin: { bg: 'var(--danger-bg)', color: 'var(--danger)' },
  manager: { bg: '#fff3e0', color: '#e65100' },
  employee: { bg: 'var(--success-bg)', color: 'var(--success)' },
  viewer: { bg: 'var(--surface-hover)', color: 'var(--text-muted)' },
};

export default function UsersSettingsPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) { router.replace('/dashboard'); return; }
    fetchUsers();
  }, [isAdmin]);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });
    if (data) setUsers(data);
    setLoading(false);
  };

  const changeRole = async (id: string, newRole: string) => {
    if (id === currentUser?.id && newRole !== 'admin') {
      alert('لا يمكنك تغيير دورك الخاص.');
      return;
    }
    setUpdatingId(id);
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', id);
    if (!error) {
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u));
    } else {
      alert('حدث خطأ أثناء تعديل الدور');
    }
    setUpdatingId(null);
  };

  if (loading) return <div>جاري تحميل المستخدمين...</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1>إدارة المستخدمين</h1>
        <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
          المستخدمون المسجلون في النظام. قم بتغيير الأدوار حسب الصلاحيات المطلوبة.
        </p>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface-hover)' }}>
              <th style={{ padding: '1rem' }}>المستخدم</th>
              <th style={{ padding: '1rem' }}>البريد الإلكتروني</th>
              <th style={{ padding: '1rem' }}>الدور الحالي</th>
              <th style={{ padding: '1rem' }}>تغيير الدور</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => {
              const roleColor = ROLE_COLORS[u.role] || ROLE_COLORS.viewer;
              return (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '50%',
                      backgroundColor: 'var(--primary)', color: 'white',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
                    }}>
                      {u.full_name?.[0] || u.email?.[0]?.toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{u.full_name || '—'}</span>
                    {u.id === currentUser?.id && (
                      <span style={{ fontSize: '0.72rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '0.1rem 0.4rem', borderRadius: 'var(--radius-full)' }}>أنت</span>
                    )}
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>{u.email}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{
                      padding: '0.25rem 0.6rem',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      backgroundColor: roleColor.bg,
                      color: roleColor.color,
                    }}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <select
                      value={u.role}
                      disabled={updatingId === u.id}
                      onChange={e => changeRole(u.id, e.target.value)}
                      style={{
                        padding: '0.4rem 0.6rem',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--surface)',
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      {ROLES.map(r => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                    {updatingId === u.id && <span style={{ marginRight: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>جاري...</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
