-- Eşitlenen kitaplıklar. Bir satır, bir kişinin bütün grupları, kartları ve cevapları.
create table if not exists kitapliklar (
  -- Eşitleme anahtarının SHA-256 özeti. Anahtarın kendisi hiçbir zaman saklanmaz.
  anahtar_ozeti text primary key,
  veri jsonb not null,
  -- Her yazmada bir artar; iki cihaz aynı anda yazarsa biri diğerini ezmez.
  surum integer not null default 1,
  guncellendi timestamptz not null default now()
);
