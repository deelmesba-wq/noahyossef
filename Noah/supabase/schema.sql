-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  role text check (role in ('admin', 'manager', 'employee', 'viewer')) default 'viewer',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================
-- 2. MODULES TABLE (Dynamic Sections)
-- ============================================================
create table public.modules (
  id text primary key,
  name text not null,
  icon text,
  type text check (type in ('standard', 'custom')) default 'custom',
  is_active boolean default true,
  is_guest_visible boolean default false,
  order_index integer default 0,
  fields_schema jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================
-- 3. RECORDS TABLE (Stores actual JSONB data per module)
-- ============================================================
create table public.records (
  id uuid default uuid_generate_v4() primary key,
  module_id text references public.modules(id) on delete cascade not null,
  data jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================
-- 4. TAGS TABLE (Global cross-module tags)
-- ============================================================
create table public.tags (
  id uuid default uuid_generate_v4() primary key,
  name text unique not null,
  color text default '#4361ee', -- hex color for display
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================
-- 5. RECORD_TAGS (Many-to-many join table)
-- ============================================================
create table public.record_tags (
  record_id uuid references public.records(id) on delete cascade not null,
  tag_id uuid references public.tags(id) on delete cascade not null,
  primary key (record_id, tag_id)
);

-- ============================================================
-- 6. ENABLE ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.modules enable row level security;
alter table public.records enable row level security;
alter table public.tags enable row level security;
alter table public.record_tags enable row level security;

-- ============================================================
-- 7. RLS POLICIES
-- ============================================================

-- PROFILES
create policy "Profiles viewable by authenticated users"
  on public.profiles for select to authenticated using (true);

-- MODULES
create policy "Modules viewable by authenticated users"
  on public.modules for select to authenticated using (true);

create policy "Modules viewable by guests if guest_visible"
  on public.modules for select to anon using (is_guest_visible = true);

create policy "Modules insertable by authenticated"
  on public.modules for insert to authenticated with check (true);
create policy "Modules updatable by authenticated"
  on public.modules for update to authenticated using (true);
create policy "Modules deletable by authenticated"
  on public.modules for delete to authenticated using (true);

-- RECORDS
create policy "Records viewable by authenticated"
  on public.records for select to authenticated using (true);

create policy "Records viewable by guests if module is guest_visible"
  on public.records for select to anon
  using (
    exists (
      select 1 from public.modules m
      where m.id = records.module_id and m.is_guest_visible = true
    )
  );

create policy "Records insertable by authenticated"
  on public.records for insert to authenticated with check (true);
create policy "Records updatable by authenticated"
  on public.records for update to authenticated using (true);
create policy "Records deletable by authenticated"
  on public.records for delete to authenticated using (true);

-- TAGS
create policy "Tags viewable by authenticated"
  on public.tags for select to authenticated using (true);
create policy "Tags viewable by guests"
  on public.tags for select to anon using (true);
create policy "Tags insertable by authenticated"
  on public.tags for insert to authenticated with check (true);
create policy "Tags updatable by authenticated"
  on public.tags for update to authenticated using (true);
create policy "Tags deletable by authenticated"
  on public.tags for delete to authenticated using (true);

-- RECORD_TAGS
create policy "RecordTags viewable by authenticated"
  on public.record_tags for select to authenticated using (true);
create policy "RecordTags viewable by guests"
  on public.record_tags for select to anon using (true);
create policy "RecordTags insertable by authenticated"
  on public.record_tags for insert to authenticated with check (true);
create policy "RecordTags deletable by authenticated"
  on public.record_tags for delete to authenticated using (true);

-- ============================================================
-- 8. AUTO-UPDATE updated_at TRIGGER
-- ============================================================
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger records_updated_at
  before update on public.records
  for each row execute procedure public.handle_updated_at();

-- ============================================================
-- 9. AUTO-CREATE PROFILE ON SIGNUP TRIGGER
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    coalesce(new.raw_user_meta_data->>'role', 'viewer')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 10. SEED: INITIAL MODULES with field schemas
-- ============================================================
insert into public.modules (id, name, icon, type, is_active, is_guest_visible, order_index, fields_schema) values

('projects', 'المشاريع', '📁', 'standard', true, true, 1,
'[
  {"name":"project_name","label":"اسم المشروع","type":"text","required":true},
  {"name":"client","label":"الجهة / العميل","type":"text","required":false},
  {"name":"status","label":"الحالة","type":"dropdown","required":true,"options":["جاري","متوقف","مكتمل","ملغي"]},
  {"name":"start_date","label":"تاريخ البداية","type":"date","required":false},
  {"name":"budget","label":"الميزانية (ريال)","type":"number","required":false},
  {"name":"notes","label":"ملاحظات","type":"textarea","required":false}
]'::jsonb),

('financial_custodies', 'العهد المالية', '💰', 'standard', true, false, 2,
'[
  {"name":"employee_name","label":"اسم الموظف","type":"text","required":true},
  {"name":"amount","label":"المبلغ (ريال)","type":"number","required":true},
  {"name":"purpose","label":"الغرض","type":"text","required":true},
  {"name":"date_issued","label":"تاريخ الصرف","type":"date","required":true},
  {"name":"status","label":"الحالة","type":"dropdown","required":true,"options":["مفتوحة","مسوّاة","جزئياً"]},
  {"name":"notes","label":"ملاحظات","type":"textarea","required":false}
]'::jsonb),

('contracts', 'العقود', '📄', 'standard', true, true, 3,
'[
  {"name":"contract_name","label":"اسم العقد","type":"text","required":true},
  {"name":"party","label":"الطرف الثاني","type":"text","required":true},
  {"name":"value","label":"قيمة العقد (ريال)","type":"number","required":false},
  {"name":"start_date","label":"تاريخ البداية","type":"date","required":false},
  {"name":"end_date","label":"تاريخ الانتهاء","type":"date","required":false},
  {"name":"status","label":"الحالة","type":"dropdown","required":false,"options":["نشط","منتهي","ملغي","قيد التجديد"]}
]'::jsonb),

('assets', 'الأصول', '📦', 'standard', false, false, 4,
'[
  {"name":"asset_name","label":"اسم الأصل","type":"text","required":true},
  {"name":"category","label":"التصنيف","type":"dropdown","required":false,"options":["أثاث","أجهزة","مركبات","أخرى"]},
  {"name":"serial_number","label":"الرقم التسلسلي","type":"text","required":false},
  {"name":"purchase_date","label":"تاريخ الشراء","type":"date","required":false},
  {"name":"value","label":"القيمة (ريال)","type":"number","required":false},
  {"name":"location","label":"الموقع","type":"text","required":false}
]'::jsonb),

('warehouses', 'المستودعات', '🏭', 'standard', false, false, 5,
'[
  {"name":"item_name","label":"اسم الصنف","type":"text","required":true},
  {"name":"quantity","label":"الكمية","type":"number","required":true},
  {"name":"unit","label":"الوحدة","type":"text","required":false},
  {"name":"location","label":"الموقع / الرف","type":"text","required":false},
  {"name":"min_stock","label":"الحد الأدنى للمخزون","type":"number","required":false}
]'::jsonb);

-- ============================================================
-- 11. SEED: TAGS
-- ============================================================
insert into public.tags (name, color) values
('عاجل', '#c92a2a'),
('مهم', '#e67700'),
('مراجعة', '#4361ee'),
('مكتمل', '#2b8a3e'),
('معلق', '#6c757d'),
('تقرير شهري', '#7048e8');

-- ============================================================
-- 12. SEED: DEMO RECORDS (Projects)
-- (Run AFTER creating demo users via Supabase Auth dashboard)
-- Replace 'YOUR_ADMIN_USER_ID' with actual uuid from auth.users
-- ============================================================
-- Example (uncomment and replace UUIDs after creating demo users):
--
-- insert into public.records (module_id, data) values
-- ('projects', '{"project_name":"مشروع الرياض","client":"وزارة الإسكان","status":"جاري","start_date":"2026-01-15","budget":500000,"notes":"مشروع إنشاء مبنى إداري"}'),
-- ('projects', '{"project_name":"مشروع جدة التقني","client":"أرامكو","status":"مكتمل","start_date":"2025-06-01","budget":1200000,"notes":""}'),
-- ('financial_custodies', '{"employee_name":"محمد أحمد","amount":5000,"purpose":"سفر وإقامة","date_issued":"2026-07-01","status":"مفتوحة","notes":"رحلة عمل القاهرة"}'),
-- ('contracts', '{"contract_name":"عقد صيانة مقر الشركة","party":"شركة الخدمات المتكاملة","value":120000,"start_date":"2026-01-01","end_date":"2026-12-31","status":"نشط"}');
