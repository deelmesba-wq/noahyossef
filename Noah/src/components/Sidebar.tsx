'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import SecretLoginTrigger from '@/components/SecretLoginTrigger';

export default function Sidebar({ modules }: { modules: any[] }) {
  const { isAdmin, isGuest } = useAuth();
  const pathname = usePathname();

  const linkStyle = (href: string) => ({
    padding: '0.6rem 0.75rem',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    fontSize: '0.95rem',
    fontWeight: pathname === href ? 600 : 400,
    backgroundColor: pathname === href ? 'var(--primary-light)' : 'transparent',
    color: pathname === href ? 'var(--primary)' : 'var(--foreground)',
    transition: 'var(--transition)',
  });

  return (
    <aside style={{
      width: '260px',
      backgroundColor: 'var(--surface)',
      borderLeft: '1px solid var(--border)',
      height: '100vh',
      position: 'fixed',
      top: 0,
      right: 0,
      padding: '1.25rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.25rem',
      overflowY: 'auto',
      zIndex: 100,
    }}>
      {/* Logo with secret login trigger for guest mode */}
      <div style={{
        fontSize: '1.5rem',
        fontWeight: 800,
        color: 'var(--primary)',
        marginBottom: '1.5rem',
        padding: '0 0.5rem',
      }}>
        {isGuest ? (
          <SecretLoginTrigger>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🌊</span> نوح
            </div>
          </SecretLoginTrigger>
        ) : (
          <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'inherit' }}>
            <span>🌊</span> نوح
          </Link>
        )}
      </div>

      {/* Dashboard Home */}
      <Link href="/dashboard" style={linkStyle('/dashboard')}>
        <span>🏠</span> لوحة القيادة
      </Link>

      {/* Divider */}
      {modules.length > 0 && (
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', padding: '0.75rem 0.75rem 0.25rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          الأقسام
        </p>
      )}

      {/* Dynamic Modules */}
      {modules.map(module => (
        <Link
          key={module.id}
          href={`/dashboard/m/${module.id}`}
          style={linkStyle(`/dashboard/m/${module.id}`)}
        >
          <span>{module.icon}</span>
          {module.name}
        </Link>
      ))}

      {/* Admin Section */}
      {isAdmin && (
        <>
          <div style={{ borderTop: '1px solid var(--border)', margin: '0.75rem 0' }} />
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', padding: '0 0.75rem 0.25rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            الإعدادات
          </p>
          <Link href="/dashboard/settings/modules" style={linkStyle('/dashboard/settings/modules')}>
            <span>⚙️</span> إدارة الأقسام
          </Link>
          <Link href="/dashboard/settings/users" style={linkStyle('/dashboard/settings/users')}>
            <span>👥</span> المستخدمون
          </Link>
          <Link href="/dashboard/settings/profile" style={linkStyle('/dashboard/settings/profile')}>
            <span>👤</span> حسابي
          </Link>
        </>
      )}

      {!isGuest && !isAdmin && (
        <>
          <div style={{ borderTop: '1px solid var(--border)', margin: '0.75rem 0' }} />
          <Link href="/dashboard/settings/profile" style={linkStyle('/dashboard/settings/profile')}>
            <span>👤</span> حسابي
          </Link>
        </>
      )}
    </aside>
  );
}
