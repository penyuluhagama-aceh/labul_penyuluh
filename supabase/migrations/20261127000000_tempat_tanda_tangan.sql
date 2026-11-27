-- Menambah kolom tempat (kota) pada tanda tangan Pembimas.
-- Dipakai pada baris "Kota, 24 November 2026" di blok tanda tangan PDF.
-- Aman dijalankan ulang.

alter table public.tanda_tangan
  add column if not exists tempat text;

comment on column public.tanda_tangan.tempat is
  'Kota penandatanganan, dicetak sebelum tanggal pada blok tanda tangan PDF.';
