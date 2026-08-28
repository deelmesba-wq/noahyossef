'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

type FieldType = 'text' | 'number' | 'date' | 'dropdown' | 'textarea' | 'checkbox';
type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string; // comma-separated for dropdowns
};

const FIELD_TYPES: { value: FieldType; label: string; icon: string }[] = [
  { value: 'text', label: 'نص', icon: '✏️' },
  { value: 'number', label: 'رقم', icon: '🔢' },
  { value: 'date', label: 'تاريخ', icon: '📅' },
  { value: 'textarea', label: 'نص طويل', icon: '📝' },
  { value: 'dropdown', label: 'قائمة منسدلة', icon: '📋' },
  { value: 'checkbox', label: 'مربع اختيار', icon: '☑️' },
];

const ICONS = ['📁', '💼', '📊', '🏗️', '📦', '💰', '📄', '🗂️', '📌', '🔖', '🚀', '💡', '🎯', '⚡', '🔧'];

const emptyField = (): FieldDef => ({
  name: '',
  label: '',
  type: 'text',
  required: false,
  options: '',
});

export default function NewModulePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [moduleForm, setModuleForm] = useState({ name: '', icon: '📁', is_guest_visible: false });
  const [fields, setFields] = useState<FieldDef[]>([emptyField()]);

  const addField = () => setFields(prev => [...prev, emptyField()]);
  const removeField = (i: number) => setFields(prev => prev.filter((_, idx) => idx !== i));

  const updateField = (i: number, key: keyof FieldDef, value: any) => {
    setFields(prev => {
      const updated = [...prev];
      updated[i] = { ...updated[i], [key]: value };
      // Auto-generate name from label (slugify)
      if (key === 'label') {
        updated[i].name = value
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/[^\w_]/g, '') || `field_${i}`;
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

    const moduleId = `custom_${Date.now()}`;
    const fieldsSchema = fields.map(f => ({
      name: f.name || `field_${Math.random().toString(36).slice(2)}`,
      label: f.label,
      type: f.type,
      required: f.required,
      options: f.type === 'dropdown' ? f.options?.split(',').map(s => s.trim()).filter(Boolean) : undefined,
    }));

    const { error } = await supabase.from('modules').insert([{
      id: moduleId,
      name: moduleForm.name,
      icon: moduleForm.icon,
      type: 'custom',
      is_active: true,
      is_guest_visible: moduleForm.is_guest_visible,
      order_index: 999,
      fields_schema: fieldsSchema,
    }]);

    if (error) {
      alert('خطأ في إنشاء القسم: ' + error.message);
    } else {
      router.push('/dashboard/settings/modules');
    }
    setSaving(false);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1>إنشاء قسم مخصص</h1>
        <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>حدد اسم القسم وعرّف الحقول التي يحتاجها.</p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Section 1: Basic Info */}
        <div className="card p-4">
          <h2 style={{ marginBottom: '1.25rem', fontSize: '1rem' }}>معلومات القسم</h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={fieldGroup}>
              <label style={labelStyle}>اسم القسم <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input
                required
                value={moduleForm.name}
                onChange={e => setModuleForm(p => ({ ...p, name: e.target.value }))}
                placeholder="مثال: المتابعات"
                style={inputStyle}
              />
            </div>

            <div style={fieldGroup}>
              <label style={labelStyle}>أيقونة القسم</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                {ICONS.map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setModuleForm(p => ({ ...p, icon }))}
                    style={{
                      width: '36px', height: '36px', fontSize: '1.25rem', border: '2px solid',
                      borderColor: moduleForm.icon === icon ? 'var(--primary)' : 'var(--border)',
                      borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                      backgroundColor: moduleForm.icon === icon ? 'var(--primary-light)' : 'transparent',
                    }}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="guest_visible"
              checked={moduleForm.is_guest_visible}
              onChange={e => setModuleForm(p => ({ ...p, is_guest_visible: e.target.checked }))}
              style={{ width: 'auto' }}
            />
            <label htmlFor="guest_visible" style={{ cursor: 'pointer', userSelect: 'none' }}>
              السماح للزوار بمشاهدة هذا القسم (للعرض العام)
            </label>
          </div>
        </div>

        {/* Section 2: Fields Builder */}
        <div className="card p-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1rem' }}>تعريف الحقول ({fields.length})</h2>
            <button type="button" onClick={addField} style={addBtnStyle}>+ حقل جديد</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {fields.map((field, i) => (
              <div key={i} style={{
                border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                padding: '1rem', backgroundColor: 'var(--background)',
                display: 'flex', flexDirection: 'column', gap: '0.75rem'
              }}>
                {/* Field Row Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    حقل #{i + 1}
                  </span>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button type="button" onClick={() => moveField(i, 'up')} disabled={i === 0} style={iconBtnStyle}>↑</button>
                    <button type="button" onClick={() => moveField(i, 'down')} disabled={i === fields.length - 1} style={iconBtnStyle}>↓</button>
                    <button type="button" onClick={() => removeField(i)} disabled={fields.length === 1} style={{ ...iconBtnStyle, color: 'var(--danger)', borderColor: 'var(--danger)' }}>✕</button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div style={fieldGroup}>
                    <label style={labelStyle}>اسم الحقل (ظاهر) *</label>
                    <input
                      required
                      value={field.label}
                      onChange={e => updateField(i, 'label', e.target.value)}
                      placeholder="مثال: اسم المشروع"
                      style={inputStyle}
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
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', userSelect: 'none' }}>
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={e => updateField(i, 'required', e.target.checked)}
                        style={{ width: 'auto' }}
                      />
                      <span style={labelStyle}>حقل إلزامي</span>
                    </label>
                  </div>
                </div>

                {/* Dropdown options */}
                {field.type === 'dropdown' && (
                  <div style={fieldGroup}>
                    <label style={labelStyle}>خيارات القائمة (افصل بين الخيارات بفاصلة)</label>
                    <input
                      value={field.options || ''}
                      onChange={e => updateField(i, 'options', e.target.value)}
                      placeholder="نشط, متوقف, مكتمل"
                      style={inputStyle}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '0.75rem 2rem',
              backgroundColor: 'var(--primary)', color: 'white',
              border: 'none', borderRadius: 'var(--radius-md)',
              fontWeight: 700, fontSize: '1rem', cursor: saving ? 'wait' : 'pointer',
            }}
          >
            {saving ? 'جاري الحفظ...' : '✅ إنشاء القسم'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'var(--surface-hover)', color: 'var(--text-strong)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
              fontWeight: 600, cursor: 'pointer',
            }}
          >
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
