# Yönetim Paneli Kullanım Kılavuzu

Panel `/admin` adresindedir ve teknik bilgi gerektirmez. Bu kılavuz günlük
işleri kısaca anlatır.

## Giriş

`/admin/login` adresinden kullanıcı adı veya e-posta ile girilir. Art arda
başarısız denemelerde giriş bir süre engellenir. Oturum 12 saat sonra düşer.

## Gösterge paneli

Açılışta yayındaki ürün, taslak ürün, stokta olmayan ürün, kategori sayıları ile
yeni ve işlemdeki talep sayıları görünür. Son eklenen ürünler ve son gelen
talepler listelenir.

## Ürünler

**Yeni ürün:** `Ürünler → Yeni ürün`. Zorunlu alanlar: Türkçe ve İngilizce ad,
Türkçe ve İngilizce kısa açıklama, kategori, stok durumu ve satış birimi.

- Adres (slug) addan üretilir; istenirse elle değiştirilebilir.
- Satış birimi **Diğer** seçilirse özel birim adı iki dilde zorunludur.
- Ürün önce **taslak** kaydedilebilir; zorunlu alanlar tamamlanmadan yayına
  alınamaz. Eksik varsa kaydetmede açık bir uyarı çıkar.
- Görseller sırayla eklenir; **ilk görsel ana görseldir**.
- Fiyat ve stok adedi alanı yoktur.

**Düzenleme:** listeden ürüne tıklayın. Ürün adresi değişirse eski adres yeni
adrese otomatik yönlendirilir; paylaşılmış bağlantılar kırılmaz.

**Kaldırma:** varsayılan davranış **arşivlemedir**. Arşivlenen ürün sitede
görünmez. Kalıcı silme yalnızca arşivlenmiş ürün için ve açık onayla yapılır.

**Toplu işlem:** listeden birden fazla ürün seçip yayınlama, taslağa alma,
arşivleme, aktif/pasif yapma, öne çıkarma işlemleri uygulanabilir. Seçili
ürünler CSV veya XLSX olarak indirilebilir.

## Kategoriler ve markalar

- Katalog en fazla iki seviyelidir: ana kategori ve alt kategori.
- Alt kategorisi olan kategori silinemez.
- Ürünü olan kategori, ürünler başka bir kategoriye taşınmadan silinemez.
- Kategori adresi değişirse o kategorideki **tüm ürün adresleri** de
  yönlendirilir.
- Markaya bağlı ürün varsa marka silinemez; pasife alınabilir.

## Talepler

`Talepler` ekranı iletişim ve toplu alım formlarından gelen kayıtları listeler.

- Filtreler: form türü, durum, tarih aralığı, ad/firma, telefon, e-posta.
- Durumlar: **Yeni → İşlemde → Tamamlandı** veya **İlgisiz**.
- Durum değişikliği notuyla birlikte **durum geçmişine** yazılır.
- **İç notlar** yalnızca panelde görünür, müşteriye gönderilmez.
- Ek dosyalar yalnızca panelden, yetkili bağlantıyla indirilir.
- Talepler silinmez, **arşivlenir**.
- Liste CSV olarak dışa aktarılabilir.
- "Bildirim gönderilemedi" uyarısı e-posta ayarında sorun olduğunu gösterir;
  talep kaydı her durumda korunmuştur.

## İçe aktarma

`İçe Aktarma` ekranı ürünleri Excel veya CSV ile toplu ekler ve günceller.

1. **Şablonu indirin** (XLSX veya CSV). Şablonda örnek satır, teknik özellik
   sayfası ve sütun açıklamaları vardır.
2. Dosyayı doldurun. Zorunlu sütunlar: `name_tr`, `name_en`, `category_tr`,
   `short_description_tr`, `short_description_en`, `stock_status`, `sales_unit`.
3. **Tekrar kayıt davranışını** seçin:
   - _Mevcut kaydı güncelle_ — eşleşenler güncellenir, yeniler eklenir.
   - _Tekrar kaydı atla_ — eşleşenlere dokunulmaz.
   - _Sadece yeni ürünleri ekle_ — eşleşenler hata olarak raporlanır.
4. İsterseniz bulunmayan kategori ve markaların otomatik oluşturulmasını açın.
5. **Önizlemeyi inceleyin**: kaç satır oluşturulacak, kaç satır güncellenecek,
   hatalı satırlar neden hatalı. **Bu aşamada hiçbir ürün kaydedilmemiştir.**
6. **Onaylayın.** Sonuç ekranında ne yazıldığı görünür; sonuç raporu CSV olarak
   indirilebilir.

İçe aktarılan ürünler **taslak** olarak gelir; kontrol edip yayına alın.
Ürünlerin mevcut görselleri içe aktarmayla değişmez.

Sınırlar: dosya başına 10 MB ve 2000 satır.

## Dışa aktarma

`Dışa Aktarma` ekranından tüm ürünler veya filtrelenmiş ürünler CSV/XLSX olarak
indirilir. Çıktı şablonla aynı sütunları taşır; düzenleyip yeniden içe
aktarabilirsiniz.

## Site ayarları

Sitedeki tüm işletme bilgileri buradadır: firma bilgileri, iletişim ve harita,
çalışma saatleri, hizmet bölgesi, sosyal medya, tema renkleri, SEO
varsayılanları, ana sayfa tanıtım alanı, "neden bizi tercih etmelisiniz"
maddeleri, mağaza fotoğrafları, form/bildirim ayarları ve WhatsApp şablonu.

Her bölüm ayrı kaydedilir. Kaydedilmemiş değişiklik varken sayfadan ayrılmak
uyarı verir.

**Form ve Bildirim** bölümü dosya boyutu sınırı, izin verilen dosya türleri ve
spam koruması değerlerini yönetir. Bildirim alıcıları **İletişim Bilgileri**
bölümündedir.

**WhatsApp** bölümünde mesaj şablonu düzenlenir; desteklenen değişkenler
listelenir ve canlı önizleme gösterilir.

## İşlem kayıtları

`İşlem Kayıtları` ekranı kimin ne zaman ne yaptığını gösterir: giriş/çıkış,
ürün, kategori, marka değişiklikleri, talep durumu değişiklikleri, ayar
değişiklikleri, içe ve dışa aktarma. Kayıtlar salt okunurdur ve panelden
silinemez. Parola, oturum jetonu ve dosya içeriği kayda yazılmaz.

## Sık karşılaşılanlar

| Durum                              | Ne yapmalı                                                      |
| ---------------------------------- | --------------------------------------------------------------- |
| Ürün yayına alınmıyor              | İngilizce ad ve kısa açıklama dolu mu kontrol edin              |
| İçe aktarmada "Kategori eşleşmedi" | Kategori adını birebir yazın veya otomatik oluşturmayı açın     |
| Talep bildirimi gelmiyor           | Ayarlarda bildirim adresi ve yayınlama ortamında SMTP değerleri |
| Ürün sitede görünmüyor             | Yayın durumu "Yayında" ve kategori aktif mi                     |
| Görsel yüklenmiyor                 | Dosya JPG/PNG/WEBP ve 5 MB altında mı                           |
