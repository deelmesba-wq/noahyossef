'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DynamicForm from '@/components/DynamicForm';
import TagSelector from '@/components/TagSelector';

export default function ModulePage() {
  const params = useParams();
  const moduleId = params.moduleId as string;
  const { isGuest, isAuthenticated } = useAuth();

  const [moduleDef, setModuleDef] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [recordTags, setRecordTags] = useState<Record<string, any[]>>({});
  const [allTags, setAllTags] = useState<any[]>([]);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    if (!moduleId) return;
    setLoading(true);

    // Fetch module definition
    const { data: moduleData } = await supabase
      .from('modules').select('*').eq('id', moduleId).single();

    if (!moduleData) { setLoading(false); return; }
    setModuleDef(moduleData);

    // Fetch records with creator profile
    const { data: recordsData } = await supabase
      .from('records')
      .select('*, profiles(full_name, email)')
      .eq('module_id', moduleId)
      .order('created_at', { ascending: false });

    // Fetch all tags for filter
    const { data: tagsData } = await supabase.from('tags').select('*').order('name');
    if (tagsData) setAllTags(tagsData);

    if (recordsData) {
      setRecords(recordsData);

      // Fetch tags for all records in this module
      if (recordsData.length > 0) {
        const recordIds = recordsData.map((r: any) => r.id);
        const { data: tagLinks } = await supabase
          .from('record_tags')
          .select('record_id, tags(id, name, color)')
          .in('record_id', recordIds);

        const grouped: Record<string, any[]> = {};
        tagLinks?.forEach((link: any) => {
          if (!grouped[link.record_id]) grouped[link.record_id] = [];
          if (link.tags) grouped[link.record_id].push(link.tags);
        });
        setRecordTags(grouped);
      } else {
        setRecordTags({});
      }
    }

    setLoading(false);
  }, [moduleId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleAddRecord = async (formData: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase.from('records').insert([{
      module_id: moduleId,
      data: formData,
      created_by: session?.user?.id || null,
    }]);

    if (!error) {
      setShowAddForm(false);
      fetchAll();
    } else {
      alert('حدث خطأ أثناء إضافة السجل: ' + error.message);
    }
  };

  const handleUpdateRecord = async (formData: any) => {
    if (!editingRecord) return;
    const { error } = await supabase
      .from('records')
      .update({ data: formData, updated_at: new Date().toISOString() })
      .eq('id', editingRecord.id);

    if (!error) {
      setEditingRecord(null);
      fetchAll();
    } else {
      alert('حدث خطأ أثناء تعديل السجل: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    setDeletingId(id);
    const { error } = await supabase.from('records').delete().eq('id', id);
    if (!error) {
      setRecords(prev => prev.filter(r => r.id !== id));
    } else {
      alert('حدث خطأ أثناء الحذف');
    }
    setDeletingId(null);
  };

  // Export records to CSV
  const exportToCSV = () => {
    if (!moduleDef || filteredRecords.length === 0) return;
    const schema = moduleDef.fields_schema || [];
    const headers = [...schema.map((f: any) => `"${f.label.replace(/"/g, '""')}"`), '"تاريخ الإنشاء"'];
    
    const rows = filteredRecords.map(r => {
      const fieldValues = schema.map((f: any) => {
        const val = r.data?.[f.name] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      const dateVal = `"${new Date(r.created_at).toLocaleDateString('ar-SA')}"`;
      return [...fieldValues, dateVal].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${moduleDef.name}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter records by search query and selected tag
  const filteredRecords = useMemo(() => {
    return records.filter(record => {
      // Tag filter
      if (selectedTagFilter !== 'ALL') {
        const tags = recordTags[record.id] || [];
        const hasTag = tags.some((t: any) => t.id === selectedTagFilter);
        if (!hasTag) return false;
      }

      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const values = Object.values(record.data || {}).join(' ').toLowerCase();
      return values.includes(q);
    });
  }, [records, recordTags, selectedTagFilter, searchQuery]);

  // ── Loading & Error States ──────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '250px', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTop: '3px solid var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <span className="text-muted text-sm">جاري تحميل السجلات...</span>
      </div>
    );
  }

  if (!moduleDef) {
    return (
      <div className="card p-4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
        <p style={{ fontSize: '2.5rem' }}>🔒</p>
        <p style={{ marginTop: '0.75rem', fontWeight: 600 }}>لم يتم العثور على القسم أو لا تملك صلاحية الوصول.</p>
      </div>
    );
  }

  const schema = moduleDef.fields_schema || [];

  return (
    <div className="animate-fade-in">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.5rem' }}>
            <span>{moduleDef.icon}</span> {moduleDef.name}
          </h1>
          <p className="text-muted text-sm" style={{ marginTop: '0.25rem' }}>
            {filteredRecords.length} من أصل {records.length} سجل
          </p>
        </div>

        {/* Actions Bar */}
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Tag Filter */}
          {allTags.length > 0 && (
            <select
              value={selectedTagFilter}
              onChange={e => setSelectedTagFilter(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface)',
                fontFamily: 'inherit',
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">🏷️ كل الوسوم</option>
              {allTags.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="بحث في السجلات..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                padding: '0.5rem 0.75rem 0.5rem 2rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface)',
                fontFamily: 'inherit',
                fontSize: '0.875rem',
                width: '180px',
              }}
            />
            <span style={{ position: 'absolute', left: '0.6rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>🔍</span>
          </div>

          {/* Export CSV */}
          {records.length > 0 && (
            <button
              onClick={exportToCSV}
              title="تصدير CSV"
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text-strong)',
                padding: '0.5rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              📥 تصدير
            </button>
          )}

          {/* Add Button – hidden for guests */}
          {isAuthenticated && !showAddForm && !editingRecord && (
            <button
              onClick={() => setShowAddForm(true)}
              style={{
                backgroundColor: 'var(--primary)', color: 'white',
                border: 'none', padding: '0.55rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem',
              }}
            >
              + إضافة سجل
            </button>
          )}
        </div>
      </div>

      {/* ── Add Form ────────────────────────────────────────────── */}
      {showAddForm && (
        <div className="card p-4 animate-fade-in" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>➕ إضافة سجل جديد</h2>
            <button onClick={() => setShowAddForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: 'var(--text-muted)' }}>✕</button>
          </div>
          <DynamicForm
            schema={schema}
            onSubmit={handleAddRecord}
            onCancel={() => setShowAddForm(false)}
            submitLabel="حفظ السجل"
          />
        </div>
      )}

      {/* ── Edit Form ───────────────────────────────────────────── */}
      {editingRecord && (
        <div className="card p-4 animate-fade-in" style={{ marginBottom: '1.5rem', border: '2px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)' }}>✏️ تعديل السجل</h2>
            <button onClick={() => setEditingRecord(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: 'var(--text-muted)' }}>✕</button>
          </div>
          <DynamicForm
            schema={schema}
            initialData={editingRecord.data || {}}
            onSubmit={handleUpdateRecord}
            onCancel={() => setEditingRecord(null)}
            submitLabel="حفظ التعديلات"
          />
        </div>
      )}

      {/* ── Records Table ───────────────────────────────────────── */}
      {schema.length === 0 ? (
        <div className="card p-4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
          <p style={{ fontSize: '2rem' }}>🔧</p>
          <p style={{ marginTop: '0.5rem' }}>هذا القسم لا يحتوي على حقول بعد.</p>
          <p className="text-sm" style={{ marginTop: '0.25rem' }}>اذهب إلى إعدادات الأقسام لتعريف الحقول.</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="card p-4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
          <p style={{ fontSize: '2rem' }}>{searchQuery || selectedTagFilter !== 'ALL' ? '🔍' : '📂'}</p>
          <p style={{ marginTop: '0.5rem' }}>
            {searchQuery || selectedTagFilter !== 'ALL' ? 'لا توجد نتائج مطابقة للتصفية.' : 'لا توجد سجلات بعد.'}
          </p>
        </div>
      ) : (
        <div className="card animate-fade-in" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', backgroundColor: 'var(--surface-hover)' }}>
                {schema.map((field: any) => (
                  <th key={field.name} style={{ padding: '0.85rem 1rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {field.label}
                  </th>
                ))}
                <th style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>الوسوم</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--text-muted)' }}>بواسطة</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--text-muted)' }}>التاريخ</th>
                {isAuthenticated && <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>إجراءات</th>}
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map(record => (
                <tr
                  key={record.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    transition: 'background 0.15s',
                    backgroundColor: editingRecord?.id === record.id ? 'var(--primary-light)' : 'transparent',
                  }}
                  onMouseEnter={e => { if (editingRecord?.id !== record.id) e.currentTarget.style.backgroundColor = 'var(--surface-hover)'; }}
                  onMouseLeave={e => { if (editingRecord?.id !== record.id) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  {/* Dynamic Data Cells */}
                  {schema.map((field: any) => (
                    <td key={field.name} style={{ padding: '0.85rem 1rem', maxWidth: '250px' }}>
                      {renderCellValue(record.data?.[field.name], field.type)}
                    </td>
                  ))}

                  {/* Tags Cell */}
                  <td style={{ padding: '0.85rem 1rem', minWidth: '120px' }}>
                    <TagSelector
                      recordId={record.id}
                      initialTagIds={(recordTags[record.id] || []).map((t: any) => t.id)}
                      readOnly={isGuest}
                    />
                  </td>

                  {/* Creator */}
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: '0.82rem' }}>
                    {record.profiles?.full_name || record.profiles?.email || 'غير معروف'}
                  </td>

                  {/* Date */}
                  <td style={{ padding: '0.85rem 1rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: '0.82rem' }}>
                    {new Date(record.created_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>

                  {/* Actions */}
                  {isAuthenticated && (
                    <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center' }}>
                        <button
                          onClick={() => { setEditingRecord(record); setShowAddForm(false); }}
                          title="تعديل السجل"
                          style={{
                            padding: '0.3rem 0.55rem', border: '1px solid var(--border)',
                            color: 'var(--text-strong)', borderRadius: 'var(--radius-sm)',
                            background: 'var(--surface)', cursor: 'pointer', fontSize: '0.8rem',
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(record.id)}
                          disabled={deletingId === record.id}
                          title="حذف السجل"
                          style={{
                            padding: '0.3rem 0.55rem', border: '1px solid var(--danger)',
                            color: 'var(--danger)', borderRadius: 'var(--radius-sm)',
                            background: 'transparent', cursor: 'pointer', fontSize: '0.8rem',
                            opacity: deletingId === record.id ? 0.5 : 1,
                          }}
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Helper: render cell value by field type
function renderCellValue(value: any, type: string) {
  if (value === undefined || value === null || value === '') return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  if (type === 'checkbox') return value ? '✅' : '❌';
  if (type === 'date') return new Date(value).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
  if (type === 'number') return Number(value).toLocaleString('ar-SA');
  return <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{String(value)}</span>;
}
