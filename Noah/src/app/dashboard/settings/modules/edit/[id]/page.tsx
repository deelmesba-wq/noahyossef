'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

type FieldType = 'text' | 'number' | 'date' | 'dropdown' | 'textarea' | 'checkbox';
type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string;
};

const FIELD_TYPES: { value: FieldType; label: string; icon: string }[] = [
  { value: 'text', label: 'نص', icon: '✏️' },
  { value: 'number', label: 'رقم', icon: '🔢' },
  { value: 'date', label: 'تاريخ', icon: '📅' },
  { value: 'textarea', label: 'نص طويل', icon: '📝' },
  { value: 'dropdown', label: 'قائمة منسدلة', icon: '📋' },
  { value: 'checkbox', label: 'مربع اختيار', icon: '☑️' },
];

const ICONS = ['📁', '💼', '📊', '🏗️', '📦', '💰', '📄', '🗂️', '📌', '🔖', '🚀', '💡', '🎯', '⚡', '🔧', '🌐', '📈', '🏆', '📮', '🔑'];

const emptyField = (): FieldDef => ({ name: '', label: '', type: 'text', required: false, options: '' });

export default function EditModulePage() {
  const params = useParams();
  const moduleId = params.id as string;
  const router = useRouter();
  const { isAdmin } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [moduleForm, setModuleForm] = useState({ name: '', icon: '📁', is_guest_visible: false });
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [originalType, setOriginalType] = useState('');

  const fetchModule = useCallback(async () => {
    if (!moduleId) return;
    const { data, error } = await supabase.from('modules').select('*').eq('id', moduleId).single();
    if (error || !data) { router.replace('/dashboard/settings/modules'); return; }
    if (data.type !== 'custom') { alert('لا يمكن تعديل الأقسام الأساسية'); router.replace('/dashboard/settings/modules'); return; }

    setModuleForm({ name: data.name, icon: data.icon || '📁', is_guest_visible: data.is_guest_visible });
    setOriginalType(data.type);

    // Parse fields_schema: convert options array back to comma string for editing
    const parsed = (data.fields_schema || []).map((f: any) => ({
      name: f.name,
      label: f.label,
      type: f.type as FieldType,
      required: f.required || false,
      options: Array.isArray(f.options) ? f.options.join(', ') : (f.options || ''),
    }));
    setFields(parsed.length > 0 ? parsed : [emptyField()]);
    setLoading(false);
  }, [moduleId]);

  useEffect(() => {
    if (!isAdmin) { router.replace('/dashboard'); return; }
    fetchModule();
  }, [isAdmin, fetchModule]);

  const addField = () => setFields(prev => [...prev, emptyField()]);
  const removeField = (i: number) => setFields(prev => prev.filter((_, idx) => idx !== i));

  const updateField = (i: number, key: keyof FieldDef, value: any) => {
    setFields(prev => {
      const updated = [...prev];
      updated[i] = { ...updated[i], [key]: value };
      if (key === 'label') {
        updated[i].name = value.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^\w_]/g, '') || `field_${i}`;
      }
      return updated;
    });
  };

  const moveField = (i: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? i - 1 : i + 1;
    if (target < 0 || target >= fields.length) return;
    const updated = [...fields];
    [updated[i], updated[target]] = [updated[target], updated[i]];
    setFields(updated);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleForm.name.trim()) return alert('يرجى إدخال اسم القسم');
    if (fields.some(f => !f.label.trim())) return alert('يرجى تعبئة اسم جميع الحقول');

    setSaving(true);
    const fieldsSchema = fields.map(f => ({
      name: f.name || `field_${Math.random().toString(36).slice(2)}`,
      label: f.label,
      type: f.type,
      required: f.required,
      options: f.type === 'dropdown' ? f.options?.split(',').map(s => s.trim()).filter(Boolean) : undefined,
    }));

    const { error } = await supabase.from('modules').update({
      name: moduleForm.name,
      icon: moduleForm.icon,
      is_guest_visible: moduleForm.is_guest_visible,
      fields_schema: fieldsSchema,
    }).eq('id', moduleId);

    if (error) {
      alert('خطأ في الحفظ: ' + error.message);
    } else {
      router.push('/dashboard/settings/modules');
    }
    setSaving(false);
  };

  if (loading) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>جاري تحميل بيانات القسم...</div>;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1>تعديل القسم</h1>
        <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
          معرّف القسم: <code style={{ backgroundColor: 'var(--surface-hover)', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.82rem' }}>{moduleId}</code>
          {' · '}لا يمكن تغيير المعرّف بعد الإنشاء
        </p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Basic Info */}
        <div className="card p-4">
          <h2 style={{ fontSize: '1rem', marginBottom: '1.25rem' }}>معلومات القسم</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={fieldGroup}>
              <label style={labelStyle}>اسم القسم *</label>
              <input
                required value={moduleForm.name}
                onChange={e => setModuleForm(p => ({ ...p, name: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div style={fieldGroup}>
              <label style={labelStyle}>الأيقونة</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                {ICONS.map(icon => (
                  <button key={icon} type="button" onClick={() => setModuleForm(p => ({ ...p, icon }))}
                    style={{
                      width: '36px', height: '36px', fontSize: '1.2rem', border: '2px solid',
                      borderColor: moduleForm.icon === icon ? 'var(--primary)' : 'var(--border)',
                      borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                      backgroundColor: moduleForm.icon === icon ? 'var(--primary-light)' : 'transparent',
                    }}>
                    {icon}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" id="guest_visible" checked={moduleForm.is_guest_visible}
              onChange={e => setModuleForm(p => ({ ...p, is_guest_visible: e.target.checked }))}
              style={{ width: 'auto' }}
            />
            <label htmlFor="guest_visible" style={{ cursor: 'pointer', userSelect: 'none' }}>
              السماح للزوار بمشاهدة هذا القسم
            </label>
          </div>
        </div>

        {/* Fields Builder */}
        <div className="card p-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1rem' }}>تعريف الحقول ({fields.length})</h2>
              <p className="text-muted text-sm" style={{ marginTop: '0.2rem' }}>⚠️ تعديل الحقول لا يؤثر على السجلات الموجودة</p>
            </div>
            <button type="button" onClick={addField} style={addBtnStyle}>+ حقل جديد</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {fields.map((field, i) => (
              <div key={i} style={{
                border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                padding: '1rem', backgroundColor: 'var(--background)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-muted)' }}>حقل #{i + 1}</span>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button type="button" onClick={() => moveField(i, 'up')} disabled={i === 0} style={iconBtnStyle}>↑</button>
                    <button type="button" onClick={() => moveField(i, 'down')} disabled={i === fields.length - 1} style={iconBtnStyle}>↓</button>
                    <button type="button" onClick={() => removeField(i)} disabled={fields.length === 1}
                      style={{ ...iconBtnStyle, color: 'var(--danger)', borderColor: 'var(--danger)' }}>✕</button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div style={fieldGroup}>
                    <label style={labelStyle}>اسم الحقل (ظاهر) *</label>
                    <input required value={field.label}
                      onChange={e => updateField(i, 'label', e.target.value)}
                      placeholder="مثال: اسم المشروع" style={inputStyle}
                    />
                  </div>
                  <div style={fieldGroup}>
                    <label style={labelStyle}>نوع الحقل</label>
                    <select value={field.type} onChange={e => updateField(i, 'type', e.target.value)} style={inputStyle}>
                      {FIELD_TYPES.map(ft => (
                        <option key={ft.value} value={ft.value}>{ft.icon} {ft.label}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ ...fieldGroup, justifyContent: 'center', marginTop: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={field.required}
                        onChange={e => updateField(i, 'required', e.target.checked)}
                        style={{ width: 'auto' }}
                      />
                      <span style={labelStyle}>إلزامي</span>
                    </label>
                  </div>
                </div>

                {field.type === 'dropdown' && (
                  <div style={{ ...fieldGroup, marginTop: '0.75rem' }}>
                    <label style={labelStyle}>خيارات القائمة (افصل بفاصلة)</label>
                    <input value={field.options || ''} onChange={e => updateField(i, 'options', e.target.value)}
                      placeholder="نشط, متوقف, مكتمل" style={inputStyle}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button type="submit" disabled={saving} style={{
            padding: '0.75rem 2rem', backgroundColor: 'var(--primary)', color: 'white',
            border: 'none', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '1rem',
            cursor: saving ? 'wait' : 'pointer',
          }}>
            {saving ? 'جاري الحفظ...' : '💾 حفظ التعديلات'}
          </button>
          <button type="button" onClick={() => router.back()} style={{
            padding: '0.75rem 1.5rem', backgroundColor: 'var(--surface-hover)',
            color: 'var(--text-strong)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)', fontWeight: 600, cursor: 'pointer',
          }}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}

const fieldGroup: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.4rem' };
const labelStyle: React.CSSProperties = { fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' };
const inputStyle: React.CSSProperties = {
  padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--border)', backgroundColor: 'var(--surface)',
  fontFamily: 'inherit', fontSize: '0.9rem',
};
const addBtnStyle: React.CSSProperties = {
  padding: '0.4rem 0.9rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)',
  border: '1px solid var(--primary)', borderRadius: 'var(--radius-sm)',
  fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
};
const iconBtnStyle: React.CSSProperties = {
  width: '28px', height: '28px', border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', fontSize: '0.8rem',
};
