-- ============================================================================
-- SISTEM LAPORAN BULANAN PENYULUH AGAMA KRISTEN & KATOLIK
-- Skema awal: 8 tabel + relasi + index unik + trigger + RLS per satker
-- ============================================================================
--
-- CARA MENJALANKAN
--   1. Buka Supabase Dashboard > SQL Editor > New query.
--   2. Tempel SELURUH isi file ini, lalu klik Run (sekali saja).
--   3. Setelah itu daftarkan akun lewat halaman /auth/sign-up, lalu jadikan
--      admin pertama dengan query di bagian paling bawah file ini.
--
-- CATATAN PENTING
--   * Tabel pengguna.id = auth.users.id (Supabase Auth sebagai sumber login).
--     Kata sandi TIDAK disimpan di tabel pengguna.
--   * satker hanya boleh 'kristen' atau 'katolik'. Nilai NULL berarti akun
--     baru yang belum diaktifkan/diatur admin.
--   * Akun baru otomatis dibuat dengan peran 'penyuluh' dan aktif = false.
--     Admin yang mengubah peran/satker dan mengaktifkannya.
--   * Semua tabel memakai RLS. Penyuluh hanya melihat datanya sendiri;
--     pembimas hanya satker-nya; admin melihat semuanya.
--   * kode_verifikasi sengaja dibiarkan kosong; diisi saat PDF dibuat
--     (lihat konsep: kode per lampiran, mis. LB-KAT/2026/11/001-L2).
--
-- Aman dijalankan ulang: tabel memakai IF NOT EXISTS, policy/trigger di-drop
-- lebih dulu, function memakai CREATE OR REPLACE.
-- ============================================================================

begin;

-- ============================================================================
-- 1. TABEL
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1.1 pengguna
-- ---------------------------------------------------------------------------
create table if not exists public.pengguna (
  id              uuid primary key references auth.users (id) on delete cascade,
  nama            text not null,
  nip             text,
  email           text not null,
  peran           text not null default 'penyuluh'
                    check (peran in ('penyuluh', 'pembimas', 'admin')),
  satker          text
                    check (satker is null or satker in ('kristen', 'katolik')),
  wilayah_binaan  text,
  unit_kerja      text,
  aktif           boolean not null default false,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

comment on table  public.pengguna is 'Profil pengguna; id mengikuti auth.users.id.';
comment on column public.pengguna.satker is 'Diisi admin saat aktivasi; NULL = belum ditentukan.';
comment on column public.pengguna.aktif  is 'Akun baru nonaktif sampai diaktifkan admin.';

-- NIP unik bila diisi (NIP kosong boleh banyak).
create unique index if not exists pengguna_nip_unik
  on public.pengguna (nip)
  where nip is not null;

create index if not exists pengguna_satker_idx
  on public.pengguna (satker, peran);

-- ---------------------------------------------------------------------------
-- 1.2 periode
-- ---------------------------------------------------------------------------
create table if not exists public.periode (
  id             uuid primary key default gen_random_uuid(),
  bulan          smallint not null check (bulan between 1 and 12),
  tahun          smallint not null check (tahun between 2000 and 2100),
  satker         text not null check (satker in ('kristen', 'katolik')),
  status         text not null default 'buka'
                   check (status in ('buka', 'tutup')),
  tanggal_tutup  date,
  dibuat_pada    timestamptz not null default now()
);

-- Satu periode hanya boleh ada sekali per satker.
create unique index if not exists periode_unik
  on public.periode (tahun, bulan, satker);

-- ---------------------------------------------------------------------------
-- 1.3 rencana
-- ---------------------------------------------------------------------------
create table if not exists public.rencana (
  id              uuid primary key default gen_random_uuid(),
  penyuluh_id     uuid not null references public.pengguna (id) on delete cascade,
  periode_id      uuid not null references public.periode (id) on delete cascade,
  judul           text not null,
  tanggal         date not null,
  materi          text,
  jenis           text not null default 'luring'
                    check (jenis in ('daring', 'luring')),
  tempat          text,
  jumlah_umat     integer not null default 0 check (jumlah_umat >= 0),
  pokbin          text,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists rencana_penyuluh_periode_idx
  on public.rencana (penyuluh_id, periode_id, tanggal);
create index if not exists rencana_periode_idx
  on public.rencana (periode_id);

-- ---------------------------------------------------------------------------
-- 1.4 realisasi
-- ---------------------------------------------------------------------------
create table if not exists public.realisasi (
  id              uuid primary key default gen_random_uuid(),
  rencana_id      uuid references public.rencana (id) on delete set null,
  penyuluh_id     uuid not null references public.pengguna (id) on delete cascade,
  periode_id      uuid not null references public.periode (id) on delete cascade,
  tanggal         date not null,
  jam_mulai       time,
  jam_selesai     time,
  materi          text,
  jenis           text not null default 'luring'
                    check (jenis in ('daring', 'luring')),
  tempat          text,
  jumlah_umat     integer not null default 0 check (jumlah_umat >= 0),
  pokbin          text,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint realisasi_jam_urut
    check (jam_mulai is null or jam_selesai is null or jam_selesai >= jam_mulai)
);

create index if not exists realisasi_penyuluh_periode_idx
  on public.realisasi (penyuluh_id, periode_id, tanggal);
create index if not exists realisasi_periode_idx
  on public.realisasi (periode_id);
create index if not exists realisasi_rencana_idx
  on public.realisasi (rencana_id)
  where rencana_id is not null;

-- ---------------------------------------------------------------------------
-- 1.5 laporan_bulanan
-- ---------------------------------------------------------------------------
create table if not exists public.laporan_bulanan (
  id                  uuid primary key default gen_random_uuid(),
  penyuluh_id         uuid not null references public.pengguna (id) on delete cascade,
  periode_id          uuid not null references public.periode (id) on delete cascade,
  link_drive          text,
  catatan             text,
  status              text not null default 'draf'
                        check (status in ('draf', 'dikirim', 'diterima', 'perlu_perbaikan')),
  dinilai_oleh        uuid references public.pengguna (id) on delete set null,
  tanggal_keputusan   timestamptz,
  jumlah_revisi       integer not null default 0 check (jumlah_revisi >= 0),
  nomor_laporan       text,
  kode_verifikasi     text,
  tidak_wajib_lapor   boolean not null default false,
  dikirim_pada        timestamptz,
  dibuat_pada         timestamptz not null default now(),
  diperbarui_pada     timestamptz not null default now(),
  -- Laporan yang sudah keluar dari draf wajib punya tautan Drive.
  constraint laporan_wajib_tautan
    check (status = 'draf' or link_drive is not null),
  -- Format nomor: LB-KAT/2026/11/001 atau LB-KRIS/2026/11/001
  constraint laporan_format_nomor
    check (
      nomor_laporan is null
      or nomor_laporan ~ '^LB-(KAT|KRIS)/[0-9]{4}/[0-9]{2}/[0-9]{3,}$'
    )
);

-- Satu laporan per penyuluh per periode.
create unique index if not exists laporan_penyuluh_periode_unik
  on public.laporan_bulanan (penyuluh_id, periode_id);
create unique index if not exists laporan_nomor_unik
  on public.laporan_bulanan (nomor_laporan)
  where nomor_laporan is not null;
create unique index if not exists laporan_kode_verifikasi_unik
  on public.laporan_bulanan (kode_verifikasi)
  where kode_verifikasi is not null;
create index if not exists laporan_periode_status_idx
  on public.laporan_bulanan (periode_id, status);

-- ---------------------------------------------------------------------------
-- 1.6 catatan_perbaikan
-- ---------------------------------------------------------------------------
create table if not exists public.catatan_perbaikan (
  id               uuid primary key default gen_random_uuid(),
  laporan_id       uuid not null references public.laporan_bulanan (id) on delete cascade,
  penilai_id       uuid not null references public.pengguna (id) on delete cascade,
  isi              text not null check (length(btrim(isi)) > 0),
  tanggal          timestamptz not null default now(),
  sudah_diperbaiki boolean not null default false
);

create index if not exists catatan_perbaikan_laporan_idx
  on public.catatan_perbaikan (laporan_id, tanggal desc);

-- ---------------------------------------------------------------------------
-- 1.7 tanda_tangan
-- ---------------------------------------------------------------------------
create table if not exists public.tanda_tangan (
  pengguna_id     uuid primary key references public.pengguna (id) on delete cascade,
  gambar          text not null,           -- PNG base64 (data URL) atau URL gambar
  jabatan         text,
  nip             text,
  diperbarui_pada timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 1.8 log_aktivitas
-- ---------------------------------------------------------------------------
create table if not exists public.log_aktivitas (
  id          bigint generated always as identity primary key,
  pengguna_id uuid references public.pengguna (id) on delete set null,
  aksi        text not null,
  objek       text,
  waktu       timestamptz not null default now()
);

create index if not exists log_aktivitas_pengguna_waktu_idx
  on public.log_aktivitas (pengguna_id, waktu desc);
create index if not exists log_aktivitas_waktu_idx
  on public.log_aktivitas (waktu desc);

-- ============================================================================
-- 2. TRIGGER diperbarui_pada
-- ============================================================================
create or replace function public.ubah_diperbarui_pada()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.diperbarui_pada := now();
  return new;
end;
$$;

drop trigger if exists trg_pengguna_diperbarui on public.pengguna;
create trigger trg_pengguna_diperbarui
  before update on public.pengguna
  for each row execute function public.ubah_diperbarui_pada();

drop trigger if exists trg_rencana_diperbarui on public.rencana;
create trigger trg_rencana_diperbarui
  before update on public.rencana
  for each row execute function public.ubah_diperbarui_pada();

drop trigger if exists trg_realisasi_diperbarui on public.realisasi;
create trigger trg_realisasi_diperbarui
  before update on public.realisasi
  for each row execute function public.ubah_diperbarui_pada();

drop trigger if exists trg_laporan_diperbarui on public.laporan_bulanan;
create trigger trg_laporan_diperbarui
  before update on public.laporan_bulanan
  for each row execute function public.ubah_diperbarui_pada();

drop trigger if exists trg_ttd_diperbarui on public.tanda_tangan;
create trigger trg_ttd_diperbarui
  before update on public.tanda_tangan
  for each row execute function public.ubah_diperbarui_pada();

-- ============================================================================
-- 3. FUNGSI BANTU RLS
--    SECURITY DEFINER agar membaca public.pengguna tanpa memicu RLS
--    (mencegah rekursi policy pada tabel pengguna).
-- ============================================================================

create or replace function public.peran_saya()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.peran
  from public.pengguna p
  where p.id = (select auth.uid())
    and p.aktif = true;
$$;

create or replace function public.satker_saya()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.satker
  from public.pengguna p
  where p.id = (select auth.uid())
    and p.aktif = true;
$$;

create or replace function public.aktifkah()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pengguna p
    where p.id = (select auth.uid())
      and p.aktif = true
  );
$$;

create or replace function public.adminkah()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pengguna p
    where p.id = (select auth.uid())
      and p.aktif = true
      and p.peran = 'admin'
  );
$$;

create or replace function public.pembimaskah()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pengguna p
    where p.id = (select auth.uid())
      and p.aktif = true
      and p.peran = 'pembimas'
  );
$$;

create or replace function public.penyuluhkah()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pengguna p
    where p.id = (select auth.uid())
      and p.aktif = true
      and p.peran = 'penyuluh'
  );
$$;

-- Apakah pengguna target berada di satker yang sama dengan pemanggil?
create or replace function public.satu_satker(p_pengguna_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pengguna target
    where target.id = p_pengguna_id
      and target.satker is not null
      and target.satker = public.satker_saya()
  );
$$;

-- Bolehkah penyuluh mengubah rencana/realisasi pada periode ini?
-- Syarat: periode milik satker-nya, laporannya belum dikirim/diterima,
-- dan periode masih buka (atau laporannya sedang Perlu Perbaikan).
create or replace function public.periode_boleh_diisi(p_periode_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.periode p
      where p.id = p_periode_id
        and p.satker = public.satker_saya()
        and (
          p.status = 'buka'
          or exists (
            select 1
            from public.laporan_bulanan l
            where l.periode_id = p.id
              and l.penyuluh_id = (select auth.uid())
              and l.status = 'perlu_perbaikan'
          )
        )
    )
    and not exists (
      select 1
      from public.laporan_bulanan l
      where l.periode_id = p_periode_id
        and l.penyuluh_id = (select auth.uid())
        and l.status in ('dikirim', 'diterima')
    );
$$;

-- ============================================================================
-- 4. PENGISIAN OTOMATIS SAAT SIGN-UP (auth.users -> public.pengguna)
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nama    text;
  v_satker  text;
begin
  v_nama := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nama', '')), '');
  if v_nama is null then
    v_nama := split_part(coalesce(new.email, 'pengguna'), '@', 1);
  end if;

  v_satker := lower(btrim(coalesce(new.raw_user_meta_data ->> 'satker', '')));
  if v_satker not in ('kristen', 'katolik') then
    v_satker := null;
  end if;

  insert into public.pengguna (id, nama, nip, email, satker, wilayah_binaan, unit_kerja)
  values (
    new.id,
    v_nama,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nip', '')), ''),
    coalesce(new.email, ''),
    v_satker,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'wilayah_binaan', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'unit_kerja', '')), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 5. TRIGGER PENJAGA INTEGRITAS
-- ============================================================================

-- 5.1 Hanya admin (atau service_role) yang boleh mengubah kolom sensitif profil.
create or replace function public.jaga_kolom_pengguna()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- service_role / SQL Editor tidak punya auth.uid()
  if (select auth.uid()) is null then
    return new;
  end if;

  if public.adminkah() then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.peran is distinct from old.peran
     or new.satker is distinct from old.satker
     or new.aktif is distinct from old.aktif
     or new.email is distinct from old.email then
    raise exception 'Hanya admin yang boleh mengubah peran, satker, status aktif, atau email';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_pengguna_jaga_kolom on public.pengguna;
create trigger trg_pengguna_jaga_kolom
  before update on public.pengguna
  for each row execute function public.jaga_kolom_pengguna();

-- 5.2 Nomor laporan otomatis saat pertama kali dikirim.
--     Format: LB-KAT/2026/11/001 (urut per periode & satker).
create or replace function public.isi_nomor_laporan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_satker text;
  v_tahun  smallint;
  v_bulan  smallint;
  v_kode   text;
  v_urut   integer;
begin
  if new.nomor_laporan is not null or new.status = 'draf' then
    return new;
  end if;

  select p.satker, p.tahun, p.bulan
    into v_satker, v_tahun, v_bulan
  from public.periode p
  where p.id = new.periode_id;

  if v_satker is null then
    raise exception 'Periode % tidak ditemukan', new.periode_id;
  end if;

  v_kode := case when v_satker = 'katolik' then 'KAT' else 'KRIS' end;

  -- Kunci per periode agar dua kiriman bersamaan tidak dapat nomor yang sama.
  perform pg_advisory_xact_lock(
    hashtext('nomor-laporan:' || v_satker || ':' || v_tahun || ':' || v_bulan)
  );

  select coalesce(max(split_part(l.nomor_laporan, '/', 4)::integer), 0) + 1
    into v_urut
  from public.laporan_bulanan l
  where l.periode_id = new.periode_id
    and l.nomor_laporan is not null;

  new.nomor_laporan := format(
    'LB-%s/%s/%s/%s',
    v_kode,
    v_tahun,
    lpad(v_bulan::text, 2, '0'),
    lpad(v_urut::text, 3, '0')
  );

  return new;
end;
$$;

drop trigger if exists trg_laporan_nomor on public.laporan_bulanan;
create trigger trg_laporan_nomor
  before insert or update on public.laporan_bulanan
  for each row execute function public.isi_nomor_laporan();

-- 5.3 Aturan transisi status laporan.
create or replace function public.jaga_laporan_bulanan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peran text;
begin
  if (select auth.uid()) is null then
    return new;  -- service_role
  end if;

  v_peran := public.peran_saya();

  if v_peran = 'admin' then
    return new;
  end if;

  if v_peran = 'pembimas' then
    -- Pembimas hanya boleh mengisi hasil penilaian.
    if new.penyuluh_id is distinct from old.penyuluh_id
       or new.periode_id is distinct from old.periode_id
       or new.link_drive is distinct from old.link_drive
       or new.catatan is distinct from old.catatan
       or new.jumlah_revisi is distinct from old.jumlah_revisi
       or new.nomor_laporan is distinct from old.nomor_laporan
       or new.kode_verifikasi is distinct from old.kode_verifikasi
       or new.tidak_wajib_lapor is distinct from old.tidak_wajib_lapor
       or new.dikirim_pada is distinct from old.dikirim_pada then
      raise exception 'Pembimas hanya boleh mengubah hasil penilaian';
    end if;

    if old.status <> 'dikirim' then
      raise exception 'Hanya laporan berstatus Dikirim yang dapat dinilai';
    end if;

    if new.status not in ('diterima', 'perlu_perbaikan') then
      raise exception 'Status penilaian harus Diterima atau Perlu Perbaikan';
    end if;

    new.dinilai_oleh := (select auth.uid());
    new.tanggal_keputusan := now();
    return new;
  end if;

  if v_peran = 'penyuluh' then
    if new.penyuluh_id is distinct from old.penyuluh_id
       or new.periode_id is distinct from old.periode_id then
      raise exception 'Penyuluh dan periode laporan tidak boleh diubah';
    end if;

    if new.dinilai_oleh is distinct from old.dinilai_oleh
       or new.tanggal_keputusan is distinct from old.tanggal_keputusan
       or new.nomor_laporan is distinct from old.nomor_laporan
       or new.kode_verifikasi is distinct from old.kode_verifikasi
       or new.jumlah_revisi is distinct from old.jumlah_revisi
       or new.tidak_wajib_lapor is distinct from old.tidak_wajib_lapor
       or new.dikirim_pada is distinct from old.dikirim_pada then
      raise exception 'Kolom penilaian hanya boleh diubah sistem/pembimas';
    end if;

    if old.status in ('dikirim', 'diterima') then
      raise exception 'Laporan sudah terkunci dan tidak dapat diubah';
    end if;

    if new.status not in ('draf', 'dikirim') then
      raise exception 'Status laporan tidak sah untuk penyuluh';
    end if;

    if new.status = 'dikirim' then
      if new.link_drive is null or btrim(new.link_drive) = '' then
        raise exception 'Tautan Google Drive wajib diisi sebelum mengirim';
      end if;
      new.dikirim_pada := now();
      if old.status = 'perlu_perbaikan' then
        new.jumlah_revisi := old.jumlah_revisi + 1;
      end if;
    end if;

    return new;
  end if;

  raise exception 'Akun tidak aktif atau peran tidak dikenal';
end;
$$;

drop trigger if exists trg_laporan_jaga on public.laporan_bulanan;
create trigger trg_laporan_jaga
  before update on public.laporan_bulanan
  for each row execute function public.jaga_laporan_bulanan();

-- 5.4 Penyuluh hanya boleh menandai catatan perbaikan sebagai selesai.
create or replace function public.jaga_catatan_perbaikan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peran text;
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  v_peran := public.peran_saya();

  if v_peran in ('admin', 'pembimas') then
    if new.laporan_id is distinct from old.laporan_id
       or new.penilai_id is distinct from old.penilai_id then
      raise exception 'Laporan dan penilai catatan tidak boleh diubah';
    end if;
    return new;
  end if;

  if v_peran = 'penyuluh' then
    if new.laporan_id is distinct from old.laporan_id
       or new.penilai_id is distinct from old.penilai_id
       or new.isi is distinct from old.isi
       or new.tanggal is distinct from old.tanggal then
      raise exception 'Penyuluh hanya boleh menandai catatan sudah diperbaiki';
    end if;

    if not exists (
      select 1
      from public.laporan_bulanan l
      where l.id = old.laporan_id
        and l.penyuluh_id = (select auth.uid())
    ) then
      raise exception 'Catatan ini bukan milik laporan Anda';
    end if;

    return new;
  end if;

  raise exception 'Akun tidak aktif atau peran tidak dikenal';
end;
$$;

drop trigger if exists trg_catatan_jaga on public.catatan_perbaikan;
create trigger trg_catatan_jaga
  before update on public.catatan_perbaikan
  for each row execute function public.jaga_catatan_perbaikan();

-- ============================================================================
-- 6. ROW LEVEL SECURITY
-- ============================================================================
alter table public.pengguna           enable row level security;
alter table public.periode            enable row level security;
alter table public.rencana            enable row level security;
alter table public.realisasi          enable row level security;
alter table public.laporan_bulanan    enable row level security;
alter table public.catatan_perbaikan  enable row level security;
alter table public.tanda_tangan       enable row level security;
alter table public.log_aktivitas      enable row level security;

-- Tidak ada akses publik sama sekali ke tabel-tabel ini.
revoke all on public.pengguna          from anon;
revoke all on public.periode           from anon;
revoke all on public.rencana           from anon;
revoke all on public.realisasi         from anon;
revoke all on public.laporan_bulanan   from anon;
revoke all on public.catatan_perbaikan from anon;
revoke all on public.tanda_tangan      from anon;
revoke all on public.log_aktivitas     from anon;

grant select, insert, update, delete on public.pengguna          to authenticated;
grant select, insert, update, delete on public.periode           to authenticated;
grant select, insert, update, delete on public.rencana           to authenticated;
grant select, insert, update, delete on public.realisasi         to authenticated;
grant select, insert, update, delete on public.laporan_bulanan   to authenticated;
grant select, insert, update, delete on public.catatan_perbaikan to authenticated;
grant select, insert, update, delete on public.tanda_tangan      to authenticated;
grant select, insert, update, delete on public.log_aktivitas     to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- service_role dipakai skrip server/administrasi; service key tidak melewati GRANT.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.pengguna          to service_role;
grant select, insert, update, delete on public.periode           to service_role;
grant select, insert, update, delete on public.rencana           to service_role;
grant select, insert, update, delete on public.realisasi         to service_role;
grant select, insert, update, delete on public.laporan_bulanan   to service_role;
grant select, insert, update, delete on public.catatan_perbaikan to service_role;
grant select, insert, update, delete on public.tanda_tangan      to service_role;
grant select, insert, update, delete on public.log_aktivitas      to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- 6.1 pengguna
-- ---------------------------------------------------------------------------
drop policy if exists pengguna_baca_diri    on public.pengguna;
drop policy if exists pengguna_baca_satker  on public.pengguna;
drop policy if exists pengguna_baca_admin   on public.pengguna;
drop policy if exists pengguna_ubah_diri    on public.pengguna;
drop policy if exists pengguna_ubah_admin   on public.pengguna;

create policy pengguna_baca_diri
  on public.pengguna for select to authenticated
  using (id = (select auth.uid()));

create policy pengguna_baca_satker
  on public.pengguna for select to authenticated
  using (
    (select public.pembimaskah())
    and satker is not null
    and satker = (select public.satker_saya())
  );

create policy pengguna_baca_admin
  on public.pengguna for select to authenticated
  using ((select public.adminkah()));

-- Profil sendiri boleh diubah, tetapi trigger menjaga kolom sensitif.
create policy pengguna_ubah_diri
  on public.pengguna for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy pengguna_ubah_admin
  on public.pengguna for update to authenticated
  using ((select public.adminkah()))
  with check ((select public.adminkah()));

-- Catatan: tidak ada policy INSERT/DELETE untuk client.
-- Baris pengguna dibuat otomatis oleh trigger auth.users; penghapusan akun
-- dilakukan lewat Supabase Auth (cascade ke tabel ini).

-- ---------------------------------------------------------------------------
-- 6.2 periode
-- ---------------------------------------------------------------------------
drop policy if exists periode_baca_satker on public.periode;
drop policy if exists periode_tulis_admin on public.periode;

create policy periode_baca_satker
  on public.periode for select to authenticated
  using (
    (select public.adminkah())
    or (
      (select public.satker_saya()) is not null
      and satker = (select public.satker_saya())
    )
  );

create policy periode_tulis_admin
  on public.periode for all to authenticated
  using ((select public.adminkah()))
  with check ((select public.adminkah()));

-- ---------------------------------------------------------------------------
-- 6.3 rencana
-- ---------------------------------------------------------------------------
drop policy if exists rencana_baca         on public.rencana;
drop policy if exists rencana_tambah       on public.rencana;
drop policy if exists rencana_ubah         on public.rencana;
drop policy if exists rencana_hapus        on public.rencana;

create policy rencana_baca
  on public.rencana for select to authenticated
  using (
    ((select public.penyuluhkah()) and penyuluh_id = (select auth.uid()))
    or ((select public.pembimaskah()) and (select public.satu_satker(penyuluh_id)))
    or (select public.adminkah())
  );

create policy rencana_tambah
  on public.rencana for insert to authenticated
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

create policy rencana_ubah
  on public.rencana for update to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  )
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

create policy rencana_hapus
  on public.rencana for delete to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

-- ---------------------------------------------------------------------------
-- 6.4 realisasi
-- ---------------------------------------------------------------------------
drop policy if exists realisasi_baca   on public.realisasi;
drop policy if exists realisasi_tambah on public.realisasi;
drop policy if exists realisasi_ubah   on public.realisasi;
drop policy if exists realisasi_hapus  on public.realisasi;

create policy realisasi_baca
  on public.realisasi for select to authenticated
  using (
    ((select public.penyuluhkah()) and penyuluh_id = (select auth.uid()))
    or ((select public.pembimaskah()) and (select public.satu_satker(penyuluh_id)))
    or (select public.adminkah())
  );

create policy realisasi_tambah
  on public.realisasi for insert to authenticated
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

create policy realisasi_ubah
  on public.realisasi for update to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  )
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

create policy realisasi_hapus
  on public.realisasi for delete to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and (select public.periode_boleh_diisi(periode_id))
  );

-- ---------------------------------------------------------------------------
-- 6.5 laporan_bulanan
-- ---------------------------------------------------------------------------
drop policy if exists laporan_baca          on public.laporan_bulanan;
drop policy if exists laporan_tambah        on public.laporan_bulanan;
drop policy if exists laporan_ubah_penyuluh on public.laporan_bulanan;
drop policy if exists laporan_nilai         on public.laporan_bulanan;
drop policy if exists laporan_hapus         on public.laporan_bulanan;
drop policy if exists laporan_admin         on public.laporan_bulanan;

create policy laporan_baca
  on public.laporan_bulanan for select to authenticated
  using (
    ((select public.penyuluhkah()) and penyuluh_id = (select auth.uid()))
    or ((select public.pembimaskah()) and (select public.satu_satker(penyuluh_id)))
    or (select public.adminkah())
  );

create policy laporan_tambah
  on public.laporan_bulanan for insert to authenticated
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and status = 'draf'
    and dinilai_oleh is null
    and tanggal_keputusan is null
    and nomor_laporan is null
    and jumlah_revisi = 0
    and tidak_wajib_lapor = false
    and (select public.periode_boleh_diisi(periode_id))
  );

-- Penyuluh hanya dapat mengubah draf / laporan yang dikembalikan.
create policy laporan_ubah_penyuluh
  on public.laporan_bulanan for update to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and status in ('draf', 'perlu_perbaikan')
  )
  with check (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and status in ('draf', 'dikirim')
  );

-- Pembimas hanya menilai laporan satker-nya.
create policy laporan_nilai
  on public.laporan_bulanan for update to authenticated
  using (
    (select public.pembimaskah())
    and (select public.satu_satker(penyuluh_id))
    and status = 'dikirim'
  )
  with check (
    (select public.pembimaskah())
    and (select public.satu_satker(penyuluh_id))
    and status in ('diterima', 'perlu_perbaikan')
  );

create policy laporan_hapus
  on public.laporan_bulanan for delete to authenticated
  using (
    (select public.penyuluhkah())
    and penyuluh_id = (select auth.uid())
    and status = 'draf'
  );

-- Admin: kelola semua laporan (mis. menandai tidak wajib lapor).
create policy laporan_admin
  on public.laporan_bulanan for all to authenticated
  using ((select public.adminkah()))
  with check ((select public.adminkah()));

-- ---------------------------------------------------------------------------
-- 6.6 catatan_perbaikan
-- ---------------------------------------------------------------------------
drop policy if exists catatan_baca   on public.catatan_perbaikan;
drop policy if exists catatan_tambah on public.catatan_perbaikan;
drop policy if exists catatan_ubah   on public.catatan_perbaikan;
drop policy if exists catatan_hapus  on public.catatan_perbaikan;

create policy catatan_baca
  on public.catatan_perbaikan for select to authenticated
  using (
    (select public.adminkah())
    or (
      (select public.pembimaskah())
      and exists (
        select 1
        from public.laporan_bulanan l
        where l.id = catatan_perbaikan.laporan_id
          and (select public.satu_satker(l.penyuluh_id))
      )
    )
    or (
      (select public.penyuluhkah())
      and exists (
        select 1
        from public.laporan_bulanan l
        where l.id = catatan_perbaikan.laporan_id
          and l.penyuluh_id = (select auth.uid())
      )
    )
  );

create policy catatan_tambah
  on public.catatan_perbaikan for insert to authenticated
  with check (
    (select public.pembimaskah())
    and penilai_id = (select auth.uid())
    and exists (
      select 1
      from public.laporan_bulanan l
      where l.id = catatan_perbaikan.laporan_id
        and (select public.satu_satker(l.penyuluh_id))
    )
  );

create policy catatan_ubah
  on public.catatan_perbaikan for update to authenticated
  using (
    (select public.adminkah())
    or (
      (select public.pembimaskah())
      and exists (
        select 1
        from public.laporan_bulanan l
        where l.id = catatan_perbaikan.laporan_id
          and (select public.satu_satker(l.penyuluh_id))
      )
    )
    or (
      (select public.penyuluhkah())
      and exists (
        select 1
        from public.laporan_bulanan l
        where l.id = catatan_perbaikan.laporan_id
          and l.penyuluh_id = (select auth.uid())
      )
    )
  )
  with check (
    (select public.adminkah())
    or (select public.pembimaskah())
    or (select public.penyuluhkah())
  );

create policy catatan_hapus
  on public.catatan_perbaikan for delete to authenticated
  using (
    (select public.adminkah())
    or (
      (select public.pembimaskah())
      and exists (
        select 1
        from public.laporan_bulanan l
        where l.id = catatan_perbaikan.laporan_id
          and (select public.satu_satker(l.penyuluh_id))
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 6.7 tanda_tangan
-- ---------------------------------------------------------------------------
drop policy if exists ttd_baca   on public.tanda_tangan;
drop policy if exists ttd_tambah on public.tanda_tangan;
drop policy if exists ttd_ubah   on public.tanda_tangan;
drop policy if exists ttd_hapus  on public.tanda_tangan;

create policy ttd_baca
  on public.tanda_tangan for select to authenticated
  using (
    pengguna_id = (select auth.uid())
    or (select public.adminkah())
    or (select public.satu_satker(pengguna_id))
  );

create policy ttd_tambah
  on public.tanda_tangan for insert to authenticated
  with check (
    pengguna_id = (select auth.uid())
    and (select public.aktifkah())
  );

create policy ttd_ubah
  on public.tanda_tangan for update to authenticated
  using (pengguna_id = (select auth.uid()))
  with check (pengguna_id = (select auth.uid()));

create policy ttd_hapus
  on public.tanda_tangan for delete to authenticated
  using (pengguna_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 6.8 log_aktivitas (append-only)
-- ---------------------------------------------------------------------------
drop policy if exists log_baca   on public.log_aktivitas;
drop policy if exists log_tambah on public.log_aktivitas;

create policy log_baca
  on public.log_aktivitas for select to authenticated
  using (
    pengguna_id = (select auth.uid())
    or (select public.adminkah())
  );

create policy log_tambah
  on public.log_aktivitas for insert to authenticated
  with check (
    pengguna_id = (select auth.uid())
    and (select public.aktifkah())
  );

-- Sengaja tidak ada policy UPDATE/DELETE: log tidak boleh diubah.

-- ============================================================================
-- 8. AKUN AWAL
-- ============================================================================
-- Akun login dibuat di Supabase Auth (Authentication > Users) dengan nama
-- pengguna sebagai bagian awal email `<nama>@labul.penyuluh.id`:
--   admin    / admin123     -> admin@labul.penyuluh.id    (admin, semua satker)
--   pemkris  / pemkris123   -> pemkris@labul.penyuluh.id  (pembimas kristen)
--   pemkat   / pemkat123    -> pemkat@labul.penyuluh.id   (pembimas katolik)
--   <NIP>    / 12345678     -> <NIP>@labul.penyuluh.id    (19 penyuluh)
-- Bagian ini mengisi profilnya. Aman dijalankan berulang.

insert into public.pengguna (id, nama, nip, email, peran, satker, aktif)
select u.id, v.nama, v.nip, v.email, v.peran, v.satker, true
from (values
  ('admin@labul.penyuluh.id',    'Administrator',      null::text,           'admin',    null::text),
  ('pemkris@labul.penyuluh.id',  'Pembimas Kristen',   null::text,           'pembimas', 'kristen'),
  ('pemkat@labul.penyuluh.id',   'Pembimas Katolik',   null::text,           'pembimas', 'katolik'),
  -- Penyuluh Katolik
  ('198302112025212005@labul.penyuluh.id', 'ELIYANI BR GINTING, S.S',              '198302112025212005', 'penyuluh', 'katolik'),
  ('198806202025212002@labul.penyuluh.id', 'LUSIANA ROTUA NAIBAHO, S.Ag',          '198806202025212002', 'penyuluh', 'katolik'),
  -- Penyuluh Kristen
  ('197904112025211007@labul.penyuluh.id', 'ARDI ELISMAN SITUMORANG, S.Th.',        '197904112025211007', 'penyuluh', 'kristen'),
  ('199312072025212004@labul.penyuluh.id', 'CHRISTIN YOLANDA DAMANIK, S.Pd.K',      '199312072025212004', 'penyuluh', 'kristen'),
  ('198511052025211012@labul.penyuluh.id', 'DAVID HADAMEAN NAPITUPULU, S.Pd',       '198511052025211012', 'penyuluh', 'kristen'),
  ('198710242025211013@labul.penyuluh.id', 'DAVID, S.Pd',                           '198710242025211013', 'penyuluh', 'kristen'),
  ('198204142025211012@labul.penyuluh.id', 'DONNI SIHOMBING, S.Th',                 '198204142025211012', 'penyuluh', 'kristen'),
  ('198402252025212014@labul.penyuluh.id', 'EFRICA SARITA MUNTE, S.PAK',            '198402252025212014', 'penyuluh', 'kristen'),
  ('198612292025212013@labul.penyuluh.id', 'ELIANNA BR TARIGAN, S. Pd',             '198612292025212013', 'penyuluh', 'kristen'),
  ('197610302025212003@labul.penyuluh.id', 'ERVINA ROLASNY MARGARETHA, S.Pd.K',     '197610302025212003', 'penyuluh', 'kristen'),
  ('198706062025211010@labul.penyuluh.id', 'HENDRO SAMBUR, S.Th.',                  '198706062025211010', 'penyuluh', 'kristen'),
  ('197911052023212016@labul.penyuluh.id', 'JUDIKA DUMASARI, S.Th.',                '197911052023212016', 'penyuluh', 'kristen'),
  ('199005122025211007@labul.penyuluh.id', 'LUCKIMAI SABABALAT, S.Th',              '199005122025211007', 'penyuluh', 'kristen'),
  ('197812102025211011@labul.penyuluh.id', 'MARDIN LAOLI, S.Pd',                    '197812102025211011', 'penyuluh', 'kristen'),
  ('198012062025212005@labul.penyuluh.id', 'MAYANI, S.Th.',                         '198012062025212005', 'penyuluh', 'kristen'),
  ('198205152023212036@labul.penyuluh.id', 'NELLY NABABAN, S.Th.',                  '198205152023212036', 'penyuluh', 'kristen'),
  ('198609032025212014@labul.penyuluh.id', 'NELLY SUFRYANTI, S.Pd',                 '198609032025212014', 'penyuluh', 'kristen'),
  ('198909062023212040@labul.penyuluh.id', 'PIPIH, S.Th.',                          '198909062023212040', 'penyuluh', 'kristen'),
  ('198711242025212020@labul.penyuluh.id', 'RUSMIDAWATI BUTAR BUTAR, S.Pd.K',       '198711242025212020', 'penyuluh', 'kristen'),
  ('198311122025212012@labul.penyuluh.id', 'RUTH, S.Pd',                            '198311122025212012', 'penyuluh', 'kristen'),
  ('198412092025211006@labul.penyuluh.id', 'SUTIKNO TAMPUBOLON, S.Pd',              '198412092025211006', 'penyuluh', 'kristen')
) as v(email, nama, nip, peran, satker)
join auth.users u on lower(u.email) = v.email
on conflict (id) do update
  set nama   = excluded.nama,
      nip    = excluded.nip,
      peran  = excluded.peran,
      satker = excluded.satker,
      aktif  = true;

commit;

-- ============================================================================
-- 7. LANGKAH SETELAH SKRIP DIJALANKAN (jalankan manual, satu per satu)
-- ============================================================================
--
-- a) Backfill pengguna yang sudah terlanjur sign-up sebelum skrip ini:
--
--    insert into public.pengguna (id, nama, email)
--    select u.id,
--           coalesce(nullif(btrim(u.raw_user_meta_data ->> 'nama'), ''),
--                    split_part(coalesce(u.email, 'pengguna'), '@', 1)),
--           coalesce(u.email, '')
--    from auth.users u
--    on conflict (id) do nothing;
--
-- b) Jadikan admin pertama (ganti emailnya):
--
--    update public.pengguna
--       set peran = 'admin', satker = 'kristen', aktif = true
--     where email = 'admin@contoh.go.id';
--
-- c) Aktifkan pembimas (ganti email dan satker):
--
--    update public.pengguna
--       set peran = 'pembimas', satker = 'katolik', aktif = true
--     where email = 'pembimas.katolik@contoh.go.id';
--
-- d) Aktifkan penyuluh:
--
--    update public.pengguna
--       set peran = 'penyuluh', satker = 'kristen', aktif = true,
--           wilayah_binaan = 'Kecamatan ...', unit_kerja = 'KUA ...'
--     where email = 'penyuluh@contoh.go.id';
--
-- e) Buat periode pertama:
--
--    insert into public.periode (bulan, tahun, satker, status)
--    values (11, 2026, 'kristen', 'buka')
--    on conflict (tahun, bulan, satker) do nothing;
-- ============================================================================
