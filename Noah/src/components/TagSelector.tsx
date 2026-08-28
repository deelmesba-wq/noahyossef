'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';

type Tag = { id: string; name: string; color: string };

interface TagSelectorProps {
  recordId: string;
  initialTagIds?: string[];
  readOnly?: boolean;
}

export default function TagSelector({ recordId, initialTagIds = [], readOnly = false }: TagSelectorProps) {
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialTagIds);
  const [open, setOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#4361ee');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchTags();
    // Close on outside click
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchTags = async () => {
    const { data } = await supabase.from('tags').select('*').order('name');
    if (data) setAllTags(data);
  };

  const toggleTag = async (tagId: string) => {
    if (readOnly) return;
    const isSelected = selectedIds.includes(tagId);
    if (isSelected) {
      await supabase.from('record_tags').delete().eq('record_id', recordId).eq('tag_id', tagId);
      setSelectedIds(prev => prev.filter(id => id !== tagId));
    } else {
      await supabase.from('record_tags').insert({ record_id: recordId, tag_id: tagId });
      setSelectedIds(prev => [...prev, tagId]);
    }
  };

  const createTag = async () => {
    if (!newTagName.trim()) return;
    const { data, error } = await supabase
      .from('tags')
      .insert({ name: newTagName.trim(), color: newTagColor })
      .select()
      .single();
    if (!error && data) {
      setAllTags(prev => [...prev, data]);
      // Auto-select the new tag
      await supabase.from('record_tags').insert({ record_id: recordId, tag_id: data.id });
      setSelectedIds(prev => [...prev, data.id]);
      setNewTagName('');
    }
  };

  const selectedTags = allTags.filter(t => selectedIds.includes(t.id));
  const unselectedTags = allTags.filter(t => !selectedIds.includes(t.id));

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Tags Display */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
        {selectedTags.map(tag => (
          <span
            key={tag.id}
            onClick={() => toggleTag(tag.id)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
              padding: '0.2rem 0.5rem',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.75rem', fontWeight: 600,
              backgroundColor: tag.color + '22',
              color: tag.color,
              border: `1px solid ${tag.color}55`,
              cursor: readOnly ? 'default' : 'pointer',
            }}
          >
            {tag.name}
            {!readOnly && <span style={{ opacity: 0.6 }}>×</span>}
          </span>
        ))}
        {!readOnly && (
          <button
            onClick={() => setOpen(p => !p)}
            style={{
              padding: '0.2rem 0.5rem', fontSize: '0.75rem',
              border: '1px dashed var(--border)', borderRadius: 'var(--radius-full)',
              background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)',
            }}
          >
            + وسم
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && !readOnly && (
        <div style={{
          position: 'absolute', top: '110%', right: 0, zIndex: 200,
          backgroundColor: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)',
          minWidth: '220px', padding: '0.75rem',
        }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>الوسوم المتاحة</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '160px', overflowY: 'auto', marginBottom: '0.75rem' }}>
            {unselectedTags.map(tag => (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                style={{
                  padding: '0.35rem 0.5rem', textAlign: 'right', border: 'none',
                  background: 'transparent', cursor: 'pointer', borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                }}
              >
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: tag.color, flexShrink: 0 }} />
                {tag.name}
              </button>
            ))}
            {unselectedTags.length === 0 && (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '0.25rem' }}>كل الوسوم مُضافة</p>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>إنشاء وسم جديد</p>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                value={newTagName}
                onChange={e => setNewTagName(e.target.value)}
                placeholder="اسم الوسم"
                onKeyDown={e => e.key === 'Enter' && createTag()}
                style={{
                  flex: 1, padding: '0.4rem', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', fontFamily: 'inherit', fontSize: '0.82rem',
                }}
              />
              <input
                type="color"
                value={newTagColor}
                onChange={e => setNewTagColor(e.target.value)}
                style={{ width: '32px', height: '32px', padding: '2px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
              />
              <button
                onClick={createTag}
                style={{
                  padding: '0.4rem 0.6rem', backgroundColor: 'var(--primary)', color: 'white',
                  border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.8rem',
                }}
              >
                ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
