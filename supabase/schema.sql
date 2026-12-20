-- deptage multi-tenant schema for Supabase (Postgres)
-- Every receipt is isolated by department_id and verified online by code.

create extension if not exists "pgcrypto";

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  short_name text not null,
  name text not null,
  chapter text,
  institution text not null,
  address text not null,
  logo_left_url text,
  logo_right_url text,
  primary_color text not null default '#1d5fa7',
  accent_color text not null default '#0f2b5b',
  financial_secretary_name text not null,
  default_session text not null default '26/27',
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.department_members (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'fin_sec', 'verifier', 'class_rep')),
  full_name text not null,
  created_at timestamptz not null default now(),
  unique (department_id, user_id)
);

create table if not exists public.handout_campaigns (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  course_code text not null,
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  session text not null,
  level text not null,
  class_rep_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.receipts (
  code text primary key,
  department_id uuid not null references public.departments(id) on delete cascade,
  category text not null check (category in ('faculty_due', 'departmental_due', 'handout')),
  badge_label text not null,
  session text not null,
  date_issued date not null default current_date,
  student_name text not null,
  student_id text not null, -- Matric number OR JAMB reg number (100L)
  student_id_type text not null check (student_id_type in ('Matric', 'JAMB')),
  dept_code text not null,
  level text not null,
  email text,
  phone text,
  amount numeric(12,2) not null check (amount > 0),
  amount_in_words text not null,
  purpose text not null,
  payment_method text not null check (payment_method in ('online_paystack', 'bank_transfer', 'cash')),
  payment_reference text,
  issued_by_user_id uuid references auth.users(id),
  issued_by_name text not null,
  signatory_left text not null,
  handout_campaign_id uuid references public.handout_campaigns(id),
  status text not null default 'VERIFIED' check (status in ('VERIFIED', 'CLEARED', 'COLLECTED', 'VOIDED')),
  cleared_at timestamptz,
  cleared_by text,
  collected_at timestamptz,
  collected_by text,
  void_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.receipt_audit_logs (
  id uuid primary key default gen_random_uuid(),
  receipt_code text not null references public.receipts(code) on delete cascade,
  action text not null check (action in ('ISSUED', 'CLEARED', 'COLLECTED', 'VOIDED')),
  actor_name text not null,
  actor_user_id uuid references auth.users(id),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_receipts_dept on public.receipts(department_id);
create index if not exists idx_receipts_student_id on public.receipts(student_id);
create index if not exists idx_receipts_campaign on public.receipts(handout_campaign_id);

alter table public.departments enable row level security;
alter table public.department_members enable row level security;
alter table public.handout_campaigns enable row level security;
alter table public.receipts enable row level security;
alter table public.receipt_audit_logs enable row level security;

-- Public read of verified departments (needed for /verify/[code] and /pay)
create policy "public_read_departments"
  on public.departments for select
  using (true);

-- Members can manage receipts belonging only to their department
create policy "members_read_own_dept_receipts"
  on public.receipts for select
  using (
    exists (
      select 1 from public.department_members m
      where m.department_id = receipts.department_id
        and m.user_id = auth.uid()
    )
  );

create policy "members_insert_own_dept_receipts"
  on public.receipts for insert
  with check (
    exists (
      select 1 from public.department_members m
      where m.department_id = receipts.department_id
        and m.user_id = auth.uid()
        and m.role in ('admin', 'fin_sec', 'class_rep')
    )
  );

create policy "members_update_own_dept_receipts"
  on public.receipts for update
  using (
    exists (
      select 1 from public.department_members m
      where m.department_id = receipts.department_id
        and m.user_id = auth.uid()
        and m.role in ('admin', 'fin_sec', 'verifier', 'class_rep')
    )
  );
