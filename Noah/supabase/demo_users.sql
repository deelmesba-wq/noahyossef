-- ============================================================
-- DEMO USERS SETUP
-- ============================================================
-- NOTE: Supabase does NOT support creating auth.users directly via SQL.
-- You must create them through the Supabase Dashboard or Admin API.
--
-- STEP 1: Go to your Supabase project → Authentication → Users → "Add User"
-- Create these 4 demo users (use "Auto Confirm User" checkbox):
--
--   Email: admin@noah.demo       Password: Admin@12345
--   Email: manager@noah.demo     Password: Manager@12345
--   Email: employee@noah.demo    Password: Employee@12345
--   Email: viewer@noah.demo      Password: Viewer@12345
--
-- STEP 2: After creating the users, Supabase automatically creates
-- a row in public.profiles via the on_auth_user_created trigger.
-- But the default role will be 'viewer'. Run the SQL below to fix roles:
--
-- ============================================================
-- STEP 2: Update roles after creating users in Supabase Auth
-- Replace the emails if you used different ones
-- ============================================================

update public.profiles set full_name = 'مدير النظام', role = 'admin'
where email = 'admin@noah.demo';

update public.profiles set full_name = 'مدير المشاريع', role = 'manager'
where email = 'manager@noah.demo';

update public.profiles set full_name = 'موظف تنفيذي', role = 'employee'
where email = 'employee@noah.demo';

update public.profiles set full_name = 'مراقب النظام', role = 'viewer'
where email = 'viewer@noah.demo';

-- ============================================================
-- STEP 3: Seed Sample Records (run AFTER step 2)
-- ============================================================

-- Get admin user id for created_by
do $$
declare
  admin_id uuid;
  manager_id uuid;
begin
  select id into admin_id from public.profiles where email = 'admin@noah.demo' limit 1;
  select id into manager_id from public.profiles where email = 'manager@noah.demo' limit 1;

  -- Projects
  insert into public.records (module_id, data, created_by) values
  ('projects', '{"project_name":"مشروع تطوير مقر الشركة","client":"الشركة الوطنية للتطوير","status":"جاري","start_date":"2026-01-15","budget":850000,"notes":"مشروع تجديد وتأهيل المبنى الرئيسي"}', admin_id),
  ('projects', '{"project_name":"مشروع المنظومة الرقمية","client":"وزارة التحول الرقمي","status":"جاري","start_date":"2026-03-01","budget":2400000,"notes":"بناء منظومة رقمية متكاملة"}', manager_id),
  ('projects', '{"project_name":"مشروع الرياض الأخضر","client":"أمانة منطقة الرياض","status":"مكتمل","start_date":"2025-06-01","budget":1200000,"notes":""}', admin_id);

  -- Financial Custodies
  insert into public.records (module_id, data, created_by) values
  ('financial_custodies', '{"employee_name":"محمد أحمد العتيبي","amount":5000,"purpose":"سفر وإقامة - رحلة عمل القاهرة","date_issued":"2026-07-01","status":"مفتوحة","notes":"مصاريف قمة التقنية"}', manager_id),
  ('financial_custodies', '{"employee_name":"سارة خالد الزهراني","amount":2500,"purpose":"مستلزمات مكتبية","date_issued":"2026-07-15","status":"مسوّاة","notes":"تم تسليم الفواتير"}', admin_id);

  -- Contracts
  insert into public.records (module_id, data, created_by) values
  ('contracts', '{"contract_name":"عقد صيانة المقر الرئيسي","party":"شركة الخدمات المتكاملة","value":120000,"start_date":"2026-01-01","end_date":"2026-12-31","status":"نشط"}', admin_id),
  ('contracts', '{"contract_name":"عقد تطوير البنية التقنية","party":"مجموعة تقنية","value":450000,"start_date":"2026-02-15","end_date":"2027-02-14","status":"نشط"}', admin_id);

end $$;

-- ============================================================
-- STEP 4: Add some tags to records
-- (Optional: tags can be added from the UI directly)
-- ============================================================

-- Tag the first project as 'عاجل' and 'مهم'
insert into public.record_tags (record_id, tag_id)
select r.id, t.id
from public.records r, public.tags t
where r.module_id = 'projects'
  and r.data->>'project_name' = 'مشروع تطوير مقر الشركة'
  and t.name in ('عاجل', 'مهم')
on conflict do nothing;
