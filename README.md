# Yapı Market Web Uygulaması

Yapı market kataloğu ve yönetim paneli. Türkçe/İngilizce halka açık site, ürün
kataloğu, WhatsApp üzerinden ürün talebi, iletişim ve toplu alım formları,
talep yönetimi, Excel/CSV içe–dışa aktarma ve işlem kayıtları içerir.

Gereksinimler `yapi-market-web-uygulamasi-teknik-sartname.md`, teslim durumu
`IMPLEMENTATION_PLAN.md` dosyasındadır.

**Fiyat, sepet, ödeme ve stok adedi bilinçli olarak yoktur** (şartname 3.2, 3.3).

## Teknoloji

| Konu       | Seçim                                          |
| ---------- | ---------------------------------------------- |
| Çatı       | Next.js (App Router) + TypeScript (strict)     |
| Stil       | Tailwind CSS + CSS değişkeni tabanlı tema      |
| Veritabanı | PostgreSQL + Prisma                            |
| Doğrulama  | Zod (sunucu tarafı esas)                       |
| Oturum     | Veritabanı destekli oturum + HttpOnly çerez    |
| Depolama   | Yerel disk (geliştirme) / S3 uyumlu (üretim)   |
| E-posta    | Sağlayıcıdan bağımsız adaptör (SMTP)           |
| Test       | Vitest (birim + entegrasyon), Playwright (E2E) |

## Yerel kurulum

Gereken: Node.js 22+, PostgreSQL 14+.

```bash
# 1. Bağımlılıklar
npm install

# 2. Veritabanları (geliştirme, test ve E2E ayrı olmalıdır)
createdb yapi_market_dev
createdb yapi_market_test
createdb yapi_market_e2e

# 3. Ortam değişkenleri
cp .env.example .env
#    DATABASE_URL, TEST_DATABASE_URL ve E2E_DATABASE_URL değerlerini doldurun.
#    Diğer değerler geliştirme için boş bırakılabilir.

# 4. Şema ve örnek veri
npm run db:migrate
npm run db:seed

# 5. İlk yönetici
npm run create-admin

# 6. Çalıştır
npm run dev        # http://localhost:3000
```

Seed verisi 4 kategori, 2 marka, 3 ürün ve 2 örnek talep oluşturur. Üretimde
seed çalıştırılmaz (bkz. `docs/deployment.md`).

## Komutlar

| Komut                  | Açıklama                                      |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Geliştirme sunucusu                           |
| `npm run build`        | Üretim derlemesi                              |
| `npm start`            | Derlenmiş uygulamayı çalıştırır               |
| `npm run lint`         | ESLint                                        |
| `npm run typecheck`    | TypeScript tip denetimi                       |
| `npm run format:check` | Prettier denetimi (`npm run format` düzeltir) |
| `npm test`             | Birim ve entegrasyon testleri (Vitest)        |
| `npm run test:e2e`     | Uçtan uca testler (Chromium)                  |
| `npm run test:e2e:all` | Chromium + Firefox + WebKit + mobil profil    |
| `npm run e2e:setup`    | E2E veritabanını hazırlar                     |
| `npm run db:migrate`   | Geliştirmede migration üretir ve uygular      |
| `npm run db:deploy`    | Var olan migration'ları uygular (üretim)      |
| `npm run db:seed`      | Örnek veri yükler (yalnızca geliştirme)       |
| `npm run db:studio`    | Prisma Studio                                 |
| `npm run create-admin` | İlk yöneticiyi oluşturur                      |

## Testler

```bash
npm test                 # 540 birim/entegrasyon testi, ayrı test veritabanı
npm run e2e:setup        # E2E veritabanını hazırlar (bir kez veya şema değişince)
npm run test:e2e         # Chromium ile uçtan uca akışlar
```

E2E testleri üretim derlemesine karşı çalışır (`build` + `start`); geliştirme
sunucusu akış ve hata sınırlarını farklı ele aldığı için yayına çıkacak
davranış doğrulanır.

Firefox ve WebKit için tarayıcıların kurulu olması gerekir:

```bash
npx playwright install chromium firefox webkit
npm run test:e2e:all
```

## Belgeler

| Belge                                                        | İçerik                                    |
| ------------------------------------------------------------ | ----------------------------------------- |
| [docs/deployment.md](docs/deployment.md)                     | Üretim yayınlama, SMTP ve S3 yapılandırma |
| [docs/backup-restore.md](docs/backup-restore.md)             | Yedekleme ve geri yükleme                 |
| [docs/admin-guide.md](docs/admin-guide.md)                   | Yönetim paneli kısa kullanım kılavuzu     |
| [docs/acceptance-checklist.md](docs/acceptance-checklist.md) | Kullanıcı kabul ve üretim öncesi liste    |
| [docs/ornek-dosyalar/](docs/ornek-dosyalar/)                 | İçe aktarma şablonu ve örnek CSV/XLSX     |

## Proje yapısı

```
src/
  app/              Next.js rotaları (halka açık site, panel, API uçları)
  components/       Arayüz bileşenleri (public/, admin/)
  lib/              Ortak yardımcılar (i18n, doğrulama, adresler, hata izleme)
  server/           İş mantığı: servisler, şemalar, adaptörler
    audit/          İşlem kayıtları
    auth/           Oturum, parola, yetkilendirme
    email/          E-posta adaptörleri (none / memory / smtp)
    media/          Depolama adaptörleri (local / s3)
    import/ export/ Excel-CSV içe ve dışa aktarma
prisma/             Şema, migration'lar, seed
tests/              unit/ integration/ e2e/
docs/               Yayınlama, yedekleme, kullanım ve kabul belgeleri
```

Bileşenler doğrudan veritabanına erişmez; iş kuralları `src/server` altındaki
servis katmanındadır (şartname 34.4).

## Güvenlik notları

- Tüm doğrulama sunucuda tekrarlanır; istemci doğrulamasına güvenilmez.
- Her sunucu eylemi ve API ucu yetkilendirmeyi ayrıca doğrular.
- Yüklenen dosyalar tahmin edilebilir herkese açık adreslerle sunulmaz.
- Parola, oturum jetonu ve dosya içeriği işlem kayıtlarına yazılmaz.
- İşletmeye özgü hiçbir bilgi (firma adı, telefon, adres) kaynak kodda değildir;
  tümü yönetim panelinden yönetilir.
