-- =====================================================================
-- Akses premium + kode voucher sekali pakai (HidayatBelajar SKD)
-- Jalankan SETELAH schema.sql: SQL Editor → New query → tempel → Run.
-- Aman dijalankan ulang.
-- =====================================================================

-- ---------- Kolom paket & premium pada bank soal ----------
alter table public.questions add column if not exists paket integer;
alter table public.questions add column if not exists premium boolean not null default false;
create index if not exists questions_paket_idx on public.questions (paket);

-- ---------- Hak akses pengguna ----------
create table if not exists public.entitlements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product text not null default 'SKD_PREMIUM',
  source text,                       -- kode voucher atau 'admin'
  granted_at timestamptz not null default now(),
  expires_at timestamptz,            -- null = selamanya
  primary key (user_id, product)
);
alter table public.entitlements enable row level security;
drop policy if exists "akses: baca milik sendiri atau admin" on public.entitlements;
create policy "akses: baca milik sendiri atau admin" on public.entitlements
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
-- tidak ada policy insert/update/delete: hanya lewat fungsi di bawah

create or replace function public.has_premium(p_product text default 'SKD_PREMIUM')
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.entitlements e join public.profiles p on p.id = e.user_id
    where e.user_id = auth.uid() and e.product = p_product and not p.blocked
      and (e.expires_at is null or e.expires_at > now()));
$$;

-- ---------- Soal premium hanya bisa dibaca pemilik akses ----------
drop policy if exists "soal: semua pengguna login boleh baca" on public.questions;
create policy "soal: semua pengguna login boleh baca" on public.questions
  for select to authenticated using (not premium or public.has_premium());

-- ---------- Kode voucher ----------
create table if not exists public.vouchers (
  code text primary key,             -- disimpan tanpa tanda hubung, huruf besar
  product text not null default 'SKD_PREMIUM',
  batch text,                        -- label bebas, mis. 'lynk-des-2026'
  note text,                         -- mis. nama/email pembeli
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz,
  revoked boolean not null default false
);
create index if not exists vouchers_batch_idx on public.vouchers (batch, created_at desc);
alter table public.vouchers enable row level security;
drop policy if exists "voucher: admin baca" on public.vouchers;
create policy "voucher: admin baca" on public.vouchers
  for select to authenticated using (public.is_admin());

-- catatan percobaan gagal, untuk mencegah tebak-tebakan kode
create table if not exists public.voucher_tries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists voucher_tries_idx on public.voucher_tries (user_id, created_at desc);
alter table public.voucher_tries enable row level security;

-- format tampilan: HB-XXXX-XXXX-XXXX
create or replace function public.fmt_voucher(c text)
returns text language sql immutable as $$
  select 'HB-' || substr(c,3,4) || '-' || substr(c,7,4) || '-' || substr(c,11,4);
$$;

-- Tukar kode: sekali pakai, terkunci ke akun yang pertama menukarkannya
create or replace function public.redeem_voucher(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare
  c text := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
  v public.vouchers;
  fails int;
begin
  if auth.uid() is null then raise exception 'Silakan masuk terlebih dahulu'; end if;
  if not public.is_active() then raise exception 'Akun Anda diblokir'; end if;
  select count(*) into fails from public.voucher_tries
    where user_id = auth.uid() and created_at > now() - interval '1 hour';
  if fails >= 8 then raise exception 'Terlalu banyak percobaan. Coba lagi 1 jam lagi.'; end if;

  select * into v from public.vouchers where code = c for update;
  -- kegagalan dikembalikan sebagai json (bukan exception) agar catatan percobaan tersimpan
  if not found or v.revoked then
    insert into public.voucher_tries (user_id) values (auth.uid());
    return json_build_object('ok', false, 'error', 'Kode tidak ditemukan. Periksa kembali penulisannya.');
  end if;
  if v.used_by is not null and v.used_by <> auth.uid() then
    insert into public.voucher_tries (user_id) values (auth.uid());
    return json_build_object('ok', false, 'error', 'Kode ini sudah dipakai oleh akun lain.');
  end if;
  if v.used_by = auth.uid() then
    -- kode yang sama ditukar ulang oleh pemiliknya: tidak menambah masa aktif
    return json_build_object('ok', true, 'product', v.product,
      'expires_at', (select expires_at from public.entitlements where user_id = auth.uid() and product = v.product));
  end if;
  update public.vouchers set used_by = auth.uid(), used_at = now() where code = c;
  -- masa aktif 1 tahun; jika masih aktif, diperpanjang 1 tahun dari tanggal berakhir
  insert into public.entitlements (user_id, product, source, granted_at, expires_at)
    values (auth.uid(), v.product, public.fmt_voucher(c), now(), now() + interval '1 year')
    on conflict (user_id, product) do update set
      source = excluded.source,
      expires_at = case when public.entitlements.expires_at is not null and public.entitlements.expires_at > now()
                        then public.entitlements.expires_at + interval '1 year'
                        else now() + interval '1 year' end;
  return json_build_object('ok', true, 'product', v.product,
    'expires_at', (select expires_at from public.entitlements where user_id = auth.uid() and product = v.product));
end;
$$;
revoke execute on function public.redeem_voucher(text) from anon;

-- Admin: buat n kode acak (60 bit acak kriptografis per kode)
create or replace function public.admin_generate_vouchers(n integer, p_batch text default null, p_product text default 'SKD_PREMIUM')
returns setof text language plpgsql security definer set search_path = public as $$
declare
  alpha constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- tanpa I, O, 0, 1
  b bytea; c text; i int; k int := 0;
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  if n < 1 or n > 500 then raise exception 'Jumlah kode 1–500 per kali'; end if;
  while k < n loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    c := 'HB';
    for i in 0..11 loop c := c || substr(alpha, (get_byte(b, i) % 32) + 1, 1); end loop;
    begin
      insert into public.vouchers (code, product, batch, created_by) values (c, p_product, p_batch, auth.uid());
      k := k + 1;
      return next public.fmt_voucher(c);
    exception when unique_violation then null;
    end;
  end loop;
end;
$$;
revoke execute on function public.admin_generate_vouchers(integer, text, text) from anon;

-- Admin: beri catatan, cabut kode, atau beri/cabut akses manual
create or replace function public.admin_voucher_note(p_code text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  update public.vouchers set note = p_note where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
end; $$;
create or replace function public.admin_revoke_voucher(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')); v public.vouchers;
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  select * into v from public.vouchers where code = c;
  update public.vouchers set revoked = true where code = c;
  if v.used_by is not null then
    delete from public.entitlements where user_id = v.used_by and product = v.product and source = public.fmt_voucher(c);
  end if;
end; $$;
create or replace function public.admin_set_premium(uid uuid, on_off boolean, p_product text default 'SKD_PREMIUM')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  if on_off then
    insert into public.entitlements (user_id, product, source, expires_at) values (uid, p_product, 'admin', now() + interval '1 year')
      on conflict (user_id, product) do update set expires_at = greatest(coalesce(public.entitlements.expires_at, now()), now()) + interval '1 year';
  else
    delete from public.entitlements where user_id = uid and product = p_product;
  end if;
end; $$;
revoke execute on function public.admin_voucher_note(text, text) from anon;
revoke execute on function public.admin_revoke_voucher(text) from anon;
revoke execute on function public.admin_set_premium(uuid, boolean, text) from anon;

-- ---------- Paket 1–10 gratis; hanya Try Out yang premium ----------
update public.questions set premium = false where premium and paket between 1 and 10;
-- hasil Try Out hanya bisa disimpan oleh akun yang punya akses
drop policy if exists "tes: simpan milik sendiri" on public.attempts;
create policy "tes: simpan milik sendiri" on public.attempts
  for insert to authenticated with check (user_id = auth.uid() and public.is_active() and (kind <> 'TO' or public.has_premium()));

-- ---------- Masa aktif premium 1 tahun ----------
-- akses lama tanpa tanggal berakhir diberi masa aktif 1 tahun sejak diberikan
update public.entitlements set expires_at = granted_at + interval '1 year' where expires_at is null;

-- =====================================================================
-- Pembayaran otomatis lewat webhook Lynk.id
-- =====================================================================
create table if not exists public.lynk_orders (
  ref_id text primary key,
  email text,
  name text,
  phone text,
  product text,
  amount numeric,
  years integer not null default 1,
  status text not null default 'pending' check (status in ('pending','granted')),
  user_id uuid references public.profiles(id) on delete set null,
  raw jsonb,
  created_at timestamptz not null default now(),
  granted_at timestamptz
);
create index if not exists lynk_orders_email_idx on public.lynk_orders (lower(email), status);
alter table public.lynk_orders enable row level security;
drop policy if exists "lynk: admin baca" on public.lynk_orders;
create policy "lynk: admin baca" on public.lynk_orders for select to authenticated using (public.is_admin());

create table if not exists public.lynk_logs (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  ok boolean,
  note text,
  ref_id text,
  raw jsonb
);
alter table public.lynk_logs enable row level security;
drop policy if exists "lynk log: admin baca" on public.lynk_logs;
create policy "lynk log: admin baca" on public.lynk_logs for select to authenticated using (public.is_admin());

-- tambah masa aktif premium n tahun (hanya dipanggil dari fungsi lain)
create or replace function public.grant_premium_years(uid uuid, n integer, p_source text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.entitlements (user_id, product, source, granted_at, expires_at)
    values (uid, 'SKD_PREMIUM', p_source, now(), now() + make_interval(years => n))
    on conflict (user_id, product) do update set
      source = excluded.source,
      expires_at = greatest(coalesce(public.entitlements.expires_at, now()), now()) + make_interval(years => n);
end; $$;
revoke execute on function public.grant_premium_years(uuid, integer, text) from public, anon, authenticated;

-- dipanggil Edge Function (service role): simpan pesanan, langsung berikan akses bila akun terverifikasi sudah ada
create or replace function public.lynk_record_order(p_ref text, p_email text, p_name text, p_phone text, p_product text, p_amount numeric, p_years integer, p_raw jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare o public.lynk_orders; uid uuid;
begin
  select * into o from public.lynk_orders where ref_id = p_ref;
  if found then return o.status || ' (duplikat)'; end if;            -- webhook dikirim ulang: abaikan
  insert into public.lynk_orders (ref_id, email, name, phone, product, amount, years, raw)
    values (p_ref, lower(p_email), p_name, p_phone, p_product, p_amount, greatest(p_years, 1), p_raw);
  select u.id into uid from auth.users u
    where lower(u.email) = lower(p_email) and u.email_confirmed_at is not null limit 1;
  if uid is not null and exists (select 1 from public.profiles where id = uid) then
    perform public.grant_premium_years(uid, greatest(p_years, 1), 'lynk ' || p_ref);
    update public.lynk_orders set status = 'granted', user_id = uid, granted_at = now() where ref_id = p_ref;
    return 'granted';
  end if;
  return 'pending';
end; $$;
revoke execute on function public.lynk_record_order(text, text, text, text, text, numeric, integer, jsonb) from public, anon, authenticated;

-- dipanggil aplikasi setiap kali pengguna masuk: klaim pesanan yang emailnya sama dengan email akun (terverifikasi)
create or replace function public.claim_lynk_orders()
returns integer language plpgsql security definer set search_path = public as $$
declare em text; o record; n integer := 0;
begin
  if auth.uid() is null then return 0; end if;
  select lower(email) into em from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if em is null then return 0; end if;
  for o in select * from public.lynk_orders where status = 'pending' and lower(email) = em for update loop
    perform public.grant_premium_years(auth.uid(), o.years, 'lynk ' || o.ref_id);
    update public.lynk_orders set status = 'granted', user_id = auth.uid(), granted_at = now() where ref_id = o.ref_id;
    n := n + 1;
  end loop;
  return n;
end; $$;
revoke execute on function public.claim_lynk_orders() from anon;

-- admin: berikan pesanan pending ke akun tertentu (mis. pembeli memakai email berbeda saat checkout)
create or replace function public.admin_assign_lynk_order(p_ref text, uid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare o public.lynk_orders;
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  select * into o from public.lynk_orders where ref_id = p_ref for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if o.status = 'granted' then raise exception 'Pesanan ini sudah diberikan'; end if;
  perform public.grant_premium_years(uid, o.years, 'lynk ' || o.ref_id);
  update public.lynk_orders set status = 'granted', user_id = uid, granted_at = now() where ref_id = p_ref;
end; $$;
revoke execute on function public.admin_assign_lynk_order(text, uuid) from anon;
