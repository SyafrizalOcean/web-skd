-- =====================================================================
-- Skema database Latihan SKD CPNS & Psikotes
-- Jalankan seluruh file ini sekali di Supabase: SQL Editor → New query → Run
-- Aman dijalankan ulang.
-- =====================================================================

-- ---------- Profil pengguna ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'user' check (role in ('user','admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Cek admin tanpa memicu rekursi RLS
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not blocked);
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked);
$$;

-- Buat profil otomatis saat pengguna mendaftar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
drop policy if exists "profil: baca milik sendiri atau admin" on public.profiles;
create policy "profil: baca milik sendiri atau admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profil: ubah nama sendiri" on public.profiles;
create policy "profil: ubah nama sendiri" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- pengguna hanya boleh mengubah kolom nama; peran & blokir lewat fungsi admin
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- Fungsi khusus admin
create or replace function public.admin_set_role(uid uuid, new_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Hanya admin yang boleh mengubah peran'; end if;
  if uid = auth.uid() then raise exception 'Tidak bisa mengubah peran akun sendiri'; end if;
  if new_role not in ('user','admin') then raise exception 'Peran tidak valid'; end if;
  update public.profiles set role = new_role where id = uid;
end;
$$;
create or replace function public.admin_set_blocked(uid uuid, is_blocked boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Hanya admin yang boleh memblokir pengguna'; end if;
  if uid = auth.uid() then raise exception 'Tidak bisa memblokir akun sendiri'; end if;
  update public.profiles set blocked = is_blocked where id = uid;
end;
$$;
revoke execute on function public.admin_set_role(uuid, text) from anon;
revoke execute on function public.admin_set_blocked(uuid, boolean) from anon;

-- ---------- Hasil tes ----------
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text,
  score numeric,
  max_score numeric,
  passed boolean,
  duration_sec integer,
  detail jsonb,
  ai_feedback text,
  created_at timestamptz not null default now()
);
create index if not exists attempts_user_idx on public.attempts (user_id, created_at desc);
create index if not exists attempts_created_idx on public.attempts (created_at desc);

alter table public.attempts enable row level security;
drop policy if exists "tes: simpan milik sendiri" on public.attempts;
create policy "tes: simpan milik sendiri" on public.attempts
  for insert to authenticated with check (user_id = auth.uid() and public.is_active());
drop policy if exists "tes: baca milik sendiri atau admin" on public.attempts;
create policy "tes: baca milik sendiri atau admin" on public.attempts
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "tes: perbarui analisis AI milik sendiri" on public.attempts;
create policy "tes: perbarui analisis AI milik sendiri" on public.attempts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "tes: admin hapus" on public.attempts;
create policy "tes: admin hapus" on public.attempts
  for delete to authenticated using (public.is_admin());
revoke update on public.attempts from authenticated, anon;
grant update (ai_feedback) on public.attempts to authenticated;

-- ---------- Bank soal (hasil edit / tambahan dari admin) ----------
create table if not exists public.questions (
  id text primary key,
  bank text not null check (bank in ('SKD','KOG')),
  k text not null,
  t text,
  q text not null,
  o jsonb not null,
  a integer,
  s jsonb,
  e text,
  active boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.questions enable row level security;
drop policy if exists "soal: semua pengguna login boleh baca" on public.questions;
create policy "soal: semua pengguna login boleh baca" on public.questions
  for select to authenticated using (true);
drop policy if exists "soal: admin kelola" on public.questions;
create policy "soal: admin kelola" on public.questions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Log pemakaian AI (dipakai Edge Function untuk membatasi kuota) ----------
create table if not exists public.ai_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text,
  created_at timestamptz not null default now()
);
create index if not exists ai_logs_user_idx on public.ai_logs (user_id, created_at desc);
alter table public.ai_logs enable row level security;
drop policy if exists "ai: admin baca" on public.ai_logs;
create policy "ai: admin baca" on public.ai_logs for select to authenticated using (public.is_admin());

-- =====================================================================
-- SETELAH Anda mendaftar di web, jadikan akun Anda admin dengan
-- mengganti email di bawah lalu menjalankan baris ini:
--
-- update public.profiles set role = 'admin' where email = 'email-anda@contoh.com';
-- =====================================================================
