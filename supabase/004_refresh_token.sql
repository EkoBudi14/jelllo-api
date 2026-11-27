-- Jalankan di Supabase -> SQL Editor (sekali aja, setelah 003_shop.sql).
-- Access token sekarang ada umurnya. Refresh token buat minta token baru.

alter table public.users
  add column if not exists token_expires_at timestamptz,
  add column if not exists refresh_token_hash text unique,
  add column if not exists refresh_expires_at timestamptz;

-- Token yang sudah ada dikasih umur 1 jam dari sekarang.
-- Setelah itu user harus login ulang buat dapat refresh token.
update public.users
set token_expires_at = now() + interval '1 hour'
where token_expires_at is null;
