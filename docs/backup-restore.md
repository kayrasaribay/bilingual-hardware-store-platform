# Yedekleme ve Geri Yükleme

Şartname 38. bölüm. Yedekleme üretim ortamında kurulur ve düzenli olarak
denenir; bu belge komutları ve sırayı tanımlar.

## Neler yedeklenir

| Veri               | Kaynak                    | Önem                                     |
| ------------------ | ------------------------- | ---------------------------------------- |
| Veritabanı         | PostgreSQL                | Ürünler, talepler, ayarlar, işlem kaydı  |
| Yüklenen dosyalar  | `uploads/` veya S3 kovası | Görseller ve talep ekleri                |
| Ortam değişkenleri | Yayınlama ortamı          | Gizli değerler; ayrı ve şifreli saklanır |

Veritabanı ve dosyalar **birlikte** geri yüklenmelidir: veritabanı dosya
anahtarlarını (`storageKey`) tutar, dosyanın kendisi depolamadadır.

## Veritabanı yedeği

```bash
# Tam yedek (özel biçim, sıkıştırılmış)
pg_dump --format=custom --no-owner --no-privileges \
  --file="yapi-market-$(date +%F-%H%M).dump" "$DATABASE_URL"
```

Öneriler:

- Günlük otomatik yedek; en az 7 günlük geçmiş.
- Yönetilen PostgreSQL kullanıyorsanız sağlayıcının otomatik yedeklerini açın
  ve saklama süresini doğrulayın.
- Yedekler veritabanıyla aynı sunucuda tutulmamalıdır.

## Geri yükleme

```bash
# 1. Uygulamayı durdurun (yazma olmamalı).
# 2. Boş bir veritabanına geri yükleyin.
createdb yapi_market_restore
pg_restore --no-owner --no-privileges \
  --dbname="postgresql://.../yapi_market_restore" "yapi-market-2026-01-01-0300.dump"

# 3. Şema sürümünü doğrulayın.
DATABASE_URL="postgresql://.../yapi_market_restore" npx prisma migrate status

# 4. Uygulamayı bu veritabanına yönlendirip açın.
```

`migrate status` "Database schema is up to date" demiyorsa önce
`npx prisma migrate deploy` çalıştırın.

## Dosya yedeği

### Yerel depolama (`STORAGE_PROVIDER=local`)

```bash
tar -czf "uploads-$(date +%F).tar.gz" uploads/
```

### S3 uyumlu depolama

```bash
# Sağlayıcının kendi araçlarıyla, örn.
aws s3 sync "s3://<kova>" "./uploads-yedek" --endpoint-url "$STORAGE_ENDPOINT"
```

Kovada sürümleme (versioning) varsa açın: yanlışlıkla silinen dosyalar geri
alınabilir.

## İçe aktarma öncesi koruma

Toplu ürün içe aktarması çok sayıda kaydı bir işlemde değiştirebilir
(şartname 38.3). Büyük bir içe aktarmadan **önce** veritabanı yedeği alın:

```bash
pg_dump --format=custom --file="import-oncesi-$(date +%F-%H%M).dump" "$DATABASE_URL"
```

İçe aktarma iki adımlıdır: önizleme onaylanmadan hiçbir kayıt yazılmaz. Yine de
onay sonrası geri alma yolu yedektir; her işin sonucu `/admin/import` altında
ve indirilebilir raporda kayıtlıdır.

## Yedeğin denenmesi

Yedek, geri yüklenebildiği kanıtlanana kadar yedek sayılmaz. En az üç ayda bir:

1. Son yedeği boş bir veritabanına geri yükleyin.
2. `npx prisma migrate status` çalıştırın.
3. Uygulamayı o veritabanına bağlayıp panele girin.
4. Bir ürünün ve bir talebin göründüğünü doğrulayın.
5. Bir görselin açıldığını doğrulayın (dosya yedeğinin de geçerli olduğunu gösterir).

## Saklama ve gizlilik

Talepler kişisel veri içerir (ad, telefon, e-posta, ek dosyalar). Yedekler
şifreli saklanmalı, erişim yetkisi sınırlandırılmalı ve saklama süresi
işletmenin gizlilik politikasıyla uyumlu olmalıdır.
