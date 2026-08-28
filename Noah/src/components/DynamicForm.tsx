'use client';
import { useState } from 'react';

type FieldSchema = {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'dropdown' | 'textarea' | 'checkbox';
  required?: boolean;
  options?: string[];
};

export default function DynamicForm({
  schema,
  initialData = {},
  onSubmit,
  onCancel,
  submitLabel = 'حفظ',
}: {
  schema: FieldSchema[];
  initialData?: Record<string, any>;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  submitLabel?: string;
}) {
  const [formData, setFormData] = useState<Record<string, any>>(initialData);

  const handleChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        {schema.map(field => (
          <div
            key={field.name}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              gridColumn: field.type === 'textarea' ? '1 / -1' : 'auto',
            }}
          >
            <label style={{ fontWeight: 600, fontSize: '0.875rem' }}>
              {field.label} {field.required && <span style={{ color: 'var(--danger)' }}>*</span>}
            </label>

            {field.type === 'text' && (
              <input
                type="text"
                required={field.required}
                value={formData[field.name] ?? ''}
                onChange={e => handleChange(field.name, e.target.value)}
                style={inputStyle}
              />
            )}

            {field.type === 'number' && (
              <input
                type="number"
                required={field.required}
                value={formData[field.name] ?? ''}
                onChange={e => handleChange(field.name, e.target.value === '' ? '' : Number(e.target.value))}
                style={inputStyle}
              />
            )}

            {field.type === 'date' && (
              <input
                type="date"
                required={field.required}
                value={formData[field.name] ?? ''}
                onChange={e => handleChange(field.name, e.target.value)}
                style={inputStyle}
              />
            )}

            {field.type === 'textarea' && (
              <textarea
                required={field.required}
                value={formData[field.name] ?? ''}
                onChange={e => handleChange(field.name, e.target.value)}
                style={{ ...inputStyle, minHeight: '90px', resize: 'vertical' }}
              />
            )}

            {field.type === 'dropdown' && (
              <select
                required={field.required}
                value={formData[field.name] ?? ''}
                onChange={e => handleChange(field.name, e.target.value)}
                style={inputStyle}
              >
                <option value="">اختر...</option>
                {field.options?.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}

            {field.type === 'checkbox' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginTop: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(formData[field.name])}
                  onChange={e => handleChange(field.name, e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.875rem' }}>تفعيل / نعم</span>
              </label>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
        <button
          type="submit"
          style={{
            ...btnStyle,
            backgroundColor: 'var(--primary)',
            color: 'white',
          }}
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={{
            ...btnStyle,
            backgroundColor: 'var(--surface-hover)',
            color: 'var(--text-strong)',
            border: '1px solid var(--border)',
          }}
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}

const inputStyle = {
  padding: '0.65rem 0.85rem',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--border)',
  backgroundColor: 'var(--background)',
  fontFamily: 'inherit',
  fontSize: '0.9rem',
  outline: 'none',
};

const btnStyle = {
  padding: '0.6rem 1.4rem',
  borderRadius: 'var(--radius-sm)',
  border: 'none',
  fontWeight: 700,
  fontSize: '0.9rem',
  cursor: 'pointer',
};
