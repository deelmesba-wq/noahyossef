'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const DEMO_ACCOUNTS = [
  { email: 'admin@noah.demo', label: 'مدير النظام', role: 'Admin', color: '#c92a2a' },
  { email: 'manager@noah.demo', label: 'مدير المشاريع', role: 'Manager', color: '#e67700' },
  { email: 'employee@noah.demo', label: 'موظف تنفيذي', role: 'Employee', color: '#2b8a3e' },
  { email: 'viewer@noah.demo', label: 'مراقب النظام', role: 'Viewer', color: '#6c757d' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEnvConfigured, setIsEnvConfigured] = useState(true);
  const router = useRouter();

  // Check Supabase URL configuration and active session
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('your-project')) {
      setIsEnvConfigured(false);
      setCheckingSession(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard');
      else setCheckingSession(false);
    }).catch(() => {
      setCheckingSession(false);
    });
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

      if (authError) {
        if (authError.message.includes('Failed to fetch') || authError.message.includes('fetch')) {
          setError('تعذر الاتصال بقاعدة بيانات Supabase. يرجى التأكد من ضبط ملف .env.local بمفاتيح مشروعك من Supabase.');
        } else if (authError.message === 'Invalid login credentials') {
          setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        } else {
          setError(authError.message);
        }
        setLoading(false);
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError('تعذر الاتصال بـ Supabase (Failed to fetch). تأكد من إنشاء ملف .env.local ووضع الرابط والمفتاح الصحيحين.');
      setLoading(false);
    }
  };

  const loginAsDemo = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    setEmail(demoEmail);
    const pass = demoEmail.includes('admin') ? 'Admin@12345'
      : demoEmail.includes('manager') ? 'Manager@12345'
      : demoEmail.includes('employee') ? 'Employee@12345'
      : 'Viewer@12345';
    setPassword(pass);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: demoEmail, password: pass });
      if (authError) {
        if (authError.message.includes('Failed to fetch') || authError.message.includes('fetch')) {
          setError('تعذر الاتصال بقاعدة البيانات. تأكد من ربط ملف .env.local بمشروع Supabase الخاص بك.');
        } else {
          setError('الحساب التجريبي غير موجود بعد. هل قمت بإنشائه في Supabase؟');
        }
        setLoading(false);
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      setError('تعذر الاتصال بقاعدة البيانات. تحقق من ملف .env.local');
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--background)' }}>
        <div style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTop: '3px solid var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', minHeight: '100vh', backgroundColor: 'var(--background)',
      backgroundImage: 'radial-gradient(ellipse at 70% 10%, rgba(67,97,238,0.08) 0%, transparent 60%)',
    }}>
      {/* Left Panel - Form */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.25rem' }}>🌊</div>
            <h1 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '0.25rem' }}>نوح</h1>
            <p className="text-muted text-sm">تسجيل الدخول للنظام</p>
          </div>

          {/* Alert if .env.local is missing */}
          {!isEnvConfigured && (
            <div style={{
              padding: '1rem', backgroundColor: 'var(--warning-bg)', color: '#92400e',
              borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.85rem',
              border: '1px solid var(--warning)', lineHeight: 1.6,
            }}>
              <strong>⚠️ تنبيه مهم:</strong> لم يتم ربط مشروع Supabase بعد في ملف <code>.env.local</code>.
              <div style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
                1. أنشئ ملفاً باسم <code>.env.local</code> داخل مجلد المشروع.<br />
                2. ضع فيه رابط مشروعك ومفتاح anon من Supabase.<br />
                3. أعد تشغيل <code>npm run dev</code>.
              </div>
            </div>
          )}

          {/* Form Card */}
          <div className="card p-4 animate-fade-in" style={{ padding: '2rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', textAlign: 'center' }}>تسجيل الدخول</h2>

            {error && (
              <div style={{
                padding: '0.85rem', backgroundColor: 'var(--danger-bg)', color: 'var(--danger)',
                borderRadius: 'var(--radius-md)', marginBottom: '1.25rem', fontSize: '0.85rem',
                border: '1px solid var(--danger)', lineHeight: 1.5,
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>البريد الإلكتروني</label>
                <input
                  type="email" required value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@noah.demo"
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>كلمة المرور</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'} required value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{ ...inputStyle, paddingLeft: '2.5rem' }}
                  />
                  <button
                    type="button" onClick={() => setShowPassword(p => !p)}
                    style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {showPassword ? '🙈' : '👁'}
                  </button>
                </div>
              </div>

              <button
                type="submit" disabled={loading}
                style={{
                  marginTop: '0.5rem', padding: '0.8rem', backgroundColor: 'var(--primary)',
                  color: 'white', border: 'none', borderRadius: 'var(--radius-md)',
                  fontWeight: 700, fontSize: '1rem', cursor: loading ? 'wait' : 'pointer',
                  transition: 'var(--transition)', opacity: loading ? 0.8 : 1,
                }}>
                {loading ? 'جاري التحقق والاتصال...' : 'دخول →'}
              </button>
            </form>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.5rem 0' }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }} />
              <span className="text-muted text-sm">حسابات تجريبية</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }} />
            </div>

            {/* Demo Accounts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {DEMO_ACCOUNTS.map(acc => (
                <button
                  key={acc.email}
                  onClick={() => loginAsDemo(acc.email)}
                  disabled={loading}
                  style={{
                    padding: '0.6rem 0.5rem', border: `1px solid ${acc.color}33`,
                    borderRadius: 'var(--radius-md)', background: `${acc.color}0d`,
                    cursor: 'pointer', textAlign: 'right', transition: 'var(--transition)',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = `${acc.color}1a`)}
                  onMouseLeave={e => (e.currentTarget.style.background = `${acc.color}0d`)}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: acc.color }}>{acc.role}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{acc.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Back link */}
          <p style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <Link href="/" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              ← العودة للرئيسية
            </Link>
          </p>
        </div>
      </div>

      {/* Right Panel */}
      <div style={{
        width: '420px', flexShrink: 0,
        background: 'linear-gradient(135deg, var(--primary) 0%, #7048e8 100%)',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: '3rem 2rem', color: 'white',
        borderRadius: '0 0 0 var(--radius-lg)',
      }}
        className="login-panel"
      >
        <div style={{ textAlign: 'center', maxWidth: '280px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>🌊</div>
          <h2 style={{ color: 'white', fontSize: '1.75rem', marginBottom: '1rem' }}>نظام نوح</h2>
          <p style={{ opacity: 0.85, lineHeight: 1.7, fontSize: '0.95rem' }}>
            منصة إدارة شخصية مرنة تتيح لك بناء نظامك الخاص بأقسام وحقول مخصصة دون قيود.
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .login-panel { display: none !important; }
        }
      `}</style>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '0.75rem', borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border)', backgroundColor: 'var(--background)',
  fontFamily: 'inherit', fontSize: '0.95rem', width: '100%',
  outline: 'none', transition: 'border-color 0.2s',
};
