-- Kreasi Studio — skema Supabase untuk admin & donatur
-- Cara pakai: buka proyek Supabase kamu > SQL Editor > tempel seluruh file ini > Run.

create extension if not exists pgcrypto;

-- Donatur/member yang boleh melewati trial, dikelola admin.
-- phone: hanya digit format internasional, contoh: 6281234567890
-- expires_at: null = seumur hidup
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  display_name text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  expires_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Akun Auth yang diizinkan membuka panel admin.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.members enable row level security;
alter table public.admin_users enable row level security;

-- Admin hanya bisa membaca baris admin miliknya sendiri.
drop policy if exists "admins read own row" on public.admin_users;
create policy "admins read own row"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid());

-- Hak akses tabel untuk role API. Tabel yang dibuat lewat SQL Editor tidak
-- otomatis mendapatkannya, jadi wajib diberikan eksplisit di sini.
-- RLS di bawah tetap yang membatasi: grant saja tidak memberi akses tanpa policy.
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.members to authenticated;

-- Hanya admin yang bisa melihat/mengubah daftar member.
drop policy if exists "admins manage members" on public.members;
create policy "admins manage members"
  on public.members for all
  to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Pengecekan akses donatur dari aplikasi: hanya mengembalikan
-- status aktif dan masa berlaku untuk nomor yang dicek, bukan data lain.
create or replace function public.member_access(p_phone text)
returns table (active boolean, expires_at timestamptz)
language sql
security definer
set search_path = public
stable
as $$
  select
    (m.status = 'active' and (m.expires_at is null or m.expires_at > now())) as active,
    m.expires_at
  from public.members m
  where m.phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
  limit 1;
$$;

grant execute on function public.member_access(text) to anon, authenticated;

-- updated_at otomatis setiap baris member berubah.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists members_set_updated_at on public.members;
create trigger members_set_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

-- =====================================================================
-- Setelah schema ini jalan, buat akun admin:
-- 1. Dashboard Supabase > Authentication > Users > Add user
--    (email + password, centang "Auto Confirm User").
-- 2. Jalankan perintah ini dengan UUID user tersebut
--    (didapat dari daftar Users di Authentication):
--
-- insert into public.admin_users (user_id, email)
-- values ('<UUID-USER>', '<email-admin-kamu>');
--
-- Catatan: anon key Supabase aman dipasang di frontend karena akses
-- tabel dilindungi RLS di atas. Jangan pernah memakai service_role key
-- di browser.
-- =====================================================================
