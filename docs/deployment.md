# Üretim Yayınlama Rehberi

Şartname 44. bölüm. Bu belgedeki hiçbir değer gerçek gizli bilgi içermez;
tüm anahtarlar yayınlama sırasında ortam değişkeni olarak verilir.

## 1. Ortamlar

| Ortam    | Amaç                 | Veritabanı           |
| -------- | -------------------- | -------------------- |
| Yerel    | Geliştirme           | `yapi_market_dev`    |
| Önizleme | Yayın öncesi kontrol | Ayrı bir veritabanı  |
| Üretim   | Canlı site           | Yönetilen PostgreSQL |

Uygulama tek kurulum modelidir (şartname 34.3): her işletme için ayrı kurulum
yapılır, tüm firma bilgileri veritabanından okunur.

## 2. Gereksinimler

- Node.js 22+
- PostgreSQL 14+ (yönetilen hizmet önerilir)
- Kalıcı dosya depolama: S3 uyumlu nesne depolama (üretim için önerilir)
- SMTP erişimi (form bildirimleri için)

## 3. Ortam değişkenleri

`.env.example` dosyasını temel alın. Üretimde en az şunlar tanımlanmalıdır:

```
DATABASE_URL=postgresql://...
APP_URL=https://alanadiniz.example      # HTTPS ve gerçek alan adı
AUTH_SECRET=<openssl rand -base64 32>

STORAGE_PROVIDER=s3
STORAGE_BUCKET=...
STORAGE_REGION=...
STORAGE_ENDPOINT=https://...
STORAGE_ACCESS_KEY=...
STORAGE_SECRET_KEY=...

EMAIL_PROVIDER=smtp
SMTP_HOST=...
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
EMAIL_FROM=bildirim@alanadiniz.example
```

Uygulama açılışta ortam değişkenlerini doğrular. `STORAGE_PROVIDER=s3` veya
`EMAIL_PROVIDER=smtp` seçildiğinde ilgili değerler eksikse uygulama **açılmaz**;
sessizce yerel diske veya "gönderildi" durumuna düşmez.

`APP_URL` canonical adres, sitemap ve e-posta bağlantılarında kullanılır.
Yanlış verilirse arama motorları yanlış adres indeksler.

## 4. Yayınlama adımları

```bash
# 1. Bağımlılıklar (yalnızca kilit dosyasından)
npm ci

# 2. Veritabanı şeması — seed ÇALIŞTIRILMAZ
npm run db:deploy

# 3. Derleme
npm run build

# 4. Başlatma
npm start        # veya süreç yöneticisi / konteyner komutu
```

Seed komutu (`npm run db:seed`) üretimde çalıştırılmamalıdır: örnek kategori,
marka, ürün ve talep oluşturur ve mevcut veriyi siler.

### İlk yönetici

```bash
npm run create-admin
# veya
npm run create-admin -- --name="Ad Soyad" --username=yonetici --email=yonetici@alanadiniz.example
```

Parola `ADMIN_PASSWORD` ile verilebilir; verilmezse güçlü bir parola üretilip
bir kez ekrana yazılır. Parola hiçbir yerde açık metin saklanmaz. Kurulumdan
sonra `ADMIN_PASSWORD` satırını ortamdan kaldırın.

## 5. Depolama (S3 uyumlu)

`src/server/media/storage.ts` sağlayıcıdan bağımsız bir arayüz sunar:

- `local` — dosyalar depo dışındaki `uploads/` klasörüne yazılır. Geliştirme
  içindir; birden fazla sunucu örneğinde veya kalıcı olmayan disklerde
  kullanılmamalıdır.
- `s3` — AWS S3, Cloudflare R2, MinIO, Backblaze B2 gibi S3 uyumlu servisler.

Uç adresi biçimleri:

| Sağlayıcı     | `STORAGE_ENDPOINT`                                 | `STORAGE_REGION` |
| ------------- | -------------------------------------------------- | ---------------- |
| AWS S3        | `https://s3.<bolge>.amazonaws.com`                 | Bölge kodu       |
| Cloudflare R2 | `https://<hesap-kimligi>.r2.cloudflarestorage.com` | `auto`           |
| MinIO         | `https://minio.<sunucunuz>`                        | Sunucu ayarı     |

Kova ayarları:

- Kova **herkese açık olmamalıdır**. Dosyalar uygulamanın yetkili uçlarından
  sunulur (`/api/media/[id]`, `/api/admin/inquiry-attachments/[id]`).
- Erişim anahtarı yalnızca bu kovaya yazma/okuma/silme yetkisine sahip olmalıdır.

Yerel depolamadan S3'e geçerken `uploads/` klasöründeki dosyalar aynı anahtar
yapısıyla (`2026/<uuid>.png`, `inquiries/2026/<uuid>.pdf`) kovaya kopyalanmalıdır;
veritabanındaki `storageKey` değerleri değişmez.

## 6. E-posta (SMTP)

`EMAIL_PROVIDER=smtp` seçildiğinde:

- 465 portunda doğrudan TLS, diğer portlarda STARTTLS zorunlu tutulur.
- Sertifika doğrulaması hiçbir durumda kapatılmaz; en düşük TLS sürümü 1.2'dir.
- `SMTP_USER` boş bırakılırsa kimlik doğrulamasız sunucu kabul edilir.

Bildirim alıcıları koddan değil, **yönetim panelinden** yönetilir:
`Site Ayarları → İletişim Bilgileri → Bildirim e-posta adresleri`.

Gönderim başarısız olursa talep kaydı korunur, hata talebin üzerine yazılır ve
panelde "Bildirim gönderilemedi" uyarısı görünür (şartname 31.3).

## 7. Hata izleme

`src/lib/error-reporting.ts` sağlayıcıdan bağımsız bir giriş noktasıdır.
Varsayılan davranış sunucu günlüğüne yazmaktır. Bir servis bağlanacaksa
uygulama başlangıcında `setErrorReporter(...)` çağrılır; başka hiçbir dosya
değişmez. Hata kayıtlarına parola, jeton veya dosya içeriği geçirilmemelidir.

## 8. Güvenlik başlıkları

Güvenlik başlıkları ve içerik güvenliği politikası `src/middleware.ts`
dosyasındadır: nonce tabanlı CSP, `nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy`, `Permissions-Policy` ve üretimde HSTS.

HSTS yalnızca HTTPS üzerinden anlamlıdır; alan adı ve sertifika bağlandıktan
sonra doğrulanmalıdır.

## 9. Arama motorları

- `robots.txt` üretim dışı ortamlarda **tüm siteyi kapatır**. Üretimde açılması
  için `NODE_ENV=production` ve gerçek bir `APP_URL` gerekir.
- Yönetim paneli ve API uçları hiçbir ortamda indekslenmez.
- `sitemap.xml` yalnızca yayındaki ve aktif içeriği listeler.

## 10. Yayın sonrası

`docs/acceptance-checklist.md` içindeki üretim öncesi listeyi tamamlayın.
`docs/backup-restore.md` yedekleme kurulumunu anlatır.
