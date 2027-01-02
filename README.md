# Tablet

Önü ve arkası olan kartlarla ezber yapma uygulaması. Kartlar tarayıcının localStorage'ında durur ve hesap gerekmez. İstenirse gizli bir anahtarla (QR kod) cihazlar arasında eşitlenir. Telefona ve bilgisayara uygulama olarak kurulabilir, internetsiz de çalışır.

Canlı site: https://tablet-cyan.vercel.app

## Çalıştırma

```bash
npm install
npm run dev
```

Sonra http://localhost:3000 adresini aç.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Testler |
| `npm run lint` | Kod denetimi |
| `npm run build` | Production build |
| `npm run db:kur` | Veritabanı tablolarını oluşturur |
| `npm run db:magaza` | `db/magaza` içindeki hazır grupları veritabanına yükler |

Eşitleme ve mağaza için `.env.local` içinde `DATABASE_URL` (PostgreSQL, Neon) gerekir; geri kalan her şey onsuz çalışır.

## Yapı

- `src/lib`: kart işlemleri, saklama (`store.ts`), oynatma mantığı, örnek kartlar
- `src/components`: ekranlar
- `src/lib/sync*.ts`, `src/app/api/esitle`, `db`: cihazlar arası eşitleme
- `src/lib/shop.ts`, `src/app/api/magaza`, `db/magaza`: mağaza; her satır bir kart (`ön = arka`)
- `src/offline/worker.js`, `src/lib/install.ts`: internetsiz çalışma ve kurma
- `src/app`: sayfa adresleri

Uygulamanın adı `src/lib/site.ts` içinde. Yapılacaklar [plan.md](plan.md) dosyasında.
