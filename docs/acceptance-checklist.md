# Kullanıcı Kabul ve Üretim Öncesi Kontrol Listesi

Şartname 40 ve 44.3. İşaretler:

- **Kodda hazır** — otomatik test veya tarayıcı kontrolüyle doğrulanmıştır.
- **Üretimde doğrulanacak** — dış ortam (alan adı, sertifika, gerçek hesap)
  gerektirir; kod tarafı hazırdır ama yayın sırasında elle doğrulanmalıdır.

---

## 40.1. Ürün kataloğu

| Kriter                                            | Durum       | Kanıt                                               |
| ------------------------------------------------- | ----------- | --------------------------------------------------- |
| Ürünler kategoriye göre filtrelenebiliyor         | Kodda hazır | `tests/integration/public-catalog.test.ts`          |
| Arama ürün adı ve marka üzerinden sonuç getiriyor | Kodda hazır | `tests/integration/public-catalog.test.ts`          |
| Ürün kartında fiyat görünmüyor                    | Kodda hazır | Fiyat alanı veri modelinde yok (şartname 3.3)       |
| Ürün detayında stok durumu ve satış birimi var    | Kodda hazır | `tests/e2e/public-site.spec.ts`                     |
| WhatsApp mesajı doğru ürün ve miktarı içeriyor    | Kodda hazır | `tests/e2e/public-site.spec.ts`, `whatsapp.test.ts` |

## 40.2. Yönetim paneli

| Kriter                                           | Durum       | Kanıt                                          |
| ------------------------------------------------ | ----------- | ---------------------------------------------- |
| Yetkisiz kullanıcı admin sayfasını açamıyor      | Kodda hazır | `tests/e2e/admin.spec.ts`, `api-guard.test.ts` |
| Yönetici ürün ekleyebiliyor ve düzenleyebiliyor  | Kodda hazır | `tests/e2e/admin.spec.ts`                      |
| Kategori ve alt kategori oluşturulabiliyor       | Kodda hazır | `tests/integration/category-service.test.ts`   |
| Marka eklenebiliyor                              | Kodda hazır | `tests/integration/brand-service.test.ts`      |
| Site iletişim bilgileri değiştirilebiliyor       | Kodda hazır | `tests/integration/settings-service.test.ts`   |
| Değişen bilgiler sitede kod değişmeden görünüyor | Kodda hazır | Tüm işletme bilgisi veritabanından okunur      |

## 40.3. Formlar

| Kriter                                 | Durum                     | Kanıt                                          |
| -------------------------------------- | ------------------------- | ---------------------------------------------- |
| Geçersiz alanlar açık hata gösteriyor  | Kodda hazır               | `tests/e2e/inquiry-form.spec.ts`               |
| Geçerli form veritabanına kaydediliyor | Kodda hazır               | `tests/integration/inquiry-submission.test.ts` |
| Panelde "Yeni" durumuyla görünüyor     | Kodda hazır               | `tests/e2e/inquiry-form.spec.ts`               |
| E-posta bildirimi deneniyor            | Kodda hazır               | `tests/integration/inquiry-submission.test.ts` |
| Ek dosya güvenli biçimde saklanıyor    | Kodda hazır               | `tests/integration/inquiry-submission.test.ts` |
| Gerçek alıcıya e-posta ulaşıyor        | **Üretimde doğrulanacak** | SMTP hesabı gerekir                            |

## 40.4. Çok dil

| Kriter                                         | Durum       | Kanıt                           |
| ---------------------------------------------- | ----------- | ------------------------------- |
| Türkçe ve İngilizce URL'ler çalışıyor          | Kodda hazır | `tests/unit/routes.test.ts`     |
| Dil değiştirici karşılık gelen sayfaya gidiyor | Kodda hazır | `tests/e2e/public-site.spec.ts` |
| İngilizce sayfada Türkçe sistem metni yok      | Kodda hazır | `tests/e2e/public-site.spec.ts` |
| `hreflang` ve canonical doğru üretiliyor       | Kodda hazır | `tests/e2e/public-site.spec.ts` |

## 40.5. İçe aktarma

| Kriter                               | Durum       | Kanıt                      |
| ------------------------------------ | ----------- | -------------------------- |
| Kullanıcı şablon indirebiliyor       | Kodda hazır | `tests/e2e/import.spec.ts` |
| XLSX veya CSV önizleniyor            | Kodda hazır | `tests/e2e/import.spec.ts` |
| Hatalı satırlar açıklanıyor          | Kodda hazır | `tests/e2e/import.spec.ts` |
| Tekrar kayıt davranışı seçilebiliyor | Kodda hazır | `tests/e2e/import.spec.ts` |
| Sonuç raporu indirilebiliyor         | Kodda hazır | `tests/e2e/import.spec.ts` |

---

## 44.3. Üretim öncesi kontrol listesi

| #   | Madde                           | Durum                          | Not                                                                   |
| --- | ------------------------------- | ------------------------------ | --------------------------------------------------------------------- |
| 1   | Alan adı bağlandı               | **Üretimde doğrulanacak**      | `APP_URL` gerçek alan adı olmalı; canonical ve sitemap bunu kullanır  |
| 2   | HTTPS çalışıyor                 | **Üretimde doğrulanacak**      | HSTS başlığı üretimde otomatik eklenir; sertifika dış gereksinim      |
| 3   | Veritabanı migration tamamlandı | Kodda hazır                    | `npm run db:deploy`; `npx prisma migrate status` ile doğrulanır       |
| 4   | İlk yönetici oluşturuldu        | Kodda hazır                    | `npm run create-admin`                                                |
| 5   | Örnek içerik kaldırıldı         | **Üretimde doğrulanacak**      | Üretimde seed çalıştırılmaz; çalıştırıldıysa örnek kayıtlar silinmeli |
| 6   | Firma bilgileri girildi         | **Üretimde doğrulanacak**      | `Site Ayarları`; kodda hiçbir işletme bilgisi yok                     |
| 7   | WhatsApp ve telefon test edildi | **Üretimde doğrulanacak**      | Gerçek numara girildikten sonra bağlantılar denenmeli                 |
| 8   | Formlar test edildi             | Kodda hazır                    | E2E kapsıyor; canlıda bir kez uçtan uca denenmeli                     |
| 9   | E-posta alıcıları test edildi   | **Üretimde doğrulanacak**      | SMTP ve gerçek alıcı gerekir                                          |
| 10  | Harita bağlantısı test edildi   | **Üretimde doğrulanacak**      | Gömme adresi panelden girilir                                         |
| 11  | Sitemap ve robots doğrulandı    | Kodda hazır / **doğrulanacak** | Üretilir ve test edilir; canlı adresle son kontrol gerekir            |
| 12  | İngilizce içerik kontrol edildi | Kodda hazır / **doğrulanacak** | Arayüz metinleri hazır; ürün/kategori çevirileri işletmeye ait        |
| 13  | Yedekleme etkin                 | **Üretimde doğrulanacak**      | `docs/backup-restore.md`                                              |
| 14  | Hata izleme etkin               | **Üretimde doğrulanacak**      | Entegrasyon noktası hazır (`src/lib/error-reporting.ts`); DSN gerekir |
| 15  | Yönetim paneli indekslenmiyor   | Kodda hazır                    | `robots.txt` `/admin` ve `/api` kapalı; E2E doğruluyor                |

---

## Yayın öncesi hızlı komut listesi

```bash
npm ci
npm run format:check && npm run lint && npm run typecheck
npm test
npm run build
npx prisma validate
npm run db:deploy
npx prisma migrate status     # "Database schema is up to date" görülmeli
npm run create-admin
```

## Yayın sonrası elle kontrol

1. `https://<alan-adi>` açılıyor ve HTTPS geçerli.
2. `/` adresi dil tercihine göre `/tr` veya `/en` adresine gidiyor.
3. Bir ürün sayfasında WhatsApp bağlantısı doğru mesajı taşıyor.
4. İletişim ve toplu alım formları gönderiliyor; panelde "Yeni" görünüyor.
5. Bildirim e-postası tanımlı alıcıya ulaşıyor.
6. `/robots.txt` üretim kurallarını gösteriyor, `/sitemap.xml` doluyor.
7. `/admin` giriş istiyor; giriş sonrası panel açılıyor.
8. Bir görsel yüklenip ürüne ekleniyor ve sitede görünüyor.
9. Yedek alınıp bir kez geri yükleme denendi.
