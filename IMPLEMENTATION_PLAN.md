# Uygulama Planı

Bu plan `yapi-market-web-uygulamasi-teknik-sartname.md` dosyasını esas alır.
Şartnamenin 45. bölümündeki 9 geliştirme aşaması, daha küçük ve bağımsız teslimlere
bölünerek aşağıdaki 13 aşamaya (0–12) dağıtılmıştır. Öncelikler şartname 46. bölümdeki
P0 / P1 / P2 sınıflandırmasına uyar.

## Kesinleşen teknoloji yığını

Şartname 34.1'de önerilen yığın kabul edilmiştir. Öneri olarak bırakılan noktalarda
en düşük bakım maliyetli ve bağımlılığı az olan seçenek tercih edilmiştir:

| Konu            | Karar                                                        | Gerekçe                                                                                                                    |
| --------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Çatı            | Next.js App Router + TypeScript (strict)                     | Şartname 34.1                                                                                                              |
| Stil            | Tailwind CSS + CSS değişkeni tabanlı tema tokenları          | Şartname 6.5, 34.1                                                                                                         |
| Veritabanı      | PostgreSQL                                                   | Şartname 34.1                                                                                                              |
| ORM             | Prisma                                                       | Şartname 34.1                                                                                                              |
| Doğrulama       | Zod (istemci + sunucu ortak şema)                            | Şartname 30, 34.1                                                                                                          |
| Form            | Sunucu eylemleri + Zod; ek form paketi kullanılmadı          | Şartname 34.1 öneriydi; alanlar sunucuda doğrulandığı için ek paket gerekmedi                                              |
| Oturum          | Veritabanı destekli oturum + HttpOnly çerez                  | Ek paket gerektirmez; şartname 27.2'deki "parola değişiminde diğer oturumları sonlandırma" gereksinimini doğrudan karşılar |
| Parola          | Argon2id                                                     | Şartname 34.1                                                                                                              |
| Çok dil         | Hafif özel sözlük (JSON) + `[locale]` segmenti               | Şartname 20; harici i18n paketine bağımlılık gereksiz                                                                      |
| Görsel depolama | Adaptör arayüzü: geliştirmede yerel disk, üretimde S3 uyumlu | Şartname 23.1, 34.2                                                                                                        |
| E-posta         | Adaptör arayüzü; sağlayıcı yapılandırılabilir (Aşama 9)      | Şartname 31.2                                                                                                              |
| Test            | Vitest (birim/entegrasyon) + Playwright (E2E)                | Şartname 39                                                                                                                |
| XLSX            | `read-excel-file` + `write-excel-file` (Aşama 10)            | Şartname 21.2 `.xlsx` ister; iki odaklı paket, toplam 8 bağımlılık. CSV için harici paket kullanılmadı                     |

Notlar:

- Yerel makinede PostgreSQL ve Docker kurulu değildir. Aşama 2'de yönetilen bir
  PostgreSQL örneğinin (ücretsiz katman yeterli) `DATABASE_URL` değeri gerekecektir.
- Hiçbir işletmeye özgü bilgi (firma adı, telefon, adres, şehir, WhatsApp numarası,
  logo) kaynak koda yazılmayacaktır — şartname 48.3.
- Fiyat, sepet, ödeme, stok adedi ve ürün varyantı hiçbir aşamada eklenmeyecektir —
  şartname 3.2, 3.3.

---

## Aşama 0 — Proje analizi ve planlama

- **Amaç:** Mevcut durumu tespit etmek, teknoloji yığınını kesinleştirmek ve
  aşamalı teslim planını yazmak.
- **Ana işler:**
  - Proje klasörünün ve şartnamenin incelenmesi
  - Teknoloji kararlarının kesinleştirilmesi
  - `IMPLEMENTATION_PLAN.md` oluşturulması
  - `.gitignore` ve `.env.example` hazırlanması
- **Bağımlılık:** Yok
- **Tamamlanma kriterleri:** Plan dosyası, `.gitignore` ve `.env.example` mevcut;
  henüz uygulama kodu üretilmemiş.
- **Durum:** Tamamlandı

## Aşama 1 — Temel proje kurulumu

Şartname aşaması: 1 (Temel proje ve mimari)

- **Amaç:** Çalışan, boş ama doğru yapılandırılmış bir Next.js iskeleti.
- **Ana işler:**
  - Next.js App Router + TypeScript strict kurulumu
  - Tailwind CSS ve tema tokenları (nötr başlangıç teması)
  - Şartname 35'teki klasör yapısının iskeleti
  - ESLint + Prettier
  - Ortam değişkeni doğrulaması (Zod ile, uygulama açılışında)
  - `/api/health` sağlık kontrolü
  - Boş fakat çalışan ana sayfa
- **Bağımlılık:** Aşama 0
- **Tamamlanma kriterleri:** `npm run build`, lint ve type-check hatasız;
  ana sayfa ve sağlık kontrolü yanıt veriyor.
- **Durum:** Tamamlandı

## Aşama 2 — Veritabanı ve temel veri modeli

Şartname aşaması: 1 (veritabanı) — veri modeli şartname 28

- **Amaç:** P0 veri modellerinin şemaya ve veritabanına aktarılması.
- **Ana işler:**
  - Prisma kurulumu ve bağlantı
  - P0 modelleri: AdminUser, SiteSettings(+Translation), Category(+Translation),
    Brand(+Translation), Product(+Translation), ProductImage,
    ProductSpecification, MediaAsset, Inquiry(+Attachment/StatusHistory)
  - Enum'lar: StockStatus, SalesUnit, PublicationStatus, InquiryType, InquiryStatus
  - Şartname 26.3'teki indeksler
  - İlk migration
  - Geliştirme seed altyapısı (işletmeden bağımsız, jenerik demo veri)
  - Veritabanı bağlantı kontrolü
- **Bağımlılık:** Aşama 1
- **Tamamlanma kriterleri:** Migration uygulanıyor, seed çalışıyor,
  Prisma Client tip üretimi hatasız.
- **Durum:** Tamamlandı

## Aşama 3 — Yönetici kimlik doğrulama

Şartname aşaması: 2 — şartname 19, 27.2, 27.3

- **Amaç:** Güvenli admin girişi ve korumalı rotalar.
- **Ana işler:**
  - Argon2id parola özeti
  - Veritabanı destekli oturum + HttpOnly/Secure/SameSite çerez
  - `/admin/login`, çıkış, oturum süresi
  - Tüm `/admin` rotaları ve sunucu eylemleri için yetkilendirme kontrolü
  - Giriş denemesi oran sınırlaması ve başarısız giriş logu
  - İlk yönetici oluşturma komutu (`npm run create-admin`)
- **Bağımlılık:** Aşama 2
- **Tamamlanma kriterleri:** Yetkisiz istek admin rotalarına erişemiyor;
  giriş/çıkış çalışıyor; ilk yönetici komutla oluşturulabiliyor.
- **Durum:** Tamamlandı

## Aşama 4 — Yönetim paneli kabuğu ve site ayarları

Şartname aşaması: 2 ve 5 — şartname 18.1–18.3, 18.8, 43

- **Amaç:** Panelin iskeleti ve tüm işletme bilgilerinin veriden yönetilmesi.
- **Ana işler:**
  - Admin layout, menü (şartname 43), gösterge paneli kartları
  - Site ayarları: firma bilgileri, iletişim, çalışma saatleri, hizmet bölgesi,
    sosyal medya, tema renkleri, SEO varsayılanları
  - Logo/favicon yükleme için basit medya kaydı
  - Ortak panel davranışları: doğrulama mesajları, toast, silme onayı
- **Bağımlılık:** Aşama 3
- **Tamamlanma kriterleri:** Yönetici firma bilgilerini kod değiştirmeden
  güncelleyebiliyor ve değerler veritabanından okunuyor.
- **Durum:** Tamamlandı

### Aşama 4 — teslim edilenler

Sunucu tarafı:

- Doğrulama şemaları (firma, iletişim, çalışma saatleri, hizmet bölgesi,
  sosyal medya, tema, SEO, hero)
- Ayar servisi: tekil kayıt garantisi, eksik dil satırı onarımı, işlemsel
  güncelleme, her çağrıda `requireAdmin()`
- Şartname 18.8 alan denetimi sonucu eklenen 5 eksik alan (aşağıya bakınız)
- Sağlayıcıdan bağımsız medya katmanı (yerel disk adaptörü) ve `/api/media/[id]`

Arayüz:

- Mobil uyumlu admin kabuğu, çekmece menü, aktif sayfa göstergesi (şartname 43)
- Gösterge paneli: 6 sayaç kartı + son ürünler / son talepler (şartname 18.2)
- `/admin/settings` ve sekiz ayar formu, her biri ayrı kaydedilir
- Çalışma saatleri düzenleyicisi (kapalı gün, öğle arası desteği)
- Logo, favicon, varsayılan ürün görseli ve sosyal paylaşım görseli seçme/yükleme
- Başarı/hata bildirimleri, kaydedilmemiş değişiklik uyarısı, yükleniyor durumları

Testler: Vitest altyapısı + 60 test (47 mevcut, 13 yeni) ve tarayıcıda
40 kontrollük Aşama 4 doğrulaması.

### Aşama 4 — sonraki aşamalara bırakılanlar

- Gösterge panelindeki hızlı ekleme kartları (şartname 18.2): hedef sayfalar
  Aşama 5–7'de doğduğunda eklenecek; çalışmayan buton bırakılmadı (48.18)
- Görsel yeniden boyutlandırma ve küçük önizleme üretimi (şartname 23.3):
  Aşama 6'nın ürün görseli işiyle birlikte
- Üretim için S3 uyumlu depolama adaptörü (şartname 23.1): şu an yalnızca
  `local` sağlayıcı uygulanmıştır, diğer değerde açık hata verir
- Silme onay diyaloğu: bu aşamada yıkıcı işlem bulunmadığı için eklenmedi,
  ilk gerçek silme işlemiyle (Aşama 5) gelecek — **Aşama 5'te eklendi**

### Şartname 18.8 alan denetimi (27 Temmuz 2026)

Ayar grupları şartname 18.8 ile madde madde karşılaştırıldı. Eksik bulunan
5 alan **Aşama 4 kapsamında zorunlu** kabul edilip modele ve doğrulama
şemalarına eklendi; gerekçe: hepsi 18.8'in ayar gruplarında açıkça listeli ve
bu aşamanın teslim ettiği ayarlar sayfasına ait.

| Alan                    | Nereye eklendi                         | Tüketileceği aşama      |
| ----------------------- | -------------------------------------- | ----------------------- |
| Vergi/resmi bilgiler    | `SiteSettings.taxInfo`                 | Aşama 4 formu           |
| Açık/koyu logo seçimi   | `SiteSettings.logoVariant`             | Aşama 7 (header)        |
| İşletme türü            | `SiteSettings.businessType`            | Aşama 11 (yapısal veri) |
| Site doğrulama kodları  | `SiteSettings.siteVerificationCodes`   | Aşama 11 (meta)         |
| Sosyal paylaşım görseli | `SiteSettings.socialShareImageMediaId` | Aşama 11 (Open Graph)   |

Migration: `20260727171252_add_missing_site_settings_fields`.

## Aşama 5 — Kategori ve marka yönetimi

Şartname aşaması: 3 — şartname 13, 18.5, 18.6

- **Amaç:** Katalog taksonomisinin yönetilebilmesi.
- **Ana işler:**
  - Kategori CRUD, iki seviye hiyerarşi kuralları, sıralama, ana sayfada göster
  - TR/EN ad, slug, açıklama ve SEO alanları
  - Marka CRUD, logo, sıralama, aktiflik
  - Güvenli silme kuralları (bağlı kayıt varsa engelleme/pasife alma)
- **Bağımlılık:** Aşama 4
- **Tamamlanma kriterleri:** İki seviyeli kategori ve marka oluşturulabiliyor;
  slug'lar dil içinde benzersiz; bağlı kayıtlı silme engelleniyor.
- **Durum:** Tamamlandı

### Aşama 5 — teslim edilenler

Sunucu tarafı:

- Slug üretimi (`src/lib/slug.ts`): Türkçe karakter eşlemesi, tek tire,
  uzunluk sınırı (şartname 20.4)
- Kategori şeması ve servisi: iki dilde zorunlu ad, dil başına benzersiz slug,
  iki seviye sınırı, kendi altına taşıma yasağı, silme koruması
- Marka şeması ve servisi: slug benzersizliği, güvenli bağlantı doğrulaması,
  bağlı ürünü olan markanın silinmemesi
- `RuleError`: şemadan geçen ama veritabanı durumuna göre reddedilen girdiler
  için ortak hata türü; sunucu eylemi ilgili alanın altında gösterir

Arayüz:

- `/admin/categories` ve `/admin/brands` listeleri (hiyerarşik gösterim,
  bağlı kayıt sayıları, boş durum, sonuç bildirimi)
- Ekleme ve düzenleme sayfaları, ortak `FormSection` kabuğu üzerinde
- Silme onay diyaloğu (`ConfirmDialog`): tarayıcının `<dialog>` öğesi,
  bağlı kayıt varsa gerekçe gösterilir ve silme düğmesi sunulmaz

Testler: 37 yeni test (toplam 97) ve tarayıcıda 47 kontrollük Aşama 5
doğrulaması; Aşama 4'ün 40 kontrolü de yeniden çalıştırıldı.

**Aşama 4 kodunda düzeltilen hata:** React, sunucu eylemi bittiğinde formu
otomatik sıfırlıyordu; doğrulama hatasında yöneticinin yazdığı bütün değerler
siliniyordu. `FormSection` artık gönderilen değerleri hata durumunda alanlara
geri yazıyor. Düzeltme site ayarları formlarını da kapsar.

### Aşama 5 — sonradan tamamlananlar (28 Temmuz 2026)

Aşama 6 öncesinde şu üç konu kapatıldı:

- **Ürün taşıma:** Bağlı ürünü olan kategori artık silinebiliyor; ürünler
  seçilen geçerli kategoriye tek transaction içinde taşınıyor (şartname 18.5).
  Alt kategorisi olan kategori hâlâ silinemiyor.
- **Sıralama arayüzü:** `OrderableList` bileşeni — native HTML5 sürükle-bırak,
  yukarı/aşağı düğmeleri ve klavye desteği. Ek paket kullanılmadı.
- **Yönlendirme altyapısı:** `Redirect` modeli, `src/lib/routes.ts` ve
  `recordPathChanges` eklendi; kategori ve ürün slug'ı değiştiğinde eski
  adres kaydediliyor.

### Aşama 11'e bilinçli olarak bırakılanlar — tamamlandı

- Kaydedilen yönlendirmelerin isteklere uygulanması (308 yanıtı) ✔
- Kategori slug'ı değiştiğinde o kategorideki tüm ürün adreslerinin toplu
  yönlendirilmesi ✔
- Karşılığı olmayan ürün için açıklayıcı 404 davranışı (şartname 24.7) ✔
- Yönlendirme yönetim arayüzü: şartname ayrı bir ekran istemiyor; tablo
  otomatik yönetiliyor (Aşama 11 kararları)

## Aşama 6 — Ürün yönetimi

Şartname aşaması: 3 — şartname 11, 18.4, 23

- **Amaç:** Ürünlerin panelden eksiksiz yönetilmesi.
- **Ana işler:**
  - Ürün CRUD, sekmeli düzenleme (genel, TR, EN, görseller, teknik, SEO, yayın)
  - Stok durumu, satış birimi, `OTHER` için özel birim
  - Teknik özellikler (tekrarlanabilir TR/EN satırlar), kullanım alanları
  - Öne çıkan, taslak/yayın/arşiv durumları ve yayın doğrulaması
  - Görsel yükleme, sıralama, alternatif metin, optimizasyon
  - Toplu işlemler
- **Bağımlılık:** Aşama 5
- **Tamamlanma kriterleri:** Eksik EN alanıyla yayınlama engelleniyor;
  tam ürün oluşturulup yayınlanabiliyor.
- **Durum:** Tamamlandı

### Aşama 6 — teslim edilenler

Sunucu tarafı:

- `src/server/products/schemas.ts`: ürün doğrulama şeması, stok/birim/yayın
  enum'ları ve Türkçe etiketleri, yayınlama doğrulaması (`publishBlockers`)
- `src/server/products/service.ts`: CRUD, arşivleme, kalıcı silme, çoğaltma,
  toplu işlemler, veritabanında filtreleme/arama/sıralama/sayfalama
- `src/server/products/constants.ts`: istemcide de kullanılan liste sabitleri
- `src/server/products/options.ts`: aktif kategori ve marka seçenekleri

Arayüz:

- `/admin/products` listesi: ana görsel, kategori, marka, stok, durum
  etiketleri, güncelleme tarihi, satır seçimi ve toplu işlem çubuğu
- Filtre çubuğu: arama, kategori, marka, yayın durumu, stok durumu, sıralama.
  Filtreler adres satırında taşınır ve sayfalamada korunur.
- `/admin/products/new` ve `/admin/products/[id]`: şartname 18.4'teki
  bölümler (genel, stok/tanımlayıcılar, TR içerik, EN içerik, görseller,
  teknik bilgiler, SEO, yayın durumu)
- Görsel alanı: çoklu yükleme, sürükle-bırak ve düğmeyle sıralama, ilk görsel
  ana görsel, TR/EN alternatif metin, kaldırma
- Teknik özellik alanı: dinamik satırlar, sıralama, silme
- Slug ad yazılırken üretilir; yönetici elle değiştirirse üzerine yazılmaz
- Gösterge paneline "Hızlı ürün ekle" ve "Hızlı kategori ekle" eklendi

Testler: 58 yeni test (toplam 171) ve tarayıcıda 56 kontrollük doğrulama.

### Aşama 6 — kapsam dışı bırakılanlar (şartname gereği)

- **Fiyat alanı yok** — şartname 3.3 fiyat gösterimini yasaklıyor.
- **Stok adedi yok** — şartname 11.4: "Stok adedi tutulmamalıdır."
- **Ürün varyantı yok** — şartname 3.2.
- **İndirilebilir teknik doküman** (şartname 11.2 isteğe bağlı listesi):
  veri modelinde (şartname 28.8) karşılık gelen alan bulunmadığı için
  eklenmedi; yeni alan gerekirse ayrıca raporlanacak.
- **Görsel yeniden boyutlandırma / küçük önizleme** (şartname 23.3):
  `sharp` bağımlılığı gerektirir, Aşama 11'in görsel optimizasyonu ile.
- **Toplu dışa aktarma** (şartname 41.4'teki "Dışa aktar"): Aşama 10.

## Aşama 7 — Halka açık site ve ürün kataloğu

Şartname aşaması: 4 ve 5 — şartname 7–11, 13–15, 20

- **Amaç:** Ziyaretçi tarafının iki dilde yayına hazır hale gelmesi.
- **Ana işler:**
  - `[locale]` yönlendirmesi, dil değiştirici, çeviri sözlükleri
  - Header, footer, mobil menü, ekmek kırıntısı
  - Ana sayfa bölümleri (şartname 9.1)
  - Katalog: filtreleme, arama, sıralama, sayfalama, boş durum
  - Ürün detay sayfası ve görsel galerisi
  - Markalar, Hakkımızda, İletişim (harita, çalışma saatleri)
  - Mobil uyumluluk
- **Bağımlılık:** Aşama 6
- **Tamamlanma kriterleri:** TR/EN URL'ler çalışıyor, kataloğa girilip ürün
  detayına ulaşılabiliyor, hiçbir yerde fiyat görünmüyor.
- **Durum:** Tamamlandı

### Aşama 7 — teslim edilenler

Altyapı:

- `src/lib/i18n/locales.ts` ve `dictionaries.ts`: dil kodları, TR/EN arayüz
  sözlükleri. Sözlük istemci bileşenlerine de geçtiği için yalnızca düz metin
  içerir.
- `src/lib/routes.ts`: halka açık adresler tek yerden üretilir.
  `next.config.ts` içindeki yeniden yazma kuralları `/tr/urunler` ve
  `/en/products` gibi dile özgü segmentleri klasör adlarına bağlar.
- `src/server/public/catalog.ts`: ziyaretçiye açık sorgular; yalnızca yayında
  ve aktif kayıtlar döner.

Sayfalar: ana sayfa, katalog, kategori, ürün detayı, markalar, hakkımızda,
iletişim — hepsi iki dilde. Kök adres varsayılan dile yönlendirilir.

Bileşenler: üst bilgi (mobil çekmece + dil seçici), alt bilgi, ekmek kırıntısı,
ürün kartı, katalog filtreleri, ürün galerisi, sabit mobil iletişim çubuğu.
`Pagination` ve `StatusBadge` ortak klasöre taşındı ve dil parametresi aldı.

Testler: 38 yeni test (toplam 209) ve tarayıcıda 68 kontrol.

### Aşama 7 — sonradan tamamlananlar (28 Temmuz 2026)

İlk teslimde veri modeli eksikliği nedeniyle atlanan üç bölüm, gerekli
alanlar eklenerek yönetilebilir hale getirildi:

- **"Neden bizi tercih etmelisiniz"** (şartname 9.1): `HomepageFeature` +
  `HomepageFeatureTranslation` modelleri. Dinamik liste; ekleme, silme,
  sıralama, aktif/pasif, isteğe bağlı ikon görseli, iki dilde başlık
  (zorunlu) ve açıklama.
- **Mağaza fotoğrafları** (şartname 9.6): `StorePhoto` modeli. Çoklu
  yükleme, sıralama, iki dilde alternatif metin, aktif/pasif, boş galeri
  durumu. Lightbox eklenmedi — şartname 9.6 "zorunlu değildir" diyor ve
  yeni paket gerektirirdi.
- **Ana tanıtım görseli** (şartname 9.2): `SiteSettings.heroImageMediaId` ve
  `SiteSettingsTranslation.heroImageAlt`. Görsel yoksa metin tek sütunda
  kalır; `width`/`height` tanımlı olduğu için yüklenirken sayfa kaymaz.
  Masaüstü/mobil ayrı görsel şartnamede bulunmadığı için eklenmedi.

Migration: `20260728124655_add_homepage_content_and_hero_image` — yalnızca
yeni tablolar ve nullable/varsayılanlı sütunlar; veri kaybı yoktur.

### Aşama 11'e bırakılanlar (Aşama 7) — tamamlandı

- Canonical, hreflang etiketleri ve dil tercihi çerezi (şartname 24.1) ✔
- Dahili klasör adlarının (`/tr/catalog`) yönlendirilmesi ✔
- Görsel optimizasyonu ve `next/image` kullanımı (şartname 23.3) ✔

## Aşama 8 — WhatsApp ve iletişim akışları

Şartname aşaması: 4 — şartname 12, 11.6, 8.3

- **Amaç:** Yapılandırılmış WhatsApp talebinin çalışması.
- **Ana işler:**
  - Miktar alanı ve birim davranışı (tam sayı/ondalık, normalizasyon)
  - Şablon değişkenleriyle mesaj üretimi ve dil davranışı
  - Panelden şablon/numara/URL/SKU ayarları ve şablon doğrulaması
  - Telefon, WhatsApp ve yol tarifi butonları, sabit mobil iletişim çubuğu
- **Bağımlılık:** Aşama 7
- **Tamamlanma kriterleri:** Mesaj doğru ürün, miktar, birim ve bağlantıyı
  içeriyor; mesaj yalnızca kullanıcı tarafından gönderiliyor.
- **Durum:** Tamamlandı

### Aşama 8 — kabul kriterleri ve karşılanma durumu

| Kriter (şartname)                                                 | Durum                                                                  |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Ürün sayfasında miktar alanı (11.6)                               | Var; tam sayı birimlerinde tam sayı, metre/kg/litrede ondalık, en az 1 |
| Ondalık ayırıcı normalizasyonu (11.6)                             | Virgül nokta olarak okunur                                             |
| Yapılandırılmış mesaj (12.2, 12.3)                                | Şablondan üretilir, kullanıcı gönderir                                 |
| Birim adının dile göre çevrilmesi (12.4)                          | Sözlükten; `OTHER` biriminde ürünün özel adı                           |
| TR sayfada TR, EN sayfada EN mesaj (12.4)                         | Doğrulandı                                                             |
| Yönetilebilir numara, TR/EN şablon, URL ve SKU seçenekleri (12.5) | Site ayarlarında                                                       |
| Desteklenen değişkenlerin gösterilmesi (12.5)                     | Ayar formunda liste + canlı önizleme                                   |
| Bilinmeyen değişkende uyarı (12.5)                                | Kaydetme engellenir, uyarı gösterilir                                  |
| Mesajda fiyat bulunmaması (3.3)                                   | Test edilir                                                            |

### Aşama 8 — teslim edilenler

- `src/lib/whatsapp.ts`: numara sadeleştirme, şablon değişkenleri, mesaj
  üretimi ve bağlantı üretimi. Saf fonksiyonlar; birim testleri buna yazılır.
- `src/lib/quantity.ts`: birime göre miktar doğrulaması.
- `src/server/settings/whatsapp-schemas.ts`: şablon doğrulaması. Şablonlar
  mevcut `SiteSettings.whatsappSettings` JSON alanında saklandığı için yeni
  veritabanı sütunu gerekmedi.
- `WhatsappForm`: değişken listesi, canlı TR/EN önizleme, bilinmeyen ve
  eksik zorunlu değişken uyarıları.
- `ProductInquiry`: erişilebilir miktar alanı ve "WhatsApp'tan Bilgi Al"
  düğmesi. Numara geçersizse bozuk bağlantı üretilmez, açıklama gösterilir.

**Telefon numarası:** `+`, boşluk, parantez ve tire temizlenir. `wa.me`
uluslararası biçim istediği için ülke kodu olmadan `0` ile başlayan yerel
numara reddedilir; ülke kodu tahmin edilmez.

**Genel WhatsApp bağlantıları** (üst bilgi, ana sayfa, mobil çubuk) ürün
mesajı taşımaz; ürüne özel bağlam yalnızca ürün sayfasındadır.

### Aşama 9'a bilinçli olarak bırakılanlar

- Genel iletişim formu ve toplu alım formu (şartname 15.1, 16)
- Dosya yükleme, spam koruması ve e-posta bildirimi (şartname 16.3, 31)

## Aşama 9 — Formlar ve talep yönetimi

Şartname aşaması: 6 — şartname 16, 17, 31

- **Amaç:** Taleplerin toplanması, saklanması ve yönetilmesi.
- **Ana işler:**
  - Toplu alım formu ve genel iletişim formu
  - Güvenli dosya yükleme (uzantı + MIME, boyut, güvenli ad, yetkili indirme)
  - Spam koruması (oran sınırlama, honeypot, süre kontrolü)
  - E-posta bildirimi (kayıt e-postadan bağımsız kalır)
  - Admin talep listesi, filtreler, durum yönetimi, durum geçmişi, iç notlar
- **Bağımlılık:** Aşama 8
- **Tamamlanma kriterleri:** Geçerli form kaydediliyor, panelde "Yeni" olarak
  görünüyor, e-posta hatası kaydı bozmuyor.
- **Durum:** Tamamlandı

### Aşama 9 — kabul kriterleri ve karşılanma durumu

| Kriter (şartname)                        | Durum                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| Toplu alım formu alanları (16.1)         | Tamamı var; miktar isteğe bağlı, talep türü ve dönüş yöntemi enum'dan       |
| Genel iletişim formu alanları (16.2)     | Tamamı var; iletişim sayfasına gömülü                                       |
| Dosya yükleme güvenliği (16.3, 27.5)     | Uzantı + MIME birlikte, boyut, sayı, güvenli ad, yetkili indirme            |
| Başarı mesajı ve takip numarası (16.4)   | Başarı yalnızca kayıt yazıldıktan sonra; `TLP-` + 10 haneli rastgele değer  |
| E-posta hatası kaydı bozmaz (16.4, 31.3) | Bildirim sonucu talebe yazılır; hata panelde uyarı olarak görünür           |
| Spam koruması (16.5)                     | Honeypot, en kısa doldurma süresi, IP oran sınırı, tekrar gönderim engeli   |
| CAPTCHA kapatılabilir (16.5)             | `CAPTCHA_PROVIDER=none`; sağlayıcı bağımlılığı eklenmedi                    |
| Talep durumları (17.1)                   | `NEW`, `IN_PROGRESS`, `COMPLETED`, `IRRELEVANT`                             |
| Talep detay ekranı (17.2)                | Şartnamedeki 12 başlığın tamamı                                             |
| Durum geçmişi (17.3)                     | Önceki/yeni durum, yönetici, zaman ve isteğe bağlı not                      |
| Filtreler (17.4)                         | Tür, durum, tarih aralığı, ad/firma, telefon, e-posta — hepsi veritabanında |
| Toplu işlemler (17.5)                    | Çoklu durum değişikliği, CSV dışa aktarma, silme yerine arşivleme           |
| Yetkilendirme (27.3)                     | Her servis çağrısı `requireAdmin()` ile ayrıca doğrulanır                   |
| E-posta başlığı enjeksiyonu (27.6)       | Konu tek satıra indirgenir, alıcılar biçim denetiminden geçer               |
| XSS (27.4)                               | Kullanıcı girdisi metin olarak render edilir; e-posta HTML'inde kaçırılır   |
| Form ve bildirim ayarları (18.8)         | Dosya sınırları, izinli türler ve spam değerleri panelden yönetilir         |
| Doğrulama kuralları (30.1, 30.4)         | Uzunluklar, boşluk temizleme, telefon/e-posta biçimi, onay kutusu           |

### Aşama 9 — teslim edilenler

- **Veri modeli:** `InquiryInternalNote` (şartname 28.16), `InquirySubmissionAttempt`
  (oran sınırlama ve tekrar gönderim kaydı) ve `Inquiry` üzerinde bildirim durumu
  alanları. Migration `20260728143904_add_inquiry_notes_notifications_and_spam_log`
  yalnızca yeni tablo, yeni indeks ve varsayılanlı/nullable sütun ekler; veri kaybı
  yoktur. `Inquiry`, `InquiryAttachment` ve `InquiryStatusHistory` ilk migration'da
  zaten tanımlıydı.
- **`src/server/inquiries/`:** `schemas.ts` (TR/EN Zod şemaları), `spam.ts`,
  `attachments.ts`, `notifications.ts`, `service.ts` (gönderim akışı ve panel
  işlemleri), `constants.ts`, `filters.ts`.
- **`src/server/email/`:** sağlayıcıdan bağımsız adaptör arayüzü ve hata
  fırlatmayan `sendEmail`.
- **Halka açık:** `/tr/iletisim` – `/en/contact` sayfasındaki genel iletişim formu ve
  yeni `/tr/toplu-alim` – `/en/bulk-purchase` sayfası. Ortak `InquiryForm` bileşeni
  hata özeti, alan bazlı hata, değer koruma, çift gönderim engeli ve dosya ön
  kontrolü sağlar.
- **Panel:** `/admin/requests` listesi (filtre, sıralama, sayfalama, toplu durum,
  CSV) ve `/admin/requests/[id]` detayı (durum değiştirme, geçmiş, iç not,
  arşivleme, güvenli ek indirme). Ek dosyalar `/api/admin/inquiry-attachments/[id]`
  üzerinden yalnızca yetkiliye sunulur.
- **Ayarlar:** "Form ve Bildirim" bölümü (şartname 18.8). Değerler mevcut
  `SiteSettings.formSettings` JSON alanında saklandığı için yeni sütun gerekmedi.

### Aşama 9 — kararlar ve gerekçeler

- **Ayrı model yerine tek `Inquiry` modeli:** Şartname 28.13 tek model tanımlar;
  iki form aynı tabloya farklı `type` değeriyle yazılır.
- **Genel iletişim formunda tür seçici yoktur.** Şartname 16.2'nin alan listesinde
  böyle bir alan bulunmadığı için eklenmedi; bu form `GENERAL_CONTACT` üretir.
  `BUSINESS_OPPORTUNITY` ve `TECHNICAL_SUPPORT` değerleri modelde ve panel
  filtresinde durur ancak halka açık formlardan üretilmez.
- **Durum geçiş şeması:** Şartname 17.1 durumları sayar, aralarında kısıt tanımlamaz.
  Bu yüzden her durumdan diğerine geçilebilir; yalnızca aynı duruma geçiş ve
  arşivlenmiş talebin durum değişikliği reddedilir.
- **Silme yoktur.** Şartname 17.5 "silme yerine arşivleme" dediği için talepler
  yalnızca arşivlenir ve arşivden çıkarılır.
- **E-posta sağlayıcısı:** `EMAIL_PROVIDER` varsayılanı `none`. Bu durumda bildirim
  denenmez ve talep "Bildirim yapılandırılmamış" olarak işaretlenir. `memory`
  adaptörü test ve geliştirme içindir. SMTP adaptörü henüz yazılmadığı için
  seçilirse bildirim "gönderilemedi" olarak kaydedilir — sahte başarı üretilmez ve
  talep kaydı her durumda korunur.
- **Zaman damgası alanı `defaultValue` ile verilir.** React sunucu eyleminden sonra
  formu sıfırladığı için `value` kullanılsaydı doğrulama hatasından sonraki gönderim
  zaman damgasını kaybedebilirdi.
- **Dosya sayısı sınırı (varsayılan 5)** şartnamede yer almaz; sınırsız yükleme
  kaynak tüketimine açık olduğu için yapılandırılabilir bir varsayılan eklendi.

### Aşama 9 — 21st.dev kullanımı

MCP bağlantısı doğrulandı ve beş arama yapıldı: contact form, business inquiry form,
inquiry admin table, file upload, form error summary. Sonuçların tamamı shadcn/ui,
Radix, TanStack Table veya framer-motion gerektirdiği için kurulmadı; bunun yerine
desenler projenin mevcut bileşenlerine uyarlandı:

- "File Dropzone" → seçilen dosya listesi ve istemci tarafı tür/boyut ön kontrolü
- "Table with Filters" → arama + durum filtresi çubuğu (mevcut `Field` bileşenleriyle)
- "Field (with error)" → alanla ilişkili hata metni; mevcut `Field` deseni korundu

### Aşama 9 — test sonuçları

- Birim ve entegrasyon: **391 test geçiyor** (Aşama 8 sonunda 271; 120 yeni test).
  Yeni dosyalar: `tests/unit/inquiry-schemas.test.ts`,
  `tests/unit/inquiry-protection.test.ts`,
  `tests/integration/inquiry-submission.test.ts`,
  `tests/integration/inquiry-admin.test.ts`.
- Tarayıcı: 66 kontrolün tamamı geçti — TR/EN iletişim ve toplu alım formları,
  geçerli/hatalı gönderim, değer koruma, hata odağı, çift gönderim, tekrar gönderim
  engeli, dosya yükleme ve reddi, panel liste/detay, durum değiştirme, geçersiz
  geçiş, iç not, arşivleme, toplu işlem, CSV, yetkisiz erişim, 375px mobil görünüm
  ve 0px yatay taşma.
- Gerileme: Aşama 8 WhatsApp mesajı, Aşama 7 katalog ve ana sayfa, Aşama 6 ürün
  listesi ve Aşama 4 ayar formu tarayıcıda doğrulandı.
- Bulunan ve düzeltilen hata: `formSettings` şeması kendi çıktısını (`privacyUrl:
null`) okuyamadığı için panelden kaydedilen form ayarları sessizce varsayılana
  düşüyordu. Şema düzeltildi ve gidiş-dönüş için test eklendi.

### Aşama 9 — bilinen durum

- `npm audit`: 3 yüksek önemde uyarı (`postcss` ve `sharp`, `next` üzerinden;
  `brace-expansion`/`minimatch`, `eslint` üzerinden). Tamamı devralınan geçişli
  bağımlılıklardır ve Aşama 9'da yeni paket eklenmemiştir. `npm audit fix --force`
  Next.js'i 9.3.3'e düşüreceği için uygulanmadı; Aşama 11'de sürüm yükseltmeleriyle
  ele alınacaktır.
- SMTP adaptörü Aşama 12'de (yayınlama hazırlığı) yazılacaktır.
- Audit log (şartname 27.7 "talep durumu değişikliği") Aşama 11 kapsamındadır;
  durum değişiklikleri şu anda `InquiryStatusHistory` üzerinde izlenebilir.

## Aşama 10 — İçe ve dışa aktarma

Şartname aşaması: 7 — şartname 21, 22

- **Amaç:** Ürünlerin XLSX/CSV ile toplu yönetimi.
- **Ana işler:**
  - Şablon indirme, dosya okuma, sütun eşleştirme
  - Satır doğrulama, hata/uyarı raporu, önizleme ve onay
  - Tekrar kayıt tespiti ve davranış seçimi
  - İş kaydı (ImportJob/ImportRowResult), sonuç raporu indirme
  - Ürün dışa aktarma (tüm/filtreli/seçili, yeniden içe aktarılabilir biçim)
  - ZIP ile görsel eşleştirme (P1)
- **Bağımlılık:** Aşama 6 (veri), Aşama 4 (panel)
- **Tamamlanma kriterleri:** Hatalı satırlar önizlemede açıklanıyor;
  onaysız hiçbir kayıt veritabanına yazılmıyor.
- **Durum:** Tamamlandı (ZIP ile görsel eşleştirme hariç — P1, aşağıya bakınız)

### Aşama 10 — kabul kriterleri ve karşılanma durumu

| Kriter (şartname)                        | Durum                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| Şablon indirme (21.3, 40.5)              | XLSX (ürünler + teknik özellik + açıklama sayfaları) ve CSV                  |
| Desteklenen dosyalar (21.2)              | `.xlsx` ve `.csv`; `.xls` açık bir uyarıyla reddedilir                       |
| Önerilen sütunlar (21.4)                 | 23 sütunun tamamı; Türkçe başlıklar takma ad olarak tanınır                  |
| Teknik özellik biçimi (21.5)             | Satır içi `Etiket=Değer` ve ikinci sayfa; ikinci sayfa önceliklidir          |
| İçe aktarma adımları (21.6)              | 10 adımın tamamı: okuma, eşleştirme, doğrulama, rapor, önizleme, onay, sonuç |
| Hata türleri (21.7)                      | Görsel dosyası dışındaki 11 türün tamamı satır bazında açıklanır             |
| Kategori/marka oluşturma seçeneği (21.8) | Yükleme formunda iki ayrı seçenek; kapalıyken eşleşmeyen değer hata sayılır  |
| Tekrar kayıt tespiti (21.9)              | Öncelik: `external_id` → `sku` → normalize ad + marka + kategori             |
| Tekrar kayıt davranışı (21.9, 40.5)      | Güncelle / atla / yalnızca yeni ekle — kullanıcı seçer                       |
| İşlem güvenliği (21.10)                  | İş kaydı, satır bazında atomik yazma, kısmi başarıda ayrı raporlama          |
| Onaysız yazma olmaz (tamamlanma kriteri) | Doğrulama adımı hiçbir ürün, kategori veya marka yazmaz; testle kanıtlanır   |
| Sonuç raporu indirme (21.6, 40.5)        | Başarılı ve hatalı satırlar tek CSV raporunda                                |
| Ürün dışa aktarma (22)                   | Tüm, filtrelenmiş ve seçili ürünler; CSV ve XLSX                             |
| Yeniden içe aktarılabilirlik (22)        | Çıktı şablonla aynı sütunları taşır; test dışa aktarıp geri yüklüyor         |
| Yetkilendirme (27.3)                     | Her servis çağrısı ve indirme ucu `requireAdmin()` ile ayrıca doğrulanır     |

### Aşama 10 — teslim edilenler

- **Veri modeli:** `ImportJob` ve `ImportRowResult` (şartname 28.17, 28.18) ile
  `ImportJobStatus`, `ImportRowStatus` ve `ImportDuplicateMode` enum'ları.
  Migration `20260728164421_add_import_jobs` yalnızca yeni enum ve tablo ekler;
  mevcut veriye dokunmaz.
- **`src/server/import/`:** `columns.ts` (sütun tanımları ve otomatik
  eşleştirme), `spreadsheet.ts` (CSV çözümleyici ve XLSX okuma),
  `rows.ts` (satır doğrulama), `service.ts` (doğrulama, uygulama, raporlama),
  `template.ts` (şablon üretimi), `constants.ts` (istemciyle paylaşılan sınırlar).
- **`src/server/export/service.ts`:** üç kapsam (tüm/filtrelenmiş/seçili) ve iki
  biçim (CSV/XLSX).
- **Panel:** `/admin/import` (şablon, yükleme, iş geçmişi),
  `/admin/import/[id]` (önizleme, onay, sonuç, sütun eşleştirme, hata ve uyarı
  listeleri), `/admin/export` (filtreli indirme). Ürün listesine "seçili
  ürünleri dışa aktar" bağlantıları eklendi.
- **Uçlar:** `/api/admin/import-template`, `/api/admin/import-jobs/[id]/report`,
  `/api/admin/products/export`.

### Aşama 10 — kararlar ve gerekçeler

- **Yeni bağımlılık:** XLSX okuma ve yazma için `read-excel-file` ve
  `write-excel-file` eklendi (toplam 8 paket, `npm audit` temiz). Şartname 21.2
  `.xlsx` desteğini istiyor ve mevcut yığında eşdeğeri yoktu; şartname 34.1
  eşdeğer teknoloji seçimine izin verir. CSV için harici paket kullanılmadı.
- **Sütun eşleştirme otomatiktir.** Başlıklar büyük/küçük harf, boşluk, ayırıcı
  ve Türkçe karakter farkları gözetilmeden eşleştirilir; sonuç önizlemede
  gösterilir. Şartname 21.6 eşleştirmeyi bir adım olarak sayar, elle eşleştirme
  arayüzü istemez.
- **İçe aktarılan ürünler taslak gelir.** Yayınlama kararı yöneticinindir;
  mevcut ürünler güncellenirken yayın durumu, görselleri ve SEO alanları korunur.
- **Otomatik oluşturulan kategoriler aktiftir.** Şartname 21.8 taslak/pasif
  oluşturmayı "oluşturulabilir" diye önerir; ancak Aşama 6'daki kural pasif
  kategoriye ürün bağlanmasını engeller. Kategori aktif oluşturulur, önizlemede
  uyarı verilir ve ürünler taslak geldiği için içerik kendiliğinden yayına çıkmaz.
- **Sınırlar:** dosya başına 10 MB ve 2000 satır, dışa aktarmada 5000 ürün
  (şartname 21.10, 22: sunucuyu kilitlememe).
- **21st.dev:** Bu aşamada yeni bir UI deseni doğmadı; ekranlar mevcut panel
  bileşenleriyle (`FormSection`, `Field`, `ConfirmDialog`, `StatusBadge`,
  `StatusBanner`, `PageHeader`) kuruldu. Yeni UI paketi eklenmedi.

### Aşama 10 — test sonuçları

- Birim ve entegrasyon: **472 test geçiyor** (Aşama 9 sonunda 391; 81 yeni test).
  Yeni dosyalar: `tests/unit/import-parsing.test.ts` (36),
  `tests/integration/import-service.test.ts` (44).
- Tarayıcı: 44 kontrolün tamamı geçti — şablon indirme (CSV/XLSX), eksik zorunlu
  sütun uyarısı, geçerli dosya önizlemesi, hatalı satır açıklaması, sütun
  eşleştirme gösterimi, onay öncesi ürün yazılmadığının doğrulanması, onay ve
  uygulama, sonuç raporu, iş geçmişi, tüm/filtrelenmiş/seçili dışa aktarma,
  yetkisiz erişim, 375px mobil görünüm ve 0px yatay taşma. Aşama 9 talep
  listesinde gerileme kontrolü yapıldı.

### Aşama 11'e bırakılanlar (Aşama 10)

- **ZIP ile görsel içe aktarma (şartname 21.11).** Şartname bunu "isteğe bağlı"
  diyor ve şartname 46'da P1'dir; bu turda yapılmadı. `image_filenames` sütunu
  okunur ve doğrulanır, ancak eşleştirme yapılmadığı için satır uyarı üretir.
  İçe aktarılan ürünlerin mevcut görselleri korunur.
- Gelişmiş import geçmişi (P1) — şu anda son 20 iş listelenir, sayfalama yoktur.
- Audit log (şartname 27.7 "içe aktarma ve dışa aktarma") Aşama 11 kapsamındadır;
  şu anda `ImportJob` kaydı kimin ne zaman içe aktardığını gösterir.

## Aşama 11 — SEO, güvenlik ve performans

Şartname aşaması: 8 — şartname 24, 26, 27, 25

- **Amaç:** Yayına uygun kalite seviyesi.
- **Ana işler:**
  - Metadata, canonical, hreflang, Open Graph
  - Dinamik sitemap ve robots.txt
  - Yapısal veri (LocalBusiness, Product, BreadcrumbList, WebSite)
  - Güvenlik başlıkları, CSRF, XSS temizleme, oran sınırlama
  - Audit log (P1), slug yönlendirmeleri (P1)
  - Görsel optimizasyonu, indeks kontrolü, erişilebilirlik denetimi
- **Bağımlılık:** Aşama 9, Aşama 10
- **Tamamlanma kriterleri:** Sitemap/robots doğru, admin indekslenmiyor,
  temel erişilebilirlik ve performans hedefleri karşılanıyor.
- **Durum:** Tamamlandı

### Aşama 11 — kabul kriterleri ve karşılanma durumu

| Kriter (şartname)                         | Durum                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| Benzersiz başlık ve meta açıklama (24.1)  | Her halka açık sayfada; içerikten ve site ayarlarından üretilir            |
| Canonical URL (24.1)                      | Tüm halka açık sayfalarda mutlak adres                                     |
| Dil alternatifleri (24.1)                 | `tr`, `en` ve `x-default`; `x-default` varsayılan dile işaret eder         |
| Open Graph ve sosyal görsel (24.1)        | OG + Twitter kartı; görsel sırası sayfa görseli → site paylaşım görseli    |
| Sitemap (24.2)                            | Ana sayfa, sabit sayfalar, aktif kategoriler, yayındaki ürünler; iki dilde |
| Taslak/pasif içerik sitemap'te yok (24.2) | Sorgu yalnızca `PUBLISHED` + `isActive` + arşivlenmemiş kayıtları alır     |
| robots.txt (24.3)                         | Üretimde admin ve API kapalı; üretim dışında tüm site kapalı               |
| Yapısal veri (24.4)                       | LocalBusiness, WebSite + SearchAction, Product, BreadcrumbList             |
| Ürün şemasında fiyat yok (24.4, 3.3)      | `offers` hiç yazılmaz; testle doğrulanır                                   |
| Yerel SEO (24.5)                          | Ad, adres, telefon, konum, hizmet bölgesi ve çalışma saatleri ayarlardan   |
| Kategori SEO içeriği (24.6)               | Kategori SEO başlığı/açıklaması metadata'ya bağlandı                       |
| Kırık bağlantı ve yönlendirme (24.7)      | Eski ürün/kategori adresleri 308 ile yenisine; karşılığı yoksa 404         |
| Dil URL yapısı ve tercih (7.1)            | Kök adres çerez → tarayıcı dili → varsayılan sırasıyla yönlendirilir       |
| Güvenlik başlıkları, CSRF/XSS (27.4)      | Nonce'lu CSP, `nosniff`, `DENY`, Referrer-Policy, Permissions-Policy, HSTS |
| Audit log (27.7)                          | Şartnamedeki yedi işlem grubunun tamamı kaydedilir                         |
| Görsel optimizasyonu (23.3, 26.1)         | Halka açık görseller `next/image`; hero/logo/galeri `priority`             |
| Performans (26.1)                         | Sunucu tarafı render, tembel yükleme, sayfalama ve indeksler yerinde       |

### Aşama 11 — teslim edilenler

- **`src/middleware.ts`:** güvenlik başlıkları ve CSP, kök adresin dil
  tercihine göre yönlendirilmesi, dil tercihi çerezi ve dahili klasör
  adlarının (`/tr/catalog` → `/tr/urunler`) 308 ile taşınması.
- **`src/server/seo/`:** `metadata.ts` (canonical, hreflang, OG/Twitter, metin
  temizleme) ve `structured-data.ts` (LocalBusiness, WebSite, Product,
  BreadcrumbList). `src/components/public/json-ld.tsx` şemayı güvenle gömer.
- **`src/app/sitemap.ts` ve `src/app/robots.ts`:** dinamik sitemap ve robots.
- **`src/server/audit/`:** `service.ts` (kayıt yazma ve hassas alan temizliği)
  ve `queries.ts` (listeleme, filtreleme, sayfalama). `/admin/audit-logs`
  ekranı eklendi.
- **`resolveRedirect`:** yönlendirme çözümü; zincir sınırlı, döngüde
  yönlendirme uygulanmaz. Ürün ve kategori sayfaları adres bulunamadığında bunu
  kullanır.
- **Kategori slug'ı değişince** o kategorideki tüm ürün adresleri de
  yönlendirilir (Aşama 7'den devredilen eksik).
- **Görseller:** ürün kartı, ürün galerisi, üst bilgi logosu, ana sayfa hero /
  kategori / marka / mağaza görselleri ve markalar sayfası `next/image` kullanır.

### Aşama 11 — kararlar ve gerekçeler

- **Yönlendirmeler ara katmanda değil sayfada çözülür.** Ara katman Edge'de
  çalışır ve Prisma'ya erişemez; adres bulunamadığında sunucu bileşeni
  `resolveRedirect` ile 308 üretir. Statik olan dahili klasör yönlendirmeleri
  ara katmanda kalır.
- **CSP nonce ve `strict-dynamic` kullanır.** `style-src` satır içi stile
  açıktır (Tailwind ve React satır içi stil yazabilir). `frame-src https:`
  bırakıldı: harita gömme adresi panelden yönetilir ve sağlayıcısı önceden
  bilinemez (şartname 15.2).
- **`robots.txt` üretim dışında tüm siteyi kapatır** (şartname 24.3);
  `APP_URL` localhost ise de kapatılır.
- **Panel görselleri `next/image`'a taşınmadı.** Şartname 23.3 halka açık site
  performansını hedefler; panel küçük önizlemeleri oturum arkasındadır ve
  optimizasyon ek fayda sağlamaz.

### Aşama 11 — test sonuçları

- Birim ve entegrasyon: **512 test geçiyor** (Aşama 10 sonunda 472; 40 yeni).
  Yeni dosyalar: `tests/unit/seo.test.ts` (24),
  `tests/integration/redirects-audit.test.ts` (16).
- Tarayıcı: 62 kontrolün tamamı geçti — TR/EN canonical ve hreflang,
  `x-default`, OG/Twitter, yapısal veri (fiyatsız ürün şeması dahil), sitemap
  ve robots, eski slug yönlendirmesi, döngü oluşmaması, olmayan adreste 404,
  dil tercihi ve çerezi, dahili klasör yönlendirmeleri, güvenlik başlıkları,
  `next/image` ile optimize görseller, audit kaydı ve 375px mobil görünüm.
  Aşama 10 içe/dışa aktarma gerileme kontrolü yapıldı.

### Aşama 12'ye bırakılanlar (Aşama 11)

- S3 depolama adaptörü: şartname 23.1 üretim için S3 uyumlu depolama önerir,
  ancak gerçek kimlik bilgisi olmadan bağlantı kurulamaz. Sağlayıcıdan bağımsız
  arayüz Aşama 4'te hazırlandı; yerel disk adaptörü çalışmaya devam ediyor.
- SMTP adaptörü (şartname 31.2) — Aşama 9'da Aşama 12'ye bırakılmıştı.
- Yönlendirme yönetim arayüzü ve elle yönlendirme ekleme: şartname 24.7
  yalnızca "yönlendirme tablosu tutulması önerilir" diyor; tablo tutuluyor ve
  otomatik uygulanıyor, ayrı bir yönetim ekranı istenmiyor.
- `npm audit`: 3 yüksek uyarı (`postcss` ve `sharp`, `next` üzerinden) sürüyor.
  `next@16.2.12` bu dalın son sürümü olduğu için güvenli yükseltme yok;
  `npm audit fix --force` Next.js'i 9.3.3'e düşüreceği için uygulanmadı.
  Güvenli düzeltmeler (`npm audit fix`) uygulandı.

## Aşama 12 — Testler ve yayınlama hazırlığı

Şartname aşaması: 9 — şartname 39, 44, 49

- **Amaç:** Teslim edilebilir, belgelenmiş ve test edilmiş sürüm.
- **Ana işler:**
  - Birim testleri (WhatsApp mesajı, slug, telefon, birim, import doğrulama)
  - Entegrasyon testleri ve temel E2E akışları
  - Hata sayfaları (404/403/500), yüklenme ve boş durumlar
  - Üretim build, migration/seed talimatları, deployment rehberi
  - Yedekleme ve geri yükleme notları, README, kabul kontrol listesi
- **Bağımlılık:** Aşama 11
- **Tamamlanma kriterleri:** Şartname 40'taki kabul kriterleri ve 44.3'teki
  üretim öncesi kontrol listesi karşılanıyor.
- **Durum:** Tamamlandı (kod tarafı; 44.3'teki dış ortam maddeleri yayın
  sırasında doğrulanacak — bkz. `docs/acceptance-checklist.md`)

### Aşama 12 — teslim edilenler

- **SMTP adaptörü** (`src/server/email/smtp.ts`): 465'te doğrudan TLS, diğer
  portlarda STARTTLS zorunlu, TLS 1.2 alt sınırı, sertifika doğrulaması hiçbir
  durumda kapatılmaz. Yapılandırma yalnızca ortam değişkenlerinden gelir.
- **S3 uyumlu depolama adaptörü** (`src/server/media/s3.ts`): PUT/GET/DELETE,
  imzalı istekler, yol geçişi koruması. AWS S3, R2, MinIO ve B2 ile
  `STORAGE_ENDPOINT` üzerinden çalışır. Ağır SDK yerine tek paketlik imzalama
  kitaplığı kullanıldı.
- **Ortam doğrulaması** (`src/lib/env.ts`): `s3` veya `smtp` seçildiğinde
  gerekli değerler zorunludur; eksikse uygulama açılmaz ve sessizce yerel
  diske veya sahte başarıya düşmez.
- **Hata sayfaları**: kök ve dil bazlı 404, halka açık 500, global hata,
  panel hata ve yüklenme durumları, panel "kayıt bulunamadı". Panel hatası
  yığın izi yerine ne olduğunu, verinin kaydedilip kaydedilmediğini ve istek
  kimliğini gösterir (şartname 32.3).
- **403 davranışı**: `/api/admin/*` uçları oturumsuz istekte giriş sayfasına
  yönlendirmek yerine `403 FORBIDDEN` JSON döner (şartname 29.4).
- **Hata izleme** (`src/lib/error-reporting.ts`): sağlayıcıdan bağımsız
  entegrasyon noktası; varsayılanı günlüğe yazmaktır (şartname 32.4).
- **E2E altyapısı**: Playwright, ayrı `E2E_DATABASE_URL` veritabanı,
  `npm run e2e:setup` hazırlığı ve üretim derlemesine karşı çalışan 15 test.
- **CI** (`.github/workflows/ci.yml`): format, lint, typecheck, prisma validate,
  test ve build; ayrı bir işte E2E.
- **Belgeler**: `README.md`, `docs/deployment.md`, `docs/backup-restore.md`,
  `docs/admin-guide.md`, `docs/acceptance-checklist.md` ve
  `docs/ornek-dosyalar/` (şablon + örnek CSV/XLSX).

### Aşama 12 — düzeltilen gerçek hatalar

- **Boş 404 sayfası:** Aşama 11'de kök yerleşim veri beklemeye başlamıştı;
  yanıt akışı sayfa çözülmeden başladığı için `notFound()` sonrasında ziyaretçi
  boş sayfa görüyordu. Yerleşim veri beklemeyecek biçimde düzeltildi.
- **Hata sayfalarında dil:** 404 her zaman Türkçe gösteriliyordu. Ara katman
  isteğin dilini `x-locale` başlığıyla taşıyor; İngilizce adreste İngilizce
  sayfa gösteriliyor ve 500 sayfasının düğme metni de sözlükten geliyor.

### Aşama 12 — test sonuçları

- Birim ve entegrasyon: **540 test geçiyor** (Aşama 11 sonunda 512; 28 yeni).
  Yeni dosyalar: `tests/unit/adapters.test.ts` (23),
  `tests/integration/api-guard.test.ts` (5).
- Uçtan uca: **15 test geçiyor** (Chromium, üretim derlemesine karşı) —
  ana sayfa → kategori → ürün → WhatsApp mesajı; toplu alım formu → dosya →
  gönderim → panelde kayıt; yetkisiz panel ve API erişimi; admin giriş → ürün
  oluşturma → yayınlama doğrulaması → halka açık sayfada doğrulama; içe aktarma
  önizleme → onay → tekrar kayıt davranışı; şablon indirme; TR/EN dil değişimi;
  canonical/hreflang; eski adres yönlendirmesi; dile uygun 404; sitemap/robots;
  işlem kayıtları; 375px mobil görünümde 0px yatay taşma.
- Firefox ve WebKit projeleri yapılandırıldı; yerelde yalnızca Chromium kurulu
  olduğu için `npm run test:e2e:all` bu turda çalıştırılmadı.

### Aşama 12 — production ortamında bekleyenler

Kod tarafı hazırdır; aşağıdakiler dış ortam gerektirir ve tamamlanmış
sayılmamaktadır (`docs/acceptance-checklist.md`):

- Alan adı ve HTTPS sertifikası
- Gerçek SMTP hesabı ve alıcıya ulaşan bildirim
- Gerçek S3 uyumlu hesap ve kova
- Yedeklemenin etkinleştirilmesi ve bir kez geri yükleme denemesi
- Hata izleme sağlayıcısının bağlanması (`ERROR_MONITORING_DSN`)
- Firma bilgilerinin girilmesi, örnek içeriğin kaldırılması, harita ve WhatsApp
  bağlantılarının canlıda denenmesi

### Aşama 12 — bilinen durum

- `npm audit`: 3 yüksek uyarı (`postcss`, `sharp` — `next` üzerinden) sürüyor.
  `next@16.2.12` bu dalın son sürümü olduğu için güvenli yükseltme yoktur;
  `npm audit fix --force` Next.js'i 9.3.3'e düşüreceği için uygulanmadı.
- Geliştirme sunucusunda 404 gövdesi akış nedeniyle geç görünür; üretim
  derlemesinde doğru çalışır. E2E bu yüzden üretim derlemesine karşı koşar.
