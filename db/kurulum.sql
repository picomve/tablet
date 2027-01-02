-- Eşitlenen kitaplıklar. Bir satır, bir kişinin bütün grupları, kartları ve cevapları.
create table if not exists kitapliklar (
  -- Eşitleme anahtarının SHA-256 özeti. Anahtarın kendisi hiçbir zaman saklanmaz.
  anahtar_ozeti text primary key,
  veri jsonb not null,
  -- Her yazmada bir artar; iki cihaz aynı anda yazarsa biri diğerini ezmez.
  surum integer not null default 1,
  guncellendi timestamptz not null default now()
);

-- Mağazadaki hazır gruplar. Bir satır, bir grup. İçerik db/magaza klasöründen yüklenir.
create table if not exists magaza_gruplari (
  id text primary key,
  ad text not null,
  aciklama text not null,
  -- Mağazadaki başlık: "Fransızca", ileride "Anatomi" gibi.
  konu text not null,
  -- Seslendirme dili ("fr-FR"); dil grubu değilse boş.
  dil text not null default '',
  sira integer not null,
  -- [["ön", "arka"], …]
  kartlar jsonb not null
);
