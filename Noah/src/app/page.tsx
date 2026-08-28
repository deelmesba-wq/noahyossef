'use client';
import Link from 'next/link';
import SecretLoginTrigger from '@/components/SecretLoginTrigger';

export default function Home() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)', display: 'flex', flexDirection: 'column' }}>
      {/* ── Navbar ─────────────────────────────────────────── */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '1.25rem 2rem', borderBottom: '1px solid var(--border)',
        backgroundColor: 'var(--surface)',
      }}>
        {/* Logo with Secret Login Gesture */}
        <SecretLoginTrigger>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '1.25rem', color: 'var(--primary)' }}>
            🌊 نوح
          </div>
        </SecretLoginTrigger>

        <nav>
          <Link href="/dashboard" style={{
            color: 'var(--foreground)',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}>
            الأقسام
          </Link>
        </nav>
      </header>

      {/* ── Main Content ───────────────────────────────────── */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        padding: '4rem 1.5rem',
      }}>
        <div style={{ maxWidth: '650px' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '1.25rem' }}>🌊</div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800, marginBottom: '1rem', color: 'var(--text-strong)' }}>
            منظومة نوح
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '2.5rem' }}>
            نظام بسيط ومرن لإدارة واستعراض البيانات والمحتوى.
          </p>

          <Link href="/dashboard" style={{
            backgroundColor: 'var(--primary)',
            color: 'white',
            padding: '0.75rem 2rem',
            borderRadius: 'var(--radius-md)',
            fontWeight: 700,
            fontSize: '0.95rem',
            textDecoration: 'none',
            display: 'inline-block',
            transition: 'var(--transition)',
          }}>
            الدخول إلى الأقسام
          </Link>
        </div>
      </main>

      {/* ── Minimal Footer ─────────────────────────────────── */}
      <footer style={{
        textAlign: 'center',
        padding: '1.5rem',
        borderTop: '1px solid var(--border)',
        color: 'var(--text-muted)',
        fontSize: '0.85rem',
      }}>
        <SecretLoginTrigger>
          <span>🌊</span>
        </SecretLoginTrigger>
        {' '}نوح
      </footer>
    </div>
  );
}
