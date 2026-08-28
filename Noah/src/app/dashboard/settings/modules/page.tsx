'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function ModulesSettingsPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) { router.replace('/dashboard'); return; }
    fetchModules();
  }, [isAdmin]);

  const fetchModules = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('modules').select('*').order('order_index', { ascending: true });
    if (data) setModules(data);
    setLoading(false);
  };

  const toggle = async (id: string, current: boolean, field: 'is_active' | 'is_guest_visible') => {
    const { error } = await supabase.from('modules').update({ [field]: !current }).eq('id', id);
    if (!error) setModules(prev => prev.map(m => m.id === id ? { ...m, [field]: !current } : m));
    else alert('خطأ في تحديث القسم');
  };

  const moveModule = async (index: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= modules.length) return;
    const updated = [...modules];
    const tempOrder = updated[index].order_index;
    updated[index] = { ...updated[index], order_index: updated[target].order_index };
    updated[target] = { ...updated[target], order_index: tempOrder };
    setModules(updated);
    await supabase.from('modules').upsert([
      { id: updated[index].id, order_index: updated[index].order_index },
      { id: updated[target].id, order_index: updated[target].order_index },
    ]);
  };

  const deleteModule = async (id: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف قسم "${name}"؟\nسيتم حذف جميع السجلات المرتبطة به أيضاً.`)) return;
    setDeletingId(id);
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (!error) {
      setModules(prev => prev.filter(m => m.id !== id));
    } else {
      alert('حدث خطأ أثناء حذف القسم');
    }
    setDeletingId(null);
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
      جاري التحميل...
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1>إدارة الأقسام</h1>
          <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
            {modules.length} قسم · اسحب لإعادة الترتيب أو استخدم أسهم الترتيب
          </p>
        </div>
        <Link
          href="/dashboard/settings/modules/new"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            backgroundColor: 'var(--primary)', color: 'white',
            padding: '0.55rem 1.1rem', borderRadius: 'var(--radius-md)',
            fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none',
          }}
        >
          + إنشاء قسم مخصص
        </Link>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', backgroundColor: 'var(--surface-hover)' }}>
              <th style={{ padding: '0.85rem 1rem' }}>الترتيب</th>
              <th style={{ padding: '0.85rem 1rem' }}>القسم</th>
              <th style={{ padding: '0.85rem 1rem' }}>النوع</th>
              <th style={{ padding: '0.85rem 1rem' }}>ظهور داخلي</th>
              <th style={{ padding: '0.85rem 1rem' }}>ظهور للزوار</th>
              <th style={{ padding: '0.85rem 1rem' }}>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {modules.map((mod, i) => (
              <tr
                key={mod.id}
                style={{ borderBottom: '1px solid var(--border)', opacity: deletingId === mod.id ? 0.5 : 1, transition: 'opacity 0.2s' }}
              >
                {/* Order Buttons */}
                <td style={{ padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button onClick={() => moveModule(i, 'up')} disabled={i === 0}
                      style={{ padding: '0.25rem 0.45rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: i === 0 ? 'not-allowed' : 'pointer', opacity: i === 0 ? 0.4 : 1 }}>↑</button>
                    <button onClick={() => moveModule(i, 'down')} disabled={i === modules.length - 1}
                      style={{ padding: '0.25rem 0.45rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: i === modules.length - 1 ? 'not-allowed' : 'pointer', opacity: i === modules.length - 1 ? 0.4 : 1 }}>↓</button>
                  </div>
                </td>

                {/* Name */}
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>
                  <Link href={`/dashboard/m/${mod.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{mod.icon}</span> {mod.name}
                  </Link>
                </td>

                {/* Type Badge */}
                <td style={{ padding: '0.85rem 1rem' }}>
                  <span style={{
                    padding: '0.2rem 0.55rem', borderRadius: 'var(--radius-full)', fontSize: '0.78rem', fontWeight: 600,
                    backgroundColor: mod.type === 'standard' ? 'var(--primary-light)' : '#f3f0ff',
                    color: mod.type === 'standard' ? 'var(--primary)' : '#7048e8',
                  }}>
                    {mod.type === 'standard' ? 'أساسي' : 'مخصص'}
                  </span>
                </td>

                {/* Toggle: Internal */}
                <td style={{ padding: '0.85rem 1rem' }}>
                  <button onClick={() => toggle(mod.id, mod.is_active, 'is_active')}
                    style={{
                      padding: '0.25rem 0.65rem', border: 'none', borderRadius: 'var(--radius-full)',
                      fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                      backgroundColor: mod.is_active ? 'var(--success-bg)' : 'var(--danger-bg)',
                      color: mod.is_active ? 'var(--success)' : 'var(--danger)',
                    }}>
                    {mod.is_active ? '● ظاهر' : '○ مخفي'}
                  </button>
                </td>

                {/* Toggle: Guest */}
                <td style={{ padding: '0.85rem 1rem' }}>
                  <button onClick={() => toggle(mod.id, mod.is_guest_visible, 'is_guest_visible')}
                    style={{
                      padding: '0.25rem 0.65rem', border: 'none', borderRadius: 'var(--radius-full)',
                      fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                      backgroundColor: mod.is_guest_visible ? 'var(--success-bg)' : 'var(--surface-hover)',
                      color: mod.is_guest_visible ? 'var(--success)' : 'var(--text-muted)',
                    }}>
                    {mod.is_guest_visible ? '🌐 مسموح' : '🔒 مقيد'}
                  </button>
                </td>

                {/* Actions */}
                <td style={{ padding: '0.85rem 1rem', display: 'flex', gap: '0.5rem' }}>
                  {mod.type === 'custom' && (
                    <>
                      <Link
                        href={`/dashboard/settings/modules/edit/${mod.id}`}
                        style={{
                          padding: '0.3rem 0.65rem', border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', color: 'var(--text-strong)',
                        }}>
                        تعديل
                      </Link>
                      <button
                        onClick={() => deleteModule(mod.id, mod.name)}
                        disabled={deletingId === mod.id}
                        style={{
                          padding: '0.3rem 0.65rem', border: '1px solid var(--danger)',
                          color: 'var(--danger)', borderRadius: 'var(--radius-sm)',
                          background: 'transparent', cursor: 'pointer', fontSize: '0.8rem',
                        }}>
                        حذف
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
