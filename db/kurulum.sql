-- Eşitlenen kitaplıklar. Bir satır, bir kişinin bütün grupları, kartları ve cevapları.
create table if not exists kitapliklar (
  -- Eşitleme anahtarının SHA-256 özeti. Anahtarın kendisi hiçbir zaman saklanmaz.
  anahtar_ozeti text primary key,
  veri jsonb not null,
  -- Her yazmada bir artar; iki cihaz aynı anda yazarsa biri diğerini ezmez.
  surum integer not null default 1,
  guncellendi timestamptz not null default now()
);

-- Tekrar bildirimi isteyen cihazlar. Metinlerin adı ya da içeriği burada durmaz.
create table if not exists hatirlatmalar (
  -- Tarayıcının bildirim adresi; her cihazda ayrıdır.
  adres text primary key,
  -- Bildirimin şifrelendiği anahtarlar: {"p256dh": "…", "auth": "…"}
  anahtarlar jsonb not null,
  -- Her metnin sıradaki tekrar günü: ["2027-01-04", …]
  gunler jsonb not null,
  -- Eşitleme açıksa anahtarının özeti; bir cihazda çalışınca diğerinin günleri de yenilenir.
  anahtar_ozeti text,
  -- Son bildirimin günü; aynı gün ikinci kez gitmesin.
  gonderildi date,
  guncellendi timestamptz not null default now()
);
create index if not exists hatirlatmalar_ozet on hatirlatmalar (anahtar_ozeti);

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
