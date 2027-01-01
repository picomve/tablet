# Tablet

Önü ve arkası olan kartlarla ezber yapma uygulaması. Kartlar tarayıcının localStorage'ında durur; hesap ve sunucu yoktur.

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

## Yapı

- `src/lib`: kart işlemleri, saklama (`store.ts`), oynatma mantığı, örnek kartlar
- `src/components`: ekranlar
- `src/app`: sayfa adresleri

Uygulamanın adı `src/lib/site.ts` içinde. Yapılacaklar [plan.md](plan.md) dosyasında.
