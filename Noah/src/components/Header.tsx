'use client';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  manager: 'مدير',
  employee: 'موظف',
  viewer: 'مشاهد',
};

export default function Header({ title }: { title?: string }) {
  const { user, isGuest, signOut } = useAuth();
  const pathname = usePathname();

  // Derive page title from pathname if not passed explicitly
  const pageTitle = title || (pathname === '/dashboard' ? 'لوحة القيادة' : '');

  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.85rem 1.5rem',
      backgroundColor: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: 'var(--shadow-sm)',
    }}>
      {/* Page Title */}
      <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>{pageTitle}</h2>

      {/* User Area - Clean and ordinary for guests, details for logged-in admin */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {isGuest ? null : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Avatar */}
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.85rem',
            }}>
              {user?.full_name?.[0] || user?.email?.[0]?.toUpperCase() || '?'}
            </div>

            {/* Name & Role */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{user?.full_name || user?.email}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {ROLE_LABELS[user?.role || ''] || user?.role}
              </span>
            </div>

            {/* Logout */}
            <button
              onClick={signOut}
              title="تسجيل الخروج"
              style={{
                padding: '0.35rem 0.65rem',
                backgroundColor: 'transparent',
                color: 'var(--danger)',
                border: '1px solid var(--danger)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
                transition: 'var(--transition)',
              }}
            >
              خروج
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
