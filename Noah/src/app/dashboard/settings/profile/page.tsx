'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function ProfileSettingsPage() {
  const { user, isGuest } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isGuest) {
      router.replace('/dashboard');
      return;
    }
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
    }
  }, [user, isGuest, router]);

  // Update Profile Info (Full Name & Email)
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setProfileLoading(true);

    try {
      // 1. Update Auth Email if changed
      if (email !== user?.email) {
        const { error: emailError } = await supabase.auth.updateUser({ email });
        if (emailError) throw emailError;
      }

      // 2. Update profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName, email })
        .eq('id', user?.id);

      if (profileError) throw profileError;

      setMessage({ type: 'success', text: 'تم تحديث بيانات الحساب بنجاح!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'حدث خطأ أثناء تحديث البيانات' });
    } finally {
      setProfileLoading(false);
    }
  };

  // Update Password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'كلمتا المرور غير متطابقتين' });
      return;
    }

    setPasswordLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setMessage({ type: 'success', text: 'تم تغيير كلمة المرور بنجاح! احتفظ بها في مكان آمن.' });
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'حدث خطأ أثناء تغيير كلمة المرور' });
    } finally {
      setPasswordLoading(false);
    }
  };

  if (isGuest) return null;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '640px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1>إعدادات حسابي</h1>
        <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
          تعديل البيانات الشخصية وكلمة المرور لحساب الأدمن
        </p>
      </div>

      {message && (
        <div style={{
          padding: '0.85rem 1rem',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          fontSize: '0.9rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: message.type === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
          color: message.type === 'success' ? 'var(--success)' : 'var(--danger)',
          border: `1px solid ${message.type === 'success' ? 'var(--success)' : 'var(--danger)'}`,
        }}>
          <span>{message.type === 'success' ? '✅' : '⚠️'}</span>
          {message.text}
        </div>
      )}

      {/* ── 1. Update Name & Email ───────────────────────────── */}
      <div className="card p-4" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1.25rem' }}>👤 البيانات الأساسية</h2>
        <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={fieldGroup}>
            <label style={labelStyle}>الاسم الكامل</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="مثال: المدير العام"
              style={inputStyle}
            />
          </div>

          <div style={fieldGroup}>
            <label style={labelStyle}>البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              style={inputStyle}
            />
          </div>

          <div style={fieldGroup}>
            <label style={labelStyle}>الرتبة في النظام</label>
            <input
              type="text"
              disabled
              value={user?.role || 'admin'}
              style={{ ...inputStyle, backgroundColor: 'var(--surface-hover)', cursor: 'not-allowed' }}
            />
          </div>

          <button
            type="submit"
            disabled={profileLoading}
            style={{
              marginTop: '0.5rem',
              padding: '0.65rem 1.5rem',
              backgroundColor: 'var(--primary)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontWeight: 700,
              cursor: profileLoading ? 'wait' : 'pointer',
              alignSelf: 'flex-start',
            }}
          >
            {profileLoading ? 'جاري الحفظ...' : 'حفظ البيانات'}
          </button>
        </form>
      </div>

      {/* ── 2. Update Password ───────────────────────────────── */}
      <div className="card p-4">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1.25rem' }}>🔑 تغيير كلمة المرور</h2>
        <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={fieldGroup}>
            <label style={labelStyle}>كلمة المرور الجديدة</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="••••••••"
              style={inputStyle}
            />
          </div>

          <div style={fieldGroup}>
            <label style={labelStyle}>تأكيد كلمة المرور الجديدة</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={passwordLoading}
            style={{
              marginTop: '0.5rem',
              padding: '0.65rem 1.5rem',
              backgroundColor: '#2b8a3e',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontWeight: 700,
              cursor: passwordLoading ? 'wait' : 'pointer',
              alignSelf: 'flex-start',
            }}
          >
            {passwordLoading ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
          </button>
        </form>
      </div>
    </div>
  );
}

const fieldGroup: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.4rem' };
const labelStyle: React.CSSProperties = { fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' };
const inputStyle: React.CSSProperties = {
  padding: '0.65rem 0.85rem',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--border)',
  backgroundColor: 'var(--background)',
  fontFamily: 'inherit',
  fontSize: '0.9rem',
  outline: 'none',
};
