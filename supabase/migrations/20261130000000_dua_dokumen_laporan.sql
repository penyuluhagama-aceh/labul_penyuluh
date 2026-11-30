-- ============================================================================
-- DUA DOKUMEN, SATU LAPORAN BULANAN
-- Menambah tautan dokumen perencanaan dan hasil penyuluhan.
-- Aman dijalankan ulang dan tidak menghapus data lama:
--   * link_drive lama tetap disimpan sebagai arsip.
--   * link_hasil diisi dari link_drive lama agar laporan lama tetap valid.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. KOLOM BARU
-- ----------------------------------------------------------------------------
alter table public.laporan_bulanan
  add column if not exists link_perencanaan text;

alter table public.laporan_bulanan
  add column if not exists link_hasil text;

comment on column public.laporan_bulanan.link_perencanaan is
  'Tautan file PDF Google Drive dokumen perencanaan penyuluhan.';
comment on column public.laporan_bulanan.link_hasil is
  'Tautan file PDF Google Drive dokumen hasil penyuluhan.';
comment on column public.laporan_bulanan.link_drive is
  'Arsip tautan tunggal sebelum fitur dua dokumen. Tidak dipakai untuk laporan baru.';

-- Laporan lama yang sudah punya satu tautan dianggap sebagai dokumen hasil.
update public.laporan_bulanan
   set link_hasil = link_drive
 where link_hasil is null
   and link_drive is not null;

-- ----------------------------------------------------------------------------
-- 2. CONSTRAINT KELENGKAPAN
--    Laporan lama (hanya link_drive) tetap lolos; laporan baru wajib punya
--    tautan hasil dan tautan perencanaan (dijaga juga oleh trigger di bawah).
-- ----------------------------------------------------------------------------
alter table public.laporan_bulanan
  drop constraint if exists laporan_wajib_tautan;

alter table public.laporan_bulanan
  add constraint laporan_wajib_tautan
  check (
    status = 'draf'
    or (
      coalesce(link_hasil, link_drive) is not null
      and (link_perencanaan is not null or link_drive is not null)
    )
  );

-- ----------------------------------------------------------------------------
-- 3. NOMOR + KODE VERIFIKASI OTOMATIS
--    Kode verifikasi dibuat dari nomor laporan, mis. LB-KAT-2026-11-001.
-- ----------------------------------------------------------------------------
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
  if new.status = 'draf' then
    return new;
  end if;

  if new.nomor_laporan is null then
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
  end if;

  if new.kode_verifikasi is null then
    new.kode_verifikasi := replace(new.nomor_laporan, '/', '-');
  end if;

  return new;
end;
$$;

-- Isi kode verifikasi untuk laporan lama yang belum punya.
update public.laporan_bulanan
   set kode_verifikasi = replace(nomor_laporan, '/', '-')
 where nomor_laporan is not null
   and kode_verifikasi is null;

-- ----------------------------------------------------------------------------
-- 4. PENJAGA PERUBAHAN LAPORAN
--    Pembimas tetap hanya boleh mengisi hasil penilaian; penyuluh wajib
--    melengkapi kedua tautan sebelum mengirim.
-- ----------------------------------------------------------------------------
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
       or new.link_perencanaan is distinct from old.link_perencanaan
       or new.link_hasil is distinct from old.link_hasil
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
      if new.link_perencanaan is null or btrim(new.link_perencanaan) = '' then
        raise exception 'Tautan dokumen perencanaan wajib diisi sebelum mengirim';
      end if;
      if new.link_hasil is null or btrim(new.link_hasil) = '' then
        raise exception 'Tautan dokumen hasil penyuluhan wajib diisi sebelum mengirim';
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

commit;
