# Tablet: Plan

> Durum: **onaylandı** (1 Ocak 2027). Uygulama hazır ve GitHub'da. Saklama: localStorage. Yedekleme ve üç öneri dahil.

## Amaç

Önü ve arkası olan kartlarla ezber yapmak: öne bak, arkasını tahmin et, kontrol et, ezberleyene kadar tekrarla.
İlk kullanım: en çok kullanılan Fransızca fiiller ve kelimeler. İlk kullanıcı: sen.

"Tablet" geçici bir isim. Kodda tek bir yerde duracak, sonradan kolayca değişecek.

---

## ŞİMDİ yapılacaklar

### 1. Kurulum
- [x] Next.js 16 (App Router), TypeScript, Tailwind CSS 4
- [x] Git deposunu başlatma ve ilk commit

### 2. Kalıcı saklama
- [x] Kartları ve grupları localStorage'da tutma
- [x] Site ilk açıldığında örnek Fransızca grupları yükleme (silersen geri gelmez)
- [x] İki sekme aynı anda açıkken birinin diğerinin kartlarını silmemesi
- [x] Kayıtlı veri bozulursa üzerine yazmama, anlaşılır bir hata gösterme
- [x] Yedeği dosya olarak indirme ve geri yükleme

### 3. Gruplar ve kartlar
- [x] Grup oluşturma, adını değiştirme, silme
- [x] Gruba kart ekleme, kartı düzenleme, silme
- [x] Arka arkaya hızlı kart ekleme: ön, arka, Enter, sıradaki kart
- [x] Silmeden önce onay sorma

### 4. Oynatma
- [x] Kartları sırayla gösterme ve ilerlemeyi belirtme (örneğin 3 / 50)
- [x] "Arkasını göster" ile kartın dönmesi, ardından sonraki karta geçme
- [x] Arkayı görünce "Bildim" veya "Bilemedim" deme; tur sonunda sadece bilemediklerini tekrar oynama
- [x] Kartları karıştırma seçeneği (hep aynı sırada olunca kelimeyi değil sırayı ezberlersin)
- [x] Klavye kısayolları (boşluk: çevir, ok tuşları: cevapla)

### 5. Örnek içerik
- [x] "Fransızca Fiiller": 50 yaygın fiil (ön: *être*, arka: *olmak*)
- [x] "Fransızca Kelimeler": 50 yaygın kelime (ön: *la maison*, arka: *ev*)

### 6. Görünüm
- [x] Modern ve sade, Türkçe arayüz
- [x] Telefon ve bilgisayar ekranına uyum
- [x] Açık ve koyu tema: üst bardaki düğmeyle değişir, seçilmediyse cihazın ayarına uyar

### 7. Kontrol
- [x] Saklama ve oynatma mantığı için otomatik testler
- [x] Tarayıcıda deneme: kart ekle, siteyi kapatıp aç, kart duruyor mu? Yedek indirilip geri yükleniyor mu?
- [x] Hatasız production build

### 8. GitHub
- [x] GitHub'da herkese açık repo oluşturma
- [x] Commitleri pushlama

---

## SONRA yapılacaklar

1. ~~**Vercel'de yayınlama**~~ Yapıldı: https://tablet-cyan.vercel.app (`main` dalına her push otomatik yayınlanır)
2. ~~**Alan adı**~~ Vazgeçildi, `tablet-cyan.vercel.app` ile devam.
3. **Kullanıcı deneyimi (sırada):** Uygulamayı gerçekten kullanıp işe yarayıp yaramadığına bakma, çıkan sorunları düzeltme.
   - [x] Fransızca fiil çekimleri: kart her çıktığında rastgele bir çekim, ayrıca bütün çekimlerin tablosu
   - [x] Seslendirme: grubun dilinde, tarayıcının kendi sesiyle
4. ~~**PWA**~~ Yapıldı: telefona ve bilgisayara uygulama gibi kurulur, internetsiz açılır.
5. ~~**Eşitleme**~~ Yapıldı: hesap yerine gizli anahtar. Diğer cihaz QR kod ya da bağlantıyla bir kez eklenir. Veriler Neon'da (PostgreSQL).
6. ~~**İstatistikler**~~ Yapıldı: cevaplar kartla birlikte saklanır ve yedeğe girer. Kart, grup ve genel özet; saatlik, günlük, haftalık bilme oranı grafiği; "Zorlandıklarımı oynat" turu.
7. ~~**Mağaza**~~ Yapıldı: hazır gruplar veritabanında durur, "Ekle" deyince cihaza iner. İlk içerik Fransızca ve İsveççe: 50 ve 250 fiil, 200 ve 1000 kelime.
8. ~~**Kısa turlar**~~ Yapıldı: 20'den büyük gruplar 20'şer kartla oynanır, kartları uygulama seçer. Grubun tamamı da oynatılabilir.
9. ~~**Şiir ve metin ezberi**~~ Yapıldı: şiir kelime kelime büyüyerek yazılır, satırlar 1, 1+2, 1+2+3… diye eklenir. Düz metin sesli okunur, bakarak yazılır, bakmadan söylenir. Yazılanlar kendiliğinden seslendirilir.
10. ~~**Metin tekrarları**~~ Yapıldı: 1, 3, 7, 14, 30, 60, 120 gün arayla; ana sayfada ve metnin altında "Tekrarlar".
11. ~~**Kapalıyken bildirim**~~ Yapıldı: tekrar günü gelince sabah 9 gibi, uygulama kapalıyken de bildirim gelir.
12. **Görsel ve anatomi ezberi (fikir):** Kartlarda resim; resmin üzerindeki bölgeyi tanıma. Resimlerin nerede saklanacağı ayrıca düşünülmeli.
13. **Kendi MCP sunucumuz (fikir):** Yapay zekayla konuşarak grup ve kart oluşturma ("bana 30 İtalyanca yemek kelimesi hazırla"). Claude gibi MCP destekleyen uygulamalar bağlanır.
   - İlk araçlar: grupları listele, grup oluştur, kart ekle, şiir ya da metin ekle. Silme başta olmasın.
   - Kartlar cihazda durduğu için eşitleme açık olmalı: sunucu eşitlenen kitaplığa yazar, cihazlar bir sonraki eşitlemede alır.
   - Düşünülecek: bağlanırken kimlik. Eşitleme anahtarı bütün kartlara erişim verir; yapay zekaya ayrı, iptal edilebilen bir anahtar vermek daha güvenli.

---

## Teknik kararlar

### Kartlar nerede saklanacak?

| Seçenek | Her tarayıcıda aynı kartlar | Vercel'de ve telefonda çalışır | İnternetsiz (PWA) |
|---|---|---|---|
| **localStorage (seçim)** | Hayır | Evet | Kolay |
| Bilgisayarda dosya | Aynı bilgisayarda evet | Hayır | Zor |
| Cookie | Hayır | Evet, ama tanesi yaklaşık 4 KB | Uygun değil |
| Veritabanı | Evet | Evet | Ek iş gerekir |

### localStorage'ın sınırları

- Her tarayıcının ve cihazın kartları ayrıdır. Gizli sekme boş (örnek kartlarla) başlar.
- Tarayıcı verileri temizlenirse kartlar silinir. Arada yedek indirmek iyi olur.
- `localhost`'ta eklenen kartlar Vercel'deki siteye kendiliğinden geçmez, yedekle taşınır.

### Eşitleme nasıl çalışır?

- Kartlar yine önce cihazda durur; internet yokken de her şey çalışır. Eşitleme arka planda olur: açılışta, sekmeye dönünce ve değişiklikten birkaç saniye sonra.
- Anahtar 128 bit rastgeledir ve hesabın yerini tutar. Sunucuda kendisi değil, SHA-256 özeti saklanır. Bağlantıda `#` işaretinden sonra durduğu için sunucuya gönderilmez.
- İki cihaz birleşince cevaplar toplanır, yazılarda son düzenleme kalır, silinenler geri gelmez.
- Aynı anda iki cihaz yazarsa sürüm numarası sayesinde biri diğerini ezmez.
- Tablo: `db/kurulum.sql`, kurma: `npm run db:kur`.

### İnternetsiz nasıl çalışır?

- `src/offline/worker.js` (service worker) ilk ziyarette bütün sayfaları, kodu ve yazı tiplerini cihaza indirir; toplamı 1 MB'ın altında. Kartlar zaten cihazdadır.
- İnternet varken sayfanın hep yenisi gelir. İnternet yoksa, sunucu bozuksa ya da sayfa 4 saniyede gelmezse cihazdaki kopya açılır.
- Her yayında `/sw.js` değişir, yeni sürüm arka planda iner. Bir dosya bile eksik kalırsa eldeki sürüm korunur.
- İnternetsiz çalışmayanlar: eşitleme (bağlantı gelince kendiliğinden sürer) ve mağazadan yeni grup ekleme.
- Yeni bir sayfa eklenirse `worker.js` içindeki `PAGES` listesine de yazılmalı.
- `npm run dev` ile çalışmaz; denemek için `npm run build` ve `npm start`.

### Mağaza nasıl çalışır?

- Listeler `db/magaza` klasöründeki metin dosyalarıdır: her satır bir kart, en çok kullanılandan başlar. `npm run db:magaza` onları `magaza_gruplari` tablosuna yükler.
- Küçük grup büyüğün ilk kartlarıdır: 50 fiil, 250 fiilin ilk 50'sidir.
- Eklenen grup sıradan bir gruptur; düzenlenir, silinir, eşitlenir. Kart kimlikleri sabit olduğu için iki cihazda ayrı ayrı eklenirse çiftlenmez.
- Site listeyi en çok bir saat saklar; yeni yüklenen içerik canlıda biraz geç görünebilir.

### Kısa turda kartlar nasıl seçilir?

- En çok 8 zorlanılan kart (son 5 cevabın en az yarısı ya da son cevap yanlış) ve en çok 4 eski kart (bilineli en az bir gün olmuş). İkisinde de en uzun süredir görülmeyen öndedir.
- Kalan yer, grup sırasıyla yeni kartlarındır. Yeni kart bitince tur zorlanılanlar ve bilinenlerle dolar.
- Seçilen kartlar karışık sırayla gelir. Seçim: `src/lib/play.ts` içindeki `shortRound`.

### Metin ezberi nasıl çalışır?

- "Yeni grup → Şiir". Her kıta bir bölümdür ve arkası boş bir kart olarak saklanır; eşitleme, yedek ve istatistik kartlardaki gibi çalışır. 6 satırdan uzun kıtalar dörder satıra, 12 kelimeden uzun satırlar parçalara bölünür.
- Bir bölümün adımları: her satır kelime kelime büyür (yalnızca yeni kelime açık), satır bitince baştan o satıra kadar ezberden yazılır. 2. bölümden sonra metin baştan buraya kadar bir kez daha yazılır.
- Büyük harf, noktalama ve harf işaretleri (ö/o, ı/i) önemsizdir. Yanlış kelime ya da "Kelimeyi göster", ezberden yazılan adımda "Bilemedim" sayılır. Geçilen adım kaydedilmez.
- "Yeni grup → Düz metin". Her paragraf bir bölümdür; 60 kelimeden uzunu cümle sonundan bölünür. Adımlar: sesli oku, bakarak yaz, iki kez daha oku, bakmadan söyle. Yalnızca sonuncusu kaydedilir. Tür sonradan değiştirilebilir (`prose`).
- Ses: yazılan her kelime okunur; satır ve bölüm bitince tamamı okunur. Hızlı yazınca kelimeler birikir ve birlikte okunur, yeni kelime uzun okumayı keser. "Ses açık" düğmesi bu cihaz için kapatır.
- Kısayollar: yazarken ↓ dinle, → kelimeyi göster, Ctrl+Enter adımı geç. Okurken kartlardakiler: boşluk, ←, →, D.
- Kod: `src/lib/recite.ts`, `src/components/recite-view.tsx`.

### Tekrar günleri nasıl hesaplanır?

- Ayrı bir kayıt yoktur: takvim her bölümün cevaplarından hesaplanır (`src/lib/review.ts`), bu yüzden cihazlar arasında kendiliğinden eşitlenir.
- Günü gelince bilinirse sıradaki aralığa geçer, takılınırsa 1 günden yeniden başlar. Erken çalışma takvimi ilerletmez. Aralık, tekrarın yapıldığı günden sayılır.
- Şimdilik yalnızca metinlerde. Kart gruplarında eski kartları kısa tur getirir.

### Bildirimler nasıl çalışır?

- Ana sayfada "Tekrarlar"ın altından her cihazda ayrı açılır. iPhone'da önce ana ekrana eklemek gerekir. `npm run dev` ile çalışmaz, service worker ister.
- Sunucuya cihazın bildirim adresi ve metinlerin sıradaki tekrar günleri gider; metnin adı ve içeriği gitmez (`hatirlatmalar` tablosu). Eşitleme açıksa bir cihazda çalışınca diğerinin günleri de yenilenir.
- Vercel Schedules her gün 09.00-09.15 arasında (Türkiye) `/api/gunluk`'u çalıştırır (`vercel.json`); adres dışarıya kapalıdır. Gününde, yapılmazsa 1, 3 ve 7 gün sonra hatırlatır, sonra bırakır. Kurallar: `src/lib/reminder-rules.ts`.
- Anahtarlar: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (Vercel ve `.env.local`). Değişirse bütün cihazlarda yeniden açmak gerekir.
- Ücretsiz: Vercel Hobby ayda 5.000 çalışmaya izin verir, bu görev yaklaşık 30 kullanır.

### Sayfalar

| Adres | İçerik |
|---|---|
| `/` | Gruplar (yedekleme üst barda) |
| `/grup?id=...` | Gruptaki kartlar, ekleme ve düzenleme |
| `/istatistik?id=...` | Grubun istatistikleri |
| `/magaza` | Hazır gruplar, kitaplığa ekleme |
| `/api/magaza` | Mağaza listesi; `?id=...` ile tek grup, kartlarıyla |
| `/esitle#...` | QR kodun açtığı, cihazı eşitlemeye ekleyen sayfa |
| `/api/esitle` | Eşitleme API'si |
| `/api/hatirlatma` | Bildirimi açma, kapama ve tekrar günleri |
| `/api/gunluk` | Bildirimleri gönderen günlük görev |
| `/oyna?id=...` | Oynatma ekranı (`&tur=1` 20 kartlık tur, `&karistir=1` karışık, `&zor=1` yalnızca zorlanılanlar; metinde `&bolum=2`, `&bolum=hepsi` ya da `&bolum=tekrar`) |

Bütün sayfalar statik; sunucu kodu yalnızca eşitleme, mağaza ve bildirim API'leri. Bu, PWA'yı kolaylaştırır.

### Veri yapısı

```ts
type Card = { id: string; front: string; back: string; answers?: number[]; edited?: number }; // cevaplar saniye, "Bilemedim" eksi
type Group = { id: string; name: string; lang?: string; prose?: boolean; edited?: number; cards: Card[] };
type Data = { version: 1; groups: Group[]; deleted?: Record<string, number> };
```

### Oynatma ekranı taslağı

```
  ← Fransızca Fiiller            3 / 50
  ━━━━──────────────────────────────────

        ┌──────────────────────┐
        │                      │
        │         être         │
        │                      │
        └──────────────────────┘

            [ Arkasını göster ]

  Arka açılınca:  [ Bilemedim ]  [ Bildim ]
```

## Kapsam dışı (şimdilik)

Kullanıcı hesabı, resimli veya sesli kart, başkalarıyla paylaşma.
