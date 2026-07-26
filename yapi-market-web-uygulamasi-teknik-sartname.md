# Yapı Market Ürün Kataloğu ve Yönetim Sistemi

## Kapsamlı Ürün Gereksinimleri, Yazılım Gereksinimleri ve Teknik Tasarım Dokümanı

**Belge türü:** PRD + SRS + TDD + Uygulama Planı  
**Hedef uygulama:** Çok dilli yapı market tanıtım, ürün kataloğu, müşteri talep ve yönetim sistemi  
**Hedef geliştirici:** Claude Code veya eşdeğer bir kodlama ajanı  
**Birincil dil:** Türkçe  
**İkinci dil:** İngilizce  
**Belge durumu:** Uygulamaya hazır ana şartname

---

# 1. Belgenin Amacı

Bu belge, bir yapı market için geliştirilecek web uygulamasının ürün hedeflerini, kullanıcı deneyimini, veri modelini, yönetim panelini, güvenlik gereksinimlerini, teknik mimarisini, test senaryolarını ve yayına alma yaklaşımını eksiksiz biçimde tanımlar.

Bu doküman Claude Code'a verildiğinde kodlama ajanı:

1. Projenin amacını tahmin etmek zorunda kalmamalıdır.
2. E-ticaret işlevleri eklememelidir.
3. Firma bilgilerini kod içine sabitlememelidir.
4. Yönetim panelini teknik bilgisi olmayan kullanıcıların kullanabileceği şekilde geliştirmelidir.
5. Ürün kataloğu, WhatsApp iletişimi, formlar ve çok dilli içerik yönetimini birlikte çalışır durumda teslim etmelidir.
6. Uygulamayı düşük maliyetle barındırılabilecek, güvenli ve sürdürülebilir bir mimariyle geliştirmelidir.

Bu belge yalnızca görsel bir web sitesi tarif etmez. Uygulama; yönetim paneli, veritabanı, kimlik doğrulama, görsel yönetimi, dosya yükleme, e-posta bildirimi, ürün içe ve dışa aktarma, SEO, loglama ve test altyapısını içeren tam kapsamlı bir web uygulaması olmalıdır.

---

# 2. Ürün Vizyonu

Geliştirilecek sistem, gerçek bir yerel yapı marketin dijital vitrini olacaktır. Ziyaretçiler mağazayı tanıyabilecek, ürün kategorilerini ve ürünleri inceleyebilecek, stok ve fiyat bilgisi için mağazaya WhatsApp, telefon veya form üzerinden ulaşabilecektir.

Sistem bir e-ticaret sitesi değildir. Ziyaretçi sitede ödeme yapmayacak, alışveriş sepeti oluşturmayacak ve sipariş tamamlamayacaktır.

Uygulama yalnızca tek bir firma adına sabitlenmemelidir. Logo, firma adı, iletişim bilgileri, şehir, hizmet bölgesi, çalışma saatleri, marka renkleri ve diğer kurumsal bilgiler yönetim panelinden değiştirilebilir olmalıdır. Böylece aynı yazılım ileride farklı yapı marketler, nalburlar, boya mağazaları, elektrik malzemesi satıcıları veya benzer işletmeler için yeniden kullanılabilir.

## 2.1. Ana değer önerisi

- Mağazanın internette profesyonel şekilde görünmesini sağlamak.
- Müşterilerin mağazada hangi ürün gruplarının bulunduğunu hızlıca anlamasını sağlamak.
- Telefon ve WhatsApp üzerinden gelen gereksiz soru trafiğini azaltmak.
- Ürünle ilgili talebi mümkün olduğunca yapılandırılmış biçimde mağazaya ulaştırmak.
- Teknik bilgisi olmayan mağaza çalışanlarının ürünleri ve site içeriğini yönetebilmesini sağlamak.
- Yerel aramalarda mağazanın görünürlüğünü artırmak.

## 2.2. Mevcut kurulum için başlangıç bağlamı

İlk kurulumda hedef bölge Fethiye ve yakın ilçelerdir. Ancak bu bilgi kod içerisinde sabitlenmemeli; yönetim panelindeki firma ve SEO ayarlarından değiştirilebilmelidir.

---

# 3. Kesin Kapsam Kararları

Aşağıdaki kararlar kesin kabul edilmelidir.

## 3.1. Sistem içerisinde bulunacak özellikler

- Türkçe ve İngilizce halka açık web sitesi
- Ana sayfa
- Ürün kataloğu
- Kategori ve alt kategori yapısı
- Ürün detay sayfaları
- Marka listeleme sayfası
- Hakkımızda sayfası
- İletişim sayfası
- Google Maps haritası ve yol tarifi bağlantısı
- Telefon ve WhatsApp iletişim butonları
- Toplu alım talep formu
- İş fırsatı veya genel iletişim formu
- Form kayıtlarının yönetim panelinden takibi
- Yeni form talebinde e-posta bildirimi
- Birden fazla yetkili yönetici hesabı
- Ürün, kategori, alt kategori ve marka yönetimi
- Firma ve site ayarları yönetimi
- Ürünlerin Excel veya CSV ile toplu içe aktarılması
- Ürünlerin Excel veya CSV olarak dışa aktarılması
- Ürün görsellerinin tek tek ve toplu yönetimi
- SEO ve yerel SEO altyapısı
- Güvenlik, loglama, hata yönetimi ve yedekleme yaklaşımı

## 3.2. Sistem içerisinde kesinlikle bulunmayacak özellikler

- Online ödeme
- Alışveriş sepeti
- Sipariş tamamlama
- Kargo hesaplama
- Müşteri hesabı veya müşteri girişi
- Fiyat gösterimi
- İndirim kuponu
- Kampanya fiyatı
- Stok adedi takibi
- Depo veya muhasebe entegrasyonu
- Ürün varyant sistemi
- Blog modülü
- Pazaryeri entegrasyonu
- Otomatik WhatsApp mesaj gönderimi
- WhatsApp Business API üzerinden mağaza adına otomatik cevap

## 3.3. Fiyat yaklaşımı

Hiçbir ürün sayfasında veya ürün kartında fiyat gösterilmemelidir. Fiyatın yerine aşağıdaki eylemler kullanılmalıdır:

- “WhatsApp’tan Bilgi Al”
- “Telefonla Sor”
- “Talep Formu Gönder”

Fiyat alanı veritabanına eklenmemelidir. Gelecekte fiyat özelliği gerekirse ayrı bir sürüm olarak tasarlanmalıdır.

---

# 4. Hedef Kullanıcılar

## 4.1. Bireysel müşteri

Evinde tadilat, tamirat veya bahçe işi yapan ziyaretçi. Teknik ürün adlarını tam olarak bilmiyor olabilir. Kategoriler ve ürün görselleri üzerinden aradığını bulabilmelidir.

## 4.2. Usta ve teknik çalışan

Belirli bir ürünü, ölçüyü veya markayı arayan kullanıcı. Ürün araması, teknik özellikler ve hızlı WhatsApp bağlantısı onun için önemlidir.

## 4.3. Müteahhit veya işletme

Toplu miktarda ürün talep eden kullanıcı. Malzeme listesi yükleyebilmeli, tercih ettiği dönüş kanalını seçebilmeli ve talebi yapılandırılmış olarak gönderebilmelidir.

## 4.4. Mağaza çalışanı

Kodlama bilgisi olmayan yönetim paneli kullanıcısı. Ürün ekleme, stok durumunu değiştirme, gelen talepleri takip etme ve site bilgilerini düzenleme işlemlerini basit formlar üzerinden yapmalıdır.

## 4.5. Sistem yöneticisi

Teknik kurulum, yedekleme, ortam değişkenleri, alan adı, e-posta servisi ve yayınlama işlemlerini yöneten kişi. Bu kişi günlük içerik yönetiminin parçası olmak zorunda değildir.

---

# 5. Başarı Ölçütleri

İlk sürüm aşağıdaki ölçütleri karşılamalıdır:

- Yönetici, kod yazmadan yeni ürün ekleyebilmelidir.
- Yönetici, en fazla birkaç dakika içinde ürünün stok durumunu değiştirebilmelidir.
- Ziyaretçi, mobil cihazda en fazla üç ana adımda bir ürüne ulaşıp WhatsApp mesajı başlatabilmelidir.
- WhatsApp mesajında ürün adı, miktar, satış birimi ve ürün bağlantısı otomatik bulunmalıdır.
- En az 1.000 ürün, ek bir arama servisi gerektirmeden rahatça yönetilebilmelidir.
- Katalog sayfaları sayfalandırılmalı ve yüksek ürün sayısında tarayıcıya tüm kayıtlar aynı anda gönderilmemelidir.
- Form kayıtları veritabanına kaydedilmeli, yönetim panelinde görünmeli ve mağaza yetkililerine e-posta bildirimi oluşturmalıdır.
- Tüm firma bilgileri yönetim panelinden değiştirilebilir olmalıdır.
- Türkçe ve İngilizce sayfalar ayrı, indekslenebilir URL’lere sahip olmalıdır.
- Halka açık sitede kırık görsel, boş çeviri alanı veya yönetim paneli terimi görünmemelidir.

---

# 6. Tasarım İlkeleri

## 6.1. Görsel kimlik

Mevcut durumda kesinleşmiş logo veya kurumsal renk bulunmamaktadır. Bu nedenle tasarım:

- Nötr bir başlangıç temasıyla gelmelidir.
- Ana vurgu rengi yönetim panelinden veya tema yapılandırmasından değiştirilebilmelidir.
- Logo yüklenmediğinde metin tabanlı firma adı kullanılmalıdır.
- Logo yüklendiğinde farklı ekran boyutlarına uygun biçimde gösterilmelidir.

## 6.2. Genel görünüm

Site şu hissi vermelidir:

- Gerçek ve güvenilir yerel işletme
- Pratik
- Sade
- Kolay erişilebilir
- Ürün odaklı

Site şu hissi vermemelidir:

- Dev bir ulusal şirket
- Aşırı kurumsal ve soğuk tasarım
- Yoğun animasyonlu teknoloji girişimi
- Karmaşık e-ticaret sitesi

## 6.3. Animasyon

- Sayfa açılışlarında ağır animasyon kullanılmamalıdır.
- Otomatik oynayan video veya hareketli arka plan kullanılmamalıdır.
- Hover, açılır menü ve modal geçişleri kısa ve sade olmalıdır.
- Kullanıcının “hareketi azalt” işletim sistemi tercihine saygı gösterilmelidir.

## 6.4. Mobil öncelik

Trafiğin önemli kısmının mobil cihazlardan geleceği varsayılmalıdır.

- Menü mobilde kolay açılmalıdır.
- Telefon ve WhatsApp butonları başparmakla erişilebilir olmalıdır.
- Form alanları mobil klavye türleriyle uyumlu olmalıdır.
- Ürün görselleri küçük ekranda taşmamalıdır.
- Tıklanabilir alanlar yeterli büyüklükte olmalıdır.
- Tablo görünümündeki yönetim ekranları mobilde kart veya yatay kaydırılabilir yapı kullanmalıdır.

## 6.5. Tasarım tokenları

Renkler, boşluklar, kenar yarıçapları, gölgeler ve tipografi merkezi tema değişkenlerinden yönetilmelidir. Aynı değerler farklı bileşenlerde elle tekrar edilmemelidir.

---

# 7. Bilgi Mimarisi ve URL Yapısı

## 7.1. Dil URL yapısı

Önerilen yapı:

- `/tr/...`
- `/en/...`

Kök `/` isteği kullanıcının son dil tercihine veya tarayıcı diline göre yönlendirilebilir. Tercih yoksa Türkçe varsayılan olmalıdır.

## 7.2. Halka açık rotalar

### Türkçe örnekleri

- `/tr`
- `/tr/urunler`
- `/tr/urunler/[kategori-slug]`
- `/tr/urunler/[kategori-slug]/[urun-slug]`
- `/tr/markalar`
- `/tr/hakkimizda`
- `/tr/iletisim`
- `/tr/toplu-alim`
- `/tr/gizlilik`
- `/tr/cerez-politikasi`

### İngilizce örnekleri

- `/en`
- `/en/products`
- `/en/products/[category-slug]`
- `/en/products/[category-slug]/[product-slug]`
- `/en/brands`
- `/en/about`
- `/en/contact`
- `/en/bulk-purchase`
- `/en/privacy`
- `/en/cookie-policy`

## 7.3. Yönetim paneli rotaları

- `/admin/login`
- `/admin`
- `/admin/products`
- `/admin/products/new`
- `/admin/products/[id]`
- `/admin/categories`
- `/admin/brands`
- `/admin/requests`
- `/admin/requests/[id]`
- `/admin/import`
- `/admin/export`
- `/admin/media`
- `/admin/settings`
- `/admin/users`
- `/admin/audit-logs`

Yönetim paneli rotaları dil URL yapısının dışında kalmalıdır. Yönetim panelinin arayüz dili ilk sürümde Türkçe olabilir.

---

# 8. Ortak Halka Açık Site Bileşenleri

## 8.1. Üst bilgi alanı

Üst bilgi aşağıdakileri içermelidir:

- Logo veya firma adı
- Ana sayfa bağlantısı
- Ürünler bağlantısı
- Markalar bağlantısı
- Hakkımızda bağlantısı
- İletişim bağlantısı
- Dil seçici
- Telefon eylemi
- WhatsApp eylemi

Mobilde ana menü açılır menü veya çekmece biçiminde çalışmalıdır.

## 8.2. Alt bilgi alanı

Alt bilgi:

- Firma adı
- Kısa firma açıklaması
- Adres
- Telefon
- WhatsApp
- E-posta
- Çalışma saatleri
- Hızlı sayfa bağlantıları
- Ürün kategorilerinden seçilmiş bağlantılar
- Gizlilik ve çerez bağlantıları
- Telif metni
- Sosyal medya bağlantıları varsa ikonlar

## 8.3. Sabit mobil iletişim alanı

Mobilde ekranın alt kısmında isteğe bağlı sabit bir iletişim çubuğu bulunabilir:

- Ara
- WhatsApp
- Yol Tarifi

Bu alan içerik görünümünü engellememeli ve güvenli alan boşluklarına uyum sağlamalıdır.

## 8.4. Ekmek kırıntısı

Ürün kataloğu ve ürün detay sayfalarında kullanılmalıdır.

Örnek:

`Ana Sayfa > Ürünler > Tesisat > PVC Atık Su Borusu`

---

# 9. Ana Sayfa Gereksinimleri

Ana sayfanın birincil amacı mağazayı tanıtmak ve ziyaretçiyi ürün kataloğu veya iletişim kanallarına yönlendirmektir.

## 9.1. Bölüm sıralaması

Önerilen başlangıç sırası:

1. Üst bilgi
2. Ana tanıtım alanı
3. Ürün kategorileri
4. Öne çıkan ürünler
5. Neden bizi tercih etmelisiniz bölümü
6. Markalar
7. Mağaza fotoğrafları
8. Hizmet bölgesi veya mağaza bilgisi
9. İletişim çağrısı
10. Alt bilgi

## 9.2. Ana tanıtım alanı

İçerikler yönetim panelinden düzenlenebilmelidir:

- Türkçe başlık
- İngilizce başlık
- Türkçe açıklama
- İngilizce açıklama
- Ana görsel
- Birincil buton metni ve hedefi
- İkincil buton metni ve hedefi

Varsayılan eylemler:

- “Ürünleri İncele”
- “WhatsApp’tan Ulaş”

## 9.3. Kategori bölümü

- Yönetici hangi kategorilerin ana sayfada gösterileceğini seçebilmelidir.
- Kategori kartında görsel, ad ve kısa açıklama bulunabilir.
- Kategori kartı ilgili katalog sayfasına gitmelidir.
- En fazla sekiz kategori ilk görünümde gösterilmelidir; daha fazlası için “Tüm Kategoriler” bağlantısı bulunmalıdır.

## 9.4. Öne çıkan ürünler

- Ürün yönetiminde “Öne çıkan” işareti olmalıdır.
- Ana sayfada yönetilebilir sayıda öne çıkan ürün gösterilmelidir.
- Ürün kartında fiyat bulunmamalıdır.
- Kartta ürün adı, marka, kategori, stok etiketi ve detay bağlantısı bulunmalıdır.

## 9.5. Markalar bölümü

- Yalnızca aktif ve logosu bulunan markalar gösterilmelidir.
- Logolar farklı boyutlarda olsa bile dengeli görünmelidir.
- Marka sayfasına bağlantı verilmelidir.

## 9.6. Mağaza fotoğrafları

- Gerçek mağaza, raf, depo veya ekip fotoğrafları kullanılabilir.
- Yönetici fotoğraf sırasını değiştirebilmelidir.
- Görseller optimize edilmelidir.
- Galeri tam ekran görüntülemeyi destekleyebilir ancak zorunlu değildir.

---

# 10. Ürün Kataloğu

## 10.1. Kategori modeli

Katalog yapısı:

`Ana kategori > Alt kategori > Ürün`

MVP kapsamında en fazla iki kategori seviyesi desteklenmelidir:

- Ana kategori
- Alt kategori

Ürün doğrudan ana kategoriye de bağlanabilir. Alt kategori zorunlu değildir.

## 10.2. Katalog listeleme ekranı

Katalog ekranında:

- Sayfa başlığı
- Arama alanı
- Ana kategori filtresi
- Alt kategori filtresi
- Marka filtresi
- Stok durumu filtresi
- Sonuç sayısı
- Sıralama seçeneği
- Ürün kartları
- Sayfalama
- Sonuç bulunamadı durumu

bulunmalıdır.

## 10.3. Sıralama seçenekleri

- Varsayılan sıralama
- Ada göre A-Z
- Ada göre Z-A
- En yeni eklenenler
- Öne çıkanlar

Fiyat sıralaması bulunmamalıdır.

## 10.4. Arama

Arama aşağıdaki alanlarda çalışmalıdır:

- Ürün adı
- Marka adı
- Ürün kodu veya SKU
- Kısa açıklama
- Kategori adı
- Teknik özellik değerleri, uygulanabilir olduğu ölçüde

Arama büyük-küçük harfe duyarsız olmalı ve Türkçe karakterleri doğru işlemelidir.

İlk sürümde harici bir arama motoru zorunlu değildir. PostgreSQL tabanlı arama, normalize edilmiş alanlar ve uygun indekslerle en az 1.000 ürün için yeterli olmalıdır.

## 10.5. Ürün kartı

Ürün kartında:

- Ana görsel
- Ürün adı
- Marka, varsa
- Kategori veya alt kategori
- Stok durumu etiketi
- “Detayları Gör” bağlantısı
- İsteğe bağlı hızlı WhatsApp butonu

bulunmalıdır.

Ürün kartında aşağıdakiler bulunmamalıdır:

- Fiyat
- Sepete ekle
- İndirim oranı
- Kargo bilgisi
- Yıldız puanı

## 10.6. Sayfalama

- Varsayılan sayfa başına ürün sayısı yapılandırılabilir olmalıdır.
- Önerilen başlangıç değeri 24’tür.
- Filtreler ve arama URL sorgu parametrelerinde korunmalıdır.
- Kullanıcı geri döndüğünde filtre durumu mümkün olduğunca korunmalıdır.

---

# 11. Ürün Detay Sayfası

## 11.1. Zorunlu alanlar

- Ürün adı
- Türkçe ve İngilizce ad
- Kategori
- Stok durumu
- Satış birimi
- En az bir ürün görseli veya varsayılan görsel
- Kısa açıklama

## 11.2. İsteğe bağlı alanlar

- Alt kategori
- Marka
- Ürün kodu veya SKU
- Harici ürün kodu
- Detaylı açıklama
- Teknik bilgiler
- Kullanım alanları
- Ek görseller
- İndirilebilir teknik doküman
- Öne çıkan ürün durumu

## 11.3. Görsel galerisi

- Bir ana görsel ve birden fazla ek görsel desteklenmelidir.
- Küçük önizlemeler bulunmalıdır.
- Görsel oranı tutarlı bir kapsayıcı içinde korunmalıdır.
- Yakınlaştırma isteğe bağlıdır.
- Görsellerde açıklayıcı alternatif metin bulunmalıdır.

## 11.4. Stok durumları

Sadece aşağıdaki dört durum desteklenmelidir:

- `IN_STOCK`: Stokta Var
- `LIMITED_STOCK`: Sınırlı Stok
- `CONTACT_US`: İletişime Geçin
- `OUT_OF_STOCK`: Stokta Yok

Stok adedi tutulmamalıdır.

Stokta olmayan ürün sayfası yayında kalabilir. WhatsApp butonu gösterilebilir; mesaj tonu ürünün yeniden temini hakkında bilgi istemeye uygun olabilir.

## 11.5. Satış birimleri

Aşağıdaki birimler desteklenmelidir:

- Adet
- Metre
- Paket
- Kutu
- Kilogram
- Litre
- Boy
- Rulo
- Takım
- Diğer

“Diğer” seçildiğinde Türkçe ve İngilizce özel birim adı girilmelidir.

Satış birimi seçilmemiş eski kayıtlar için varsayılan değer “Adet” olmalıdır.

## 11.6. Miktar alanı

WhatsApp eyleminin yanında miktar alanı bulunmalıdır.

- Değer sıfırdan büyük olmalıdır.
- Varsayılan değer 1 olmalıdır.
- Adet, paket, kutu, boy, rulo ve takım için tam sayı kullanılmalıdır.
- Metre, kilogram ve litre için ondalıklı değer desteklenmelidir.
- Kullanıcının yerel ondalık ayırıcı kullanımı güvenli biçimde normalize edilmelidir.

## 11.7. Teknik bilgiler

Teknik bilgiler tekrar edilebilir anahtar-değer satırları biçiminde yönetilmelidir.

Örnek:

| Özellik | Değer   |
| ------- | ------- |
| Çap     | 50 mm   |
| Malzeme | PVC     |
| Uzunluk | 3 metre |

Her özellik için Türkçe ve İngilizce etiket ile değer girilebilmelidir.

## 11.8. Kullanım alanları

Kullanım alanları madde listesi veya kısa metin olarak gösterilebilir. Türkçe ve İngilizce ayrı yönetilmelidir.

## 11.9. İletişim eylemleri

- WhatsApp’tan Bilgi Al
- Telefonla Sor
- Talep Formu Gönder

Birincil eylem WhatsApp olmalıdır.

---

# 12. WhatsApp Akışı

## 12.1. Amaç

Müşteri ile mağaza arasındaki gereksiz mesajlaşmayı azaltmak ve mağaza çalışanının hangi ürünün sorulduğunu hemen anlamasını sağlamak.

## 12.2. Kullanıcı akışı

1. Ziyaretçi ürün sayfasını açar.
2. İstediği miktarı girer.
3. “WhatsApp’tan Bilgi Al” butonuna basar.
4. Sistem yapılandırılmış mesajı hazırlar.
5. Kullanıcı WhatsApp uygulamasına veya web sürümüne yönlendirilir.
6. Mesaj kullanıcı tarafından gönderilir.

Uygulama mağaza adına otomatik mesaj göndermemelidir.

## 12.3. Varsayılan mesaj şablonu

```text
Merhaba, [ÜRÜN_ADI] ürününden [MİKTAR] [BİRİM] için fiyat ve stok bilgisi almak istiyorum.
Ürün: [ÜRÜN_SAYFASI_URL]
```

Ürün kodu mevcutsa isteğe bağlı olarak eklenebilir:

```text
Ürün kodu: [SKU]
```

Mesaj kısa ve net kalmalıdır.

## 12.4. Dil davranışı

- Türkçe sayfada Türkçe mesaj oluşturulmalıdır.
- İngilizce sayfada İngilizce mesaj oluşturulmalıdır.
- Birim adı seçilen dile göre çevrilmelidir.

## 12.5. Yapılandırma

Yönetim panelinden:

- WhatsApp numarası
- Türkçe varsayılan mesaj şablonu
- İngilizce varsayılan mesaj şablonu
- Ürün bağlantısının mesaja eklenip eklenmeyeceği
- SKU bilgisinin eklenip eklenmeyeceği

ayarlanabilmelidir.

Şablonda desteklenen değişkenler açıkça gösterilmelidir:

- `{{product_name}}`
- `{{quantity}}`
- `{{unit}}`
- `{{product_url}}`
- `{{sku}}`

Geçersiz veya bilinmeyen değişkenler kaydetme sırasında uyarı üretmelidir.

---

# 13. Markalar Sayfası

## 13.1. Amaç

Mağazanın çalıştığı veya ürünlerini sattığı markaları güven verici bir görsel liste halinde sunmak.

## 13.2. Marka alanları

- Marka adı
- Logo
- Web sitesi bağlantısı, isteğe bağlı
- Kısa açıklama Türkçe, isteğe bağlı
- Kısa açıklama İngilizce, isteğe bağlı
- Aktiflik durumu
- Sıralama değeri

## 13.3. Yönetim

Yönetici:

- Marka ekleyebilmeli
- Marka düzenleyebilmeli
- Logo değiştirebilmeli
- Markayı pasife alabilmeli
- Markayı silebilmeli
- Marka sırasını değiştirebilmelidir

Bir markaya bağlı ürünler varsa doğrudan silme yerine pasife alma önerilmelidir. Silme seçeneğinde kullanıcıya bağlı ürün sayısı gösterilmelidir.

---

# 14. Hakkımızda Sayfası

Yönetim panelinden iki dilde düzenlenebilir olmalıdır.

Önerilen içerik blokları:

- Firma tanıtımı
- Tarihçe
- Hizmet anlayışı
- Ürün grupları
- Hizmet bölgesi
- Mağaza fotoğrafları
- Ekip veya mağaza görseli
- İletişim çağrısı

İçerik editörü güvenli zengin metin desteği sağlayabilir. Kullanıcı tarafından girilen HTML doğrudan çalıştırılmamalı, izin verilen etiketlerle sınırlandırılmalıdır.

---

# 15. İletişim Sayfası

## 15.1. Gösterilecek bilgiler

- Firma adı
- Açık adres
- Telefon numarası
- WhatsApp numarası
- E-posta adresi
- Çalışma saatleri
- Hizmet bölgesi
- Google Maps gömülü harita
- Yol tarifi bağlantısı
- Genel iletişim formu

## 15.2. Google Maps

Yönetim panelinde aşağıdaki alanlar bulunmalıdır:

- Harita gömme URL’si veya güvenli embed değeri
- Google Maps yer bağlantısı
- Enlem ve boylam, isteğe bağlı
- “Yol Tarifi Al” bağlantısı

Harita yüklenemediğinde adres ve yol tarifi butonu kullanılabilir kalmalıdır.

## 15.3. Çalışma saatleri

Her gün için:

- Açık veya kapalı durumu
- Açılış saati
- Kapanış saati
- İsteğe bağlı öğle arası

Desteklenmelidir. Özel tatil saatleri gelecekte eklenebilir; MVP için zorunlu değildir.

---

# 16. Formlar

Sistemde iki ayrı form akışı olmalıdır.

## 16.1. Toplu alım formu

### Alanlar

- Ad soyad — zorunlu
- Telefon — zorunlu
- E-posta — zorunlu
- Firma adı — isteğe bağlı
- İlgilenilen ürün veya ürün grubu — zorunlu
- Talep türü — zorunlu
- Miktar — zorunlu veya ürün belirtilme biçimine göre isteğe bağlı
- Tercih edilen dönüş yöntemi — zorunlu
- Mesaj — zorunlu
- Malzeme listesi veya ek dosya — isteğe bağlı
- Gizlilik bilgilendirmesini okudum onayı — zorunlu

### Talep türleri

- Fiyat ve stok bilgisi
- Toplu alım teklifi
- Ürün bulunabilirliği
- Malzeme listesi değerlendirme
- Diğer

### Tercih edilen dönüş yöntemi

- Telefon
- WhatsApp
- E-posta

## 16.2. İş fırsatı veya genel iletişim formu

Bu form genel iletişim, iş birliği, teknik destek veya tedarikçi iletişimi için kullanılabilir.

### Alanlar

- Ad soyad — zorunlu
- Telefon — zorunlu
- E-posta — zorunlu
- Firma adı — isteğe bağlı
- Konu — zorunlu
- Mesaj — zorunlu
- Tercih edilen dönüş yöntemi — zorunlu
- Gizlilik bilgilendirmesini okudum onayı — zorunlu

## 16.3. Dosya yükleme

Toplu alım formunda isteğe bağlı dosya yükleme desteklenmelidir.

Önerilen biçimler:

- PDF
- XLSX
- XLS
- CSV
- DOCX
- JPG
- JPEG
- PNG
- WEBP

Güvenlik gereği:

- Dosya uzantısı ve MIME türü birlikte kontrol edilmelidir.
- Çalıştırılabilir dosyalar reddedilmelidir.
- Dosya adları güvenli biçimde yeniden üretilmelidir.
- Maksimum dosya boyutu yapılandırılabilir olmalıdır.
- Varsayılan üst sınır 10 MB olabilir.
- Dosyalar doğrudan herkese açık ve tahmin edilebilir URL’lerle sunulmamalıdır.
- Yönetim panelinden yetkili indirme bağlantısı sağlanmalıdır.

## 16.4. Form gönderim sonucu

Başarılı gönderim sonrasında:

- Kullanıcıya açık bir başarı mesajı gösterilmelidir.
- Kayıt veritabanına yazılmalıdır.
- Benzersiz takip numarası üretilebilir.
- Yetkili e-posta adreslerine bildirim gönderilmelidir.
- E-posta gönderimi başarısız olsa bile veritabanı kaydı korunmalıdır.
- E-posta hatası loglanmalı ve yönetim panelinde görülebilmelidir.

## 16.5. Spam koruması

- Sunucu tarafı oran sınırlama
- Gizli honeypot alanı
- Minimum form doldurma süresi kontrolü
- Gerekirse yapılandırılabilir CAPTCHA veya Turnstile benzeri servis

CAPTCHA servisi zorunlu sağlayıcı bağımlılığı oluşturmamalı; kapatılabilir olmalıdır.

---

# 17. Talep Yönetimi

## 17.1. Talep durumları

- Yeni
- İşlemde
- Tamamlandı
- İlgisiz

Teknik enum karşılıkları:

- `NEW`
- `IN_PROGRESS`
- `COMPLETED`
- `IRRELEVANT`

## 17.2. Talep detay ekranı

- Talep türü
- Oluşturulma tarihi
- Güncellenme tarihi
- İletişim bilgileri
- Firma bilgisi
- Mesaj
- Ürün veya miktar bilgisi
- Tercih edilen dönüş yöntemi
- Ek dosyalar
- Mevcut durum
- Durum geçmişi
- Yetkili iç notları

## 17.3. Durum geçmişi

Her durum değişikliği için:

- Önceki durum
- Yeni durum
- Değiştiren yönetici
- Değişiklik zamanı
- İsteğe bağlı not

saklanmalıdır.

## 17.4. Filtreler

- Form türü
- Durum
- Tarih aralığı
- Ad veya firma
- Telefon
- E-posta

## 17.5. Toplu işlemler

- Birden fazla talebi seçerek durum değiştirme
- CSV dışa aktarma
- Silme yerine arşivleme tercih edilmelidir

---

# 18. Yönetim Paneli

## 18.1. Temel amaç

Yönetim paneli, teknik bilgisi olmayan mağaza çalışanları için tasarlanmalıdır. Geliştirici terimleri, veritabanı kimlikleri ve JSON biçimleri günlük kullanıcıya gösterilmemelidir.

## 18.2. Gösterge paneli

Gösterge panelinde:

- Toplam aktif ürün
- Taslak ürün
- Stokta olmayan ürün
- Toplam kategori
- Yeni talepler
- İşlemdeki talepler
- Son eklenen ürünler
- Son gelen talepler
- Hızlı ürün ekle
- Hızlı kategori ekle
- İçe aktarma başlat

kartları bulunmalıdır.

## 18.3. Ortak yönetim davranışları

- Kaydedilmemiş değişiklik uyarısı
- Form doğrulama mesajları
- Başarılı işlem bildirimi
- Silme onayı
- Geri dönülemez işlemlerde kayıt adını açıkça gösterme
- Liste ekranlarında arama ve filtre
- Sayfalama
- Sütun sıralama
- Boş durum açıklamaları
- Hata durumunda anlaşılır mesaj ve tekrar deneme seçeneği

## 18.4. Ürün yönetimi

Yönetici:

- Yeni ürün oluşturabilmeli
- Taslak kaydedebilmeli
- Yayınlayabilmeli
- Ürünü düzenleyebilmeli
- Ürünü pasife alabilmeli
- Ürünü arşivleyebilmeli
- Ürünü çoğaltabilmeli
- Kategori değiştirebilmeli
- Marka değiştirebilmeli
- Görsel ekleyebilmeli ve sıralayabilmeli
- Stok durumunu değiştirebilmeli
- Öne çıkan durumunu değiştirebilmeli
- Birden fazla üründe toplu işlem yapabilmelidir

### Ürün düzenleme sekmeleri

- Genel bilgiler
- Türkçe içerik
- İngilizce içerik
- Görseller
- Teknik bilgiler
- SEO
- Yayın durumu

### Yayınlama doğrulaması

Bir ürün yayına alınmadan önce en az:

- Türkçe ad
- İngilizce ad
- Kategori
- Stok durumu
- Satış birimi
- Türkçe kısa açıklama
- İngilizce kısa açıklama

kontrol edilmelidir.

Görsel bulunmuyorsa sistem varsayılan ürün görseli kullanabilir ancak yöneticiye uyarı göstermelidir.

## 18.5. Kategori yönetimi

Kategori alanları:

- Türkçe ad
- İngilizce ad
- Türkçe slug
- İngilizce slug
- Ana kategori seçimi
- Türkçe kısa açıklama
- İngilizce kısa açıklama
- Görsel
- Aktiflik
- Ana sayfada göster
- Sıralama
- SEO başlığı ve açıklaması

Kurallar:

- Bir kategori kendi altına taşınamaz.
- İki seviyeden daha derin hiyerarşi oluşturulamaz.
- Ürün bağlı kategori silinmek istendiğinde ürünlerin taşınacağı kategori sorulmalıdır veya silme engellenmelidir.
- Slug değerleri aynı dil içinde benzersiz olmalıdır.

## 18.6. Marka yönetimi

Marka gereksinimleri 13. bölümde belirtilmiştir.

## 18.7. Medya yönetimi

- Yüklenen görseller listelenmelidir.
- Kullanılmayan görseller işaretlenebilmelidir.
- Dosya boyutu, türü ve yüklenme tarihi görülebilmelidir.
- Görsel silmeden önce hangi ürünlerde veya sayfalarda kullanıldığı gösterilmelidir.
- Toplu silme yalnızca kullanılmayan dosyalarda desteklenmelidir.

## 18.8. Site ayarları

Ayar grupları:

### Firma bilgileri

- Firma adı
- Kısa ad
- Vergi veya resmi bilgiler, isteğe bağlı
- Türkçe kısa tanıtım
- İngilizce kısa tanıtım
- Logo
- Favicon

### İletişim

- Telefon
- İkinci telefon, isteğe bağlı
- WhatsApp
- E-posta
- Bildirim e-posta adresleri
- Adres
- Google Maps bağlantısı
- Harita embed değeri

### Çalışma saatleri

- Haftalık program

### Hizmet bölgesi

- Birincil şehir veya ilçe
- Yakın hizmet bölgeleri
- Türkçe ve İngilizce açıklama

### Sosyal medya

- Instagram
- Facebook
- YouTube
- LinkedIn
- Diğer bağlantılar

### Tema

- Ana vurgu rengi
- İkincil renk
- Açık veya koyu logo seçimi
- Varsayılan ürün görseli

### SEO

- Varsayılan site başlığı
- Varsayılan meta açıklama
- Sosyal paylaşım görseli
- İşletme türü
- Site doğrulama kodları

### Form ve bildirim

- Form bildirim alıcıları
- Dosya boyutu sınırı
- İzin verilen dosya türleri
- Spam koruması ayarları

### WhatsApp

- Numara
- Mesaj şablonları
- URL ve SKU ekleme seçenekleri

---

# 19. Yönetici Kullanıcıları ve Yetkilendirme

## 19.1. Hesap modeli

Birden fazla yetkili kullanıcı hesabı bulunmalıdır. Her çalışan ortak kullanıcı adı kullanmamalıdır. Her yetkili için ayrı hesap oluşturulması önerilir.

MVP kapsamında tüm aktif yöneticiler aynı yetkilere sahip olabilir.

## 19.2. Yönetici alanları

- Ad soyad
- Kullanıcı adı
- E-posta
- Parola özeti
- Aktiflik durumu
- Son giriş zamanı
- Oluşturulma tarihi
- Güncellenme tarihi

## 19.3. Kurallar

- Halka açık kullanıcı kaydı olmamalıdır.
- Yeni yönetici yalnızca mevcut bir yönetici tarafından oluşturulmalıdır.
- Parolalar açık metin saklanmamalıdır.
- En az bir aktif yönetici hesabı sistemde kalmalıdır.
- Kullanıcı kendi hesabını devre dışı bırakarak sistemi yöneticisiz bırakamamalıdır.
- Yönetici silmek yerine devre dışı bırakma varsayılan yaklaşım olmalıdır.
- Giriş denemeleri oran sınırlamaya tabi olmalıdır.
- Başarısız girişler güvenlik loguna yazılmalıdır.

## 19.4. Parola işlemleri

- Yönetici kendi parolasını değiştirebilmelidir.
- Mevcut parola tekrar doğrulanmalıdır.
- Diğer yönetici için parola sıfırlama akışı bulunmalıdır.
- E-posta servisi yapılandırılmışsa güvenli ve süreli parola sıfırlama bağlantısı desteklenebilir.

## 19.5. Gelecekteki yetki modeli

MVP’de rol ayrımı zorunlu değildir. Ancak kod yapısı ileride aşağıdaki rollerin eklenmesini zorlaştırmamalıdır:

- Tam yönetici
- İçerik editörü
- Talep yöneticisi
- Salt okunur kullanıcı

---

# 20. Çok Dilli İçerik Yönetimi

## 20.1. Diller

- Türkçe: `tr`
- İngilizce: `en`

## 20.2. Yönetim paneli deneyimi

İçerik formlarında Türkçe ve İngilizce alanlar açık biçimde ayrılmalıdır. Sekmeli görünüm kullanılabilir.

Yönetici hangi dilde eksik alan bulunduğunu görebilmelidir.

## 20.3. Çeviri yayın kuralları

- Halka açık temel ürün ve kategori içerikleri her iki dilde tamamlanmalıdır.
- Yayınlama öncesinde zorunlu çeviri alanları doğrulanmalıdır.
- İngilizce sayfada Türkçe arayüz metni görünmemelidir.
- Sistem metinleri kod tarafındaki çeviri dosyalarından gelmelidir.
- Veritabanındaki işletme ve ürün içerikleri yönetim panelinden gelmelidir.

## 20.4. Sluglar

Her dil için ayrı slug tutulmalıdır.

Örnek:

- Türkçe: `/tr/urunler/tesisat/pvc-atik-su-borusu`
- İngilizce: `/en/products/plumbing/pvc-waste-pipe`

Slug değiştirildiğinde eski URL’den yeni URL’ye kalıcı yönlendirme kaydı oluşturulması önerilir.

## 20.5. Dil değiştirici

Kullanıcı ürün detay sayfasında dili değiştirdiğinde aynı ürünün diğer dildeki sayfasına yönlendirilmelidir. Ana sayfaya düşürülmemelidir.

---

# 21. Ürün İçe Aktarma

## 21.1. Amaç

Mağazadaki çok sayıda ürünün tek tek elle girilmesi yerine Excel veya CSV dosyasıyla toplu eklenmesini sağlamak.

## 21.2. Desteklenen dosyalar

- `.xlsx`
- `.csv`

`.xls` zorunlu değildir. İstenirse dönüşüm uyarısı gösterilebilir.

## 21.3. Şablon indirme

Yönetim panelinde “Ürün İçe Aktarma Şablonunu İndir” butonu olmalıdır.

Şablonda örnek satır ve açıklama sayfası bulunabilir.

## 21.4. Önerilen sütunlar

| Sütun                | Zorunlu | Açıklama                                                   |
| -------------------- | ------: | ---------------------------------------------------------- |
| external_id          |   Hayır | Dış sistem veya mağaza tarafından verilen benzersiz kimlik |
| sku                  |   Hayır | Ürün kodu                                                  |
| name_tr              |    Evet | Türkçe ürün adı                                            |
| name_en              |    Evet | İngilizce ürün adı                                         |
| category_tr          |    Evet | Ana kategori Türkçe adı veya kodu                          |
| category_en          |   Hayır | Ana kategori İngilizce adı                                 |
| subcategory_tr       |   Hayır | Alt kategori Türkçe adı veya kodu                          |
| subcategory_en       |   Hayır | Alt kategori İngilizce adı                                 |
| brand                |   Hayır | Marka adı                                                  |
| short_description_tr |    Evet | Türkçe kısa açıklama                                       |
| short_description_en |    Evet | İngilizce kısa açıklama                                    |
| description_tr       |   Hayır | Türkçe detaylı açıklama                                    |
| description_en       |   Hayır | İngilizce detaylı açıklama                                 |
| stock_status         |    Evet | İzin verilen enum değeri                                   |
| sales_unit           |    Evet | İzin verilen birim değeri                                  |
| custom_unit_tr       | Koşullu | Birim OTHER ise zorunlu                                    |
| custom_unit_en       | Koşullu | Birim OTHER ise zorunlu                                    |
| featured             |   Hayır | true veya false                                            |
| active               |   Hayır | true veya false                                            |
| usage_areas_tr       |   Hayır | `\|` ile ayrılmış liste                                    |
| usage_areas_en       |   Hayır | `\|` ile ayrılmış liste                                    |
| technical_specs      |   Hayır | Belgelenmiş basit biçim veya ayrı sayfa                    |
| image_filenames      |   Hayır | `\|` ile ayrılmış dosya adları                             |

## 21.5. Teknik özellik biçimi

Teknik özellikler için iki yaklaşım desteklenebilir:

1. Ana ürün sayfasında basit bir ayraç biçimi.
2. Excel dosyasında ikinci bir `technical_specs` sayfası.

Önerilen ikinci sayfa kolonları:

- product_external_id veya sku
- label_tr
- label_en
- value_tr
- value_en
- sort_order

Bu yöntem veri kalitesini artırır.

## 21.6. İçe aktarma adımları

1. Dosya seçme
2. Dosyayı okuma
3. Sütun eşleştirme
4. Ön doğrulama
5. Hata ve uyarı raporu
6. Oluşturulacak ve güncellenecek kayıtların önizlemesi
7. Kullanıcı onayı
8. Sunucu tarafında işleme
9. Sonuç özeti
10. Hata dosyasını indirme

## 21.7. Hata türleri

- Zorunlu sütun eksik
- Zorunlu değer boş
- Bilinmeyen stok durumu
- Bilinmeyen satış birimi
- Kategori eşleşmedi
- Alt kategori ana kategoriyle uyumsuz
- Marka bulunamadı
- Geçersiz boolean değer
- Aynı dosyada tekrar eden dış kimlik
- Veritabanında bulunan tekrar kayıt
- Görsel dosyası bulunamadı
- İngilizce zorunlu içerik eksik

## 21.8. Kategori ve marka oluşturma davranışı

İçe aktarma öncesinde kullanıcıya seçenek sunulmalıdır:

- Bulunmayan kategori ve markaları otomatik oluştur
- Bulunmayan değerleri hata kabul et

Otomatik oluşturma seçilirse yeni kategoriler taslak veya pasif olarak oluşturulabilir ve kullanıcıya özet gösterilmelidir.

## 21.9. Tekrar kayıt tespiti

Öncelik sırası:

1. `external_id`
2. `sku`
3. Normalize edilmiş ürün adı + marka + kategori

Kullanıcı içe aktarma sırasında şu davranışlardan birini seçebilmelidir:

- Mevcut kaydı güncelle
- Tekrar kaydı atla
- Sadece yeni ürünleri ekle

## 21.10. İşlem güvenliği

- İçe aktarma işlemi toplu ve geri alınabilir bir iş kaydı olarak izlenmelidir.
- Büyük dosyalar zaman aşımına uğramayacak şekilde parçalara ayrılmalıdır.
- Kısmi başarısızlıkta başarılı satırlar ve başarısız satırlar ayrı raporlanmalıdır.
- Veritabanını tutarsız bırakacak yarım işlemler engellenmelidir.

## 21.11. Görsel ZIP dosyası

İsteğe bağlı olarak içe aktarma işlemine bir ZIP dosyası eklenebilmelidir.

- Excel’deki `image_filenames` değerleri ZIP içindeki dosyalarla eşleştirilmelidir.
- Dosya yolu traversal saldırılarına karşı temizlenmelidir.
- Görseller optimize edilmelidir.
- Bulunmayan görseller uyarı olarak listelenmelidir.
- İlk eşleşen görsel ana görsel yapılmalıdır.

---

# 22. Ürün Dışa Aktarma

Yönetim panelinden:

- Tüm ürünler
- Filtrelenmiş ürünler
- Seçili ürünler

CSV veya XLSX olarak dışa aktarılabilmelidir.

Dışa aktarma:

- Türkçe ve İngilizce alanları içermelidir.
- Kategori ve marka adlarını içermelidir.
- Stok durumunu makine tarafından yeniden içe aktarılabilir enum biçiminde içermelidir.
- Görsel dosya adlarını veya URL referanslarını içerebilir.
- Büyük dışa aktarmalarda sunucuyu kilitlememelidir.

Dışa aktarılan dosya, mümkün olduğunca yeniden içe aktarılabilir yapıda olmalıdır.

---

# 23. Medya ve Görsel İşleme

## 23.1. Depolama yaklaşımı

Görseller yerel disk yerine üretim ortamında nesne depolama veya yönetilen medya servisine yazılmalıdır. Kod, tek bir sağlayıcıya sıkı bağlı olmamalıdır.

## 23.2. Görsel yükleme

- JPEG
- PNG
- WEBP

Desteklenmelidir. Gerekirse modern biçimlere dönüştürme uygulanabilir.

## 23.3. Optimizasyon

- Yüksek çözünürlüklü görseller yeniden boyutlandırılmalıdır.
- Küçük önizleme boyutları üretilmelidir.
- Orijinal dosya yalnızca gerekli ise korunmalıdır.
- Dosya boyutu üst sınırı uygulanmalıdır.
- EXIF konum bilgileri gerektiğinde temizlenmelidir.

## 23.4. Alternatif metin

Her ürün görseli için Türkçe ve İngilizce alternatif metin alanı bulunmalıdır. Boş bırakılırsa ürün adından güvenli varsayılan üretilebilir.

## 23.5. Görsel sırası

Sürükle-bırak veya sıra numarasıyla düzenlenebilmelidir. İlk sıradaki görsel ana görseldir.

---

# 24. SEO ve Yerel SEO

## 24.1. Temel SEO

Her halka açık sayfada:

- Benzersiz sayfa başlığı
- Meta açıklama
- Canonical URL
- Dil alternatifleri
- Open Graph verileri
- Sosyal paylaşım görseli
- Uygun başlık hiyerarşisi
- Anlamlı URL

bulunmalıdır.

## 24.2. Sitemap

Dinamik XML sitemap şu içerikleri kapsamalıdır:

- Ana sayfa
- Sabit sayfalar
- Kategori sayfaları
- Yayındaki ürün sayfaları
- Marka sayfası

Taslak veya pasif içerikler sitemap’e eklenmemelidir.

## 24.3. Robots

- Üretimde uygun `robots.txt`
- Yönetim panelinin indekslenmesini engelleme
- Geliştirme ve önizleme ortamlarında tüm indekslemeyi kapatma

## 24.4. Yapısal veri

Uygun olduğu ölçüde:

- LocalBusiness
- Organization
- Product
- BreadcrumbList
- WebSite
- SearchAction

şemaları kullanılmalıdır.

Ürün şemasında fiyat veya teklif bilgisi uydurulmamalıdır.

## 24.5. Yerel SEO

Firma ayarlarından:

- İşletme adı
- Adres
- Telefon
- Hizmet bölgesi
- Konum
- Çalışma saatleri

alınmalı ve sayfalarda tutarlı kullanılmalıdır.

İlk kurulumda Fethiye ve yakın ilçeler hedeflenebilir. Ancak metinler kod içine sabitlenmemelidir.

## 24.6. Kategori SEO içeriği

Her kategori için Türkçe ve İngilizce:

- SEO başlığı
- SEO açıklaması
- Kategori üst açıklaması
- İsteğe bağlı alt açıklama

alanları bulunmalıdır.

## 24.7. Kırık bağlantılar ve yönlendirmeler

Slug değişiklikleri için yönlendirme tablosu tutulması önerilir. Silinen ürünler:

- Yerine geçen ürün varsa yönlendirilmeli
- Yoksa açıklayıcı 404 veya 410 davranışı göstermelidir

---

# 25. Erişilebilirlik

Hedef en az WCAG 2.1 AA düzeyinde erişilebilirliktir.

- Klavye ile navigasyon
- Görünür odak göstergeleri
- Yeterli renk kontrastı
- Form etiketleri
- Hata mesajlarının alanlarla ilişkilendirilmesi
- Görsel alternatif metinleri
- Buton ve bağlantıların anlamlı adları
- Sadece renkle bilgi vermeme
- Ekran okuyucuya uygun modal ve menüler
- Dil niteliğinin doğru ayarlanması

Yönetim paneli de mümkün olduğunca aynı standartları izlemelidir.

---

# 26. Performans Gereksinimleri

## 26.1. Halka açık site

- Sayfalar mümkün olduğunca sunucu tarafında oluşturulmalı veya önbelleğe alınmalıdır.
- Ürün görselleri tembel yüklenmelidir.
- İlk görünüm görseli öncelikli yüklenebilir.
- Gereksiz istemci JavaScript’i azaltılmalıdır.
- Ürün listeleri sayfalandırılmalıdır.
- Veritabanı sorguları indeksli olmalıdır.

## 26.2. Hedefler

Temsili mobil koşullarda hedef:

- LCP yaklaşık 2,5 saniye veya altında
- CLS 0,1 veya altında
- INP yaklaşık 200 ms veya altında

Bu değerler mutlak garanti değil, uygulama performans hedefidir.

## 26.3. Veritabanı indeksleri

En az aşağıdaki alanlar değerlendirilmelidir:

- Ürün aktiflik ve yayın durumu
- Kategori kimliği
- Marka kimliği
- Stok durumu
- Öne çıkan durumu
- Oluşturulma tarihi
- Slug alanları
- SKU
- External ID
- Talep durumu ve oluşturulma tarihi

---

# 27. Güvenlik Gereksinimleri

## 27.1. Genel ilkeler

- Tüm veri doğrulaması sunucu tarafında tekrarlanmalıdır.
- İstemci doğrulamasına tek başına güvenilmemelidir.
- ORM veya parametreli sorgular kullanılmalıdır.
- Gizli bilgiler kaynak koda yazılmamalıdır.
- Üretimde HTTPS kullanılmalıdır.

## 27.2. Kimlik doğrulama

- Güvenli parola özetleme algoritması
- HttpOnly, Secure ve uygun SameSite oturum çerezleri
- Oturum süresi sınırı
- Giriş oran sınırlama
- Başarısız giriş logları
- Oturum kapatma
- Parola değişiminde diğer oturumları sonlandırma seçeneği

## 27.3. Yetkilendirme

Yönetim paneli yalnızca giriş kontrolüyle korunmamalıdır. Her sunucu eylemi ve API rotası yetkilendirmeyi ayrı doğrulamalıdır.

## 27.4. CSRF ve XSS

- Durum değiştiren işlemler CSRF korumasına sahip olmalıdır.
- Zengin metin temizlenmelidir.
- Kullanıcı girdisi HTML olarak doğrudan render edilmemelidir.
- Güvenlik başlıkları uygulanmalıdır.

## 27.5. Dosya güvenliği

- Dosya türü doğrulama
- Boyut sınırı
- Güvenli dosya adı
- Yetkili erişim
- Zararlı içerik taraması için genişletilebilir yapı
- ZIP açma sırasında dosya yolu ve sıkıştırma bombası koruması

## 27.6. Form güvenliği

- Oran sınırlama
- Spam koruması
- Sunucu doğrulaması
- Hassas bilgileri loglamama
- E-posta başlığı enjeksiyonunu engelleme

## 27.7. Yönetim işlemleri

Aşağıdaki işlemler audit log üretmelidir:

- Giriş ve çıkış
- Ürün oluşturma, düzenleme, yayınlama, arşivleme
- Kategori ve marka değişiklikleri
- Talep durumu değişikliği
- Site ayarı değişikliği
- Yönetici oluşturma veya devre dışı bırakma
- İçe aktarma ve dışa aktarma

---

# 28. Veri Modeli

Aşağıdaki model mantıksal bir referanstır. Claude Code kullanılan ORM’e uygun şema üretmelidir.

## 28.1. AdminUser

- id: UUID
- fullName
- username: unique
- email: unique
- passwordHash
- isActive
- lastLoginAt
- createdAt
- updatedAt

## 28.2. SiteSettings

Tek kurulum için tek aktif kayıt veya anahtar-değer sistemi kullanılabilir.

- id
- companyName
- companyShortName
- phone
- secondaryPhone
- whatsappNumber
- email
- notificationEmails
- address
- mapEmbedUrl
- mapPlaceUrl
- latitude
- longitude
- primaryLocation
- serviceAreas
- logoMediaId
- faviconMediaId
- defaultProductImageMediaId
- primaryColor
- secondaryColor
- socialLinks
- openingHours
- defaultLocale
- analyticsSettings
- formSettings
- whatsappSettings
- createdAt
- updatedAt

## 28.3. SiteSettingsTranslation

- id
- siteSettingsId
- locale
- shortDescription
- aboutContent
- serviceAreaDescription
- defaultSeoTitle
- defaultSeoDescription
- heroTitle
- heroDescription
- heroPrimaryButtonText
- heroSecondaryButtonText

`siteSettingsId + locale` benzersiz olmalıdır.

## 28.4. Category

- id
- parentId: nullable
- imageMediaId: nullable
- isActive
- showOnHome
- sortOrder
- createdAt
- updatedAt
- archivedAt: nullable

## 28.5. CategoryTranslation

- id
- categoryId
- locale
- name
- slug
- shortDescription
- content
- seoTitle
- seoDescription

`locale + slug` benzersiz olmalıdır.

## 28.6. Brand

- id
- name
- slug
- logoMediaId
- websiteUrl
- isActive
- sortOrder
- createdAt
- updatedAt

## 28.7. BrandTranslation

- id
- brandId
- locale
- description

## 28.8. Product

- id
- externalId: nullable, unique where present
- sku: nullable, unique where present
- categoryId
- brandId: nullable
- stockStatus
- salesUnit
- customUnitTr: nullable
- customUnitEn: nullable
- isFeatured
- isActive
- publicationStatus
- publishedAt: nullable
- sortOrder
- createdAt
- updatedAt
- archivedAt: nullable

Önerilen yayın durumları:

- `DRAFT`
- `PUBLISHED`
- `ARCHIVED`

## 28.9. ProductTranslation

- id
- productId
- locale
- name
- slug
- shortDescription
- description
- usageAreas
- seoTitle
- seoDescription

`locale + slug` benzersiz olmalıdır.

## 28.10. ProductImage

- id
- productId
- mediaAssetId
- sortOrder
- altTextTr
- altTextEn
- createdAt

## 28.11. ProductSpecification

- id
- productId
- labelTr
- labelEn
- valueTr
- valueEn
- sortOrder

## 28.12. MediaAsset

- id
- storageProvider
- storageKey
- originalFilename
- mimeType
- sizeBytes
- width
- height
- checksum
- createdByAdminId
- createdAt
- deletedAt: nullable

## 28.13. Inquiry

- id
- referenceNumber
- type
- status
- fullName
- phone
- email
- companyName: nullable
- subject: nullable
- productInterest: nullable
- requestType: nullable
- quantity: nullable
- preferredContactMethod
- message
- locale
- consentAcceptedAt
- sourceUrl
- createdAt
- updatedAt
- archivedAt: nullable

Talep türleri:

- `BULK_PURCHASE`
- `GENERAL_CONTACT`
- `BUSINESS_OPPORTUNITY`
- `TECHNICAL_SUPPORT`

## 28.14. InquiryAttachment

- id
- inquiryId
- mediaAssetId veya privateStorageKey
- originalFilename
- mimeType
- sizeBytes
- createdAt

## 28.15. InquiryStatusHistory

- id
- inquiryId
- fromStatus
- toStatus
- note
- changedByAdminId
- createdAt

## 28.16. InquiryInternalNote

- id
- inquiryId
- body
- createdByAdminId
- createdAt
- updatedAt

## 28.17. ImportJob

- id
- status
- originalFilename
- mode
- options
- totalRows
- successRows
- failedRows
- warningRows
- startedByAdminId
- startedAt
- completedAt
- resultFileKey

## 28.18. ImportRowResult

- id
- importJobId
- rowNumber
- status
- externalId
- sku
- message
- rawData

## 28.19. AuditLog

- id
- adminUserId: nullable
- action
- entityType
- entityId
- beforeData: redacted
- afterData: redacted
- ipAddress veya güvenli özeti
- userAgent
- createdAt

## 28.20. Redirect

- id
- sourcePath: unique
- destinationPath
- statusCode
- isActive
- createdAt

---

# 29. API ve Sunucu İşlemleri

Uygulama Next.js benzeri tam yığın bir yapı kullanıyorsa sunucu eylemleri veya REST uçları kullanılabilir. Ancak iş mantığı arayüz bileşenlerinin içine gömülmemelidir.

## 29.1. Halka açık okuma işlemleri

- Site ayarlarını getir
- Kategorileri getir
- Kategori detayını getir
- Ürünleri filtreli ve sayfalı getir
- Ürün detayını getir
- Aktif markaları getir
- İlgili ürünleri getir

## 29.2. Form işlemleri

- Toplu alım talebi oluştur
- Genel iletişim talebi oluştur
- Güvenli dosya yükle

## 29.3. Yönetim işlemleri

- Ürün CRUD
- Kategori CRUD
- Marka CRUD
- Medya yükleme ve silme
- Talep listeleme ve güncelleme
- Site ayarı güncelleme
- Yönetici CRUD veya devre dışı bırakma
- İçe aktarma başlatma ve sonuç alma
- Dışa aktarma oluşturma
- Audit log listeleme

## 29.4. Ortak hata biçimi

Sunucu yanıtları tutarlı hata yapısı kullanmalıdır:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Gönderilen bilgilerde hata var.",
  "fieldErrors": {
    "email": ["Geçerli bir e-posta adresi girin."]
  },
  "requestId": "..."
}
```

Üretimde kullanıcıya stack trace gönderilmemelidir.

---

# 30. Doğrulama Kuralları

## 30.1. Genel

- Metin alanlarının minimum ve maksimum uzunlukları belirlenmelidir.
- Baş ve son boşluklar temizlenmelidir.
- Telefon numaraları normalize edilmelidir ancak kullanıcı girdisinin anlamı bozulmamalıdır.
- E-posta biçimi doğrulanmalıdır.
- URL alanları yalnızca izin verilen protokolleri kabul etmelidir.

## 30.2. Ürün

- Adlar boş olamaz.
- Kategori aktif ve geçerli olmalıdır.
- Alt kategori ilişkisi doğru olmalıdır.
- Stok durumu enum içinde olmalıdır.
- Satış birimi enum içinde olmalıdır.
- `OTHER` biriminde özel adlar zorunludur.
- Slug benzersiz olmalıdır.
- Teknik özellik sırası negatif olamaz.

## 30.3. Yönetici

- Kullanıcı adı benzersiz olmalıdır.
- E-posta benzersiz olmalıdır.
- Parola güvenlik politikasını karşılamalıdır.
- Pasif kullanıcı giriş yapamamalıdır.

## 30.4. Talep

- Telefon ve e-posta zorunludur.
- Onay kutusu kabul edilmelidir.
- Mesaj çok kısa veya aşırı uzun olamaz.
- Ek dosya politika sınırlarında olmalıdır.

---

# 31. E-posta Bildirimleri

## 31.1. Yeni talep bildirimi

Yeni form geldiğinde yapılandırılmış alıcılara e-posta gönderilmelidir.

Konu örneği:

```text
[Yapı Market] Yeni Toplu Alım Talebi - [TAKİP_NO]
```

İçerik:

- Talep türü
- Takip numarası
- Ad soyad
- Firma
- Telefon
- E-posta
- Tercih edilen iletişim yöntemi
- Ürün veya miktar
- Mesaj özeti
- Yönetim panelindeki talep bağlantısı

Ek dosyanın kendisini e-postaya eklemek yerine güvenli yönetim bağlantısı vermek tercih edilmelidir.

## 31.2. E-posta sağlayıcısı

SMTP veya API tabanlı servis için soyut bir e-posta adaptörü kullanılmalıdır. Sağlayıcı daha sonra değiştirilebilir olmalıdır.

## 31.3. Hata davranışı

- Talep kaydı e-posta gönderimine bağlı olmamalıdır.
- E-posta hatası tekrar denenebilir olarak kaydedilmelidir.
- Yönetim panelinde bildirim gönderilemedi uyarısı gösterilebilir.

---

# 32. Loglama, İzleme ve Hata Yönetimi

## 32.1. Uygulama logları

- Hata seviyesi
- Uyarı seviyesi
- Bilgi seviyesi
- İstek veya işlem kimliği
- Zaman damgası

bulunmalıdır.

Parola, oturum belirteci, tam dosya içeriği veya gereksiz kişisel veri loglanmamalıdır.

## 32.2. Hata sayfaları

- 404
- 403
- 500
- Bakım durumu, isteğe bağlı

Türkçe ve İngilizce halka açık hata sayfaları bulunmalıdır.

## 32.3. Yönetim paneli hata mesajları

Teknik stack trace yerine:

- Ne başarısız oldu
- Verinin kaydedilip kaydedilmediği
- Kullanıcının ne yapabileceği
- Destek için istek kimliği

sunulmalıdır.

## 32.4. İzleme

Üretim hataları için sağlayıcıdan bağımsız bir hata izleme adaptörü veya servis entegrasyon noktası bırakılmalıdır.

---

# 33. Analitik ve Gizlilik

## 33.1. Analitik

Analitik isteğe bağlıdır. Sistem:

- Analitik kapalı
- Gizlilik odaklı analitik
- Google Analytics benzeri analitik

seçeneklerine uygun yapılandırılabilir olmalıdır.

## 33.2. İzlenebilecek olaylar

Kişisel veri içermeden:

- Ürün görüntüleme
- Kategori görüntüleme
- WhatsApp buton tıklaması
- Telefon buton tıklaması
- Yol tarifi tıklaması
- Form başlatma
- Form başarıyla gönderme
- Arama kullanımı

## 33.3. Hukuki metinler

Gizlilik, çerez ve form aydınlatma metinleri yönetim panelinden veya güvenli içerik dosyalarından değiştirilebilmelidir. Nihai hukuki metinler işletme veya hukuk danışmanı tarafından sağlanmalıdır.

Zorunlu olmayan analitik etkinse gerekli kullanıcı onay mekanizması yapılandırılmalıdır.

---

# 34. Önerilen Teknik Mimari

Kullanıcı düşük maliyetli bir yayınlama altyapısına öncelik vermektedir. Claude Code eşdeğer teknolojiler seçebilir; ancak aşağıdaki varsayılan mimari önerilir.

## 34.1. Varsayılan teknoloji yığını

- Tam yığın web çatısı: Next.js App Router veya eşdeğeri
- Dil: TypeScript
- Stil: Tailwind CSS veya token tabanlı eşdeğer sistem
- Veritabanı: PostgreSQL
- ORM: Prisma veya eşdeğer güvenli ORM
- Doğrulama: Zod veya eşdeğeri
- Form yönetimi: React Hook Form veya eşdeğeri
- Kimlik doğrulama: Auth.js veya güvenli özel oturum yapısı
- Parola özeti: Argon2id veya güvenli eşdeğer
- Görsel depolama: S3 uyumlu nesne depolama veya yönetilen medya servisi
- E-posta: SMTP veya API adaptörü
- Test: birim, entegrasyon ve uçtan uca test araçları

## 34.2. Düşük maliyetli yayınlama yaklaşımı

Uygulama aşağıdaki sınıflardan uygun maliyetli servislerle çalışabilmelidir:

- Sunucusuz veya yönetilen uygulama barındırma
- Yönetilen PostgreSQL
- Düşük maliyetli nesne depolama
- Düşük hacimli e-posta servisi

Kod tek bir sağlayıcının ücretsiz planına bağımlı tasarlanmamalıdır. Sağlayıcı değiştirildiğinde iş mantığının yeniden yazılması gerekmemelidir.

## 34.3. Tek kurulum modeli

MVP gerçek anlamda çok kiracılı SaaS olmak zorunda değildir. Her işletme için ayrı kurulum yapılabilir. Bununla birlikte tüm firma bilgileri veriden okunmalı, kod içine sabitlenmemelidir.

## 34.4. Katmanlar

- Sunum katmanı
- Uygulama servisleri
- Alan veya iş mantığı
- Veri erişimi
- Harici servis adaptörleri
- Ortak doğrulama ve hata yönetimi

Bileşenler doğrudan veritabanı istemcisini çağırmamalıdır. İş kuralları servis katmanında toplanmalıdır.

---

# 35. Önerilen Proje Klasör Yapısı

Aşağıdaki yapı teknolojiye göre uyarlanabilir:

```text
src/
  app/
    [locale]/
      page.tsx
      products/
      brands/
      about/
      contact/
      bulk-purchase/
      privacy/
    admin/
      login/
      products/
      categories/
      brands/
      requests/
      import/
      export/
      media/
      settings/
      users/
    api/
  components/
    public/
    admin/
    forms/
    ui/
  features/
    auth/
    products/
    categories/
    brands/
    inquiries/
    imports/
    media/
    settings/
  server/
    services/
    repositories/
    validators/
    email/
    storage/
    auth/
    logging/
  lib/
    db/
    i18n/
    seo/
    security/
    utils/
  styles/
  types/
  config/
prisma/
  schema.prisma
  migrations/
  seed.ts
tests/
  unit/
  integration/
  e2e/
public/
  static/
docs/
  import-template/
```

Kurallar:

- Genel UI bileşenleri iş mantığı içermemelidir.
- Ürün ve talep iş kuralları özellik klasörlerinde tutulmalıdır.
- Sağlayıcıya özgü kod adaptör klasöründe tutulmalıdır.
- Çeviri anahtarları merkezi yönetilmelidir.

---

# 36. Ortam Değişkenleri

Örnek `.env.example` dosyası oluşturulmalıdır.

```text
DATABASE_URL=
AUTH_SECRET=
APP_URL=
STORAGE_PROVIDER=
STORAGE_BUCKET=
STORAGE_REGION=
STORAGE_ENDPOINT=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
EMAIL_PROVIDER=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
ERROR_MONITORING_DSN=
CAPTCHA_PROVIDER=
CAPTCHA_SITE_KEY=
CAPTCHA_SECRET_KEY=
```

Gerçek değerler repoya eklenmemelidir.

---

# 37. Veritabanı Geçişleri ve Başlangıç Verisi

## 37.1. Migration

Tüm şema değişiklikleri migration ile yönetilmelidir. Üretim veritabanında manuel tablo düzenleme gerektirmemelidir.

## 37.2. Seed

Geliştirme ortamı için:

- Örnek site ayarları
- Örnek yönetici
- Örnek kategoriler
- Örnek markalar
- Örnek ürünler
- Örnek talepler

oluşturulabilir.

Üretim seed’i örnek parola veya sahte içerik bırakmamalıdır. İlk yönetici güvenli kurulum komutu veya tek kullanımlık kurulum akışıyla oluşturulmalıdır.

---

# 38. Yedekleme ve Veri Kurtarma

## 38.1. Veritabanı

- Yönetilen veritabanı sağlayıcısının otomatik yedekleme özelliği tercih edilmelidir.
- Düzenli mantıksal dışa aktarma prosedürü belgelenmelidir.
- Geri yükleme adımları README içinde bulunmalıdır.

## 38.2. Görseller

- Nesne depolama sürümleme veya yedekleme seçeneği değerlendirilmeli
- Veritabanı ile görsel depolama arasındaki bağlantıların korunması sağlanmalı

## 38.3. İçe aktarma öncesi koruma

Büyük toplu güncellemelerden önce yedek veya geri alma iş kaydı oluşturulmalıdır.

---

# 39. Test Stratejisi

## 39.1. Birim testleri

En az:

- WhatsApp mesaj oluşturucu
- Satış birimi biçimlendirme
- Telefon normalizasyonu
- Slug üretimi
- İçe aktarma satır doğrulaması
- Tekrar kayıt tespiti
- Talep durum geçişleri
- Dil alanı doğrulaması

## 39.2. Entegrasyon testleri

- Ürün oluşturma ve veritabanına yazma
- Kategori silme koruması
- Talep oluşturma
- Dosya yükleme doğrulaması
- E-posta başarısızken talep kaydının korunması
- Yönetici oturumu
- Yetkisiz API erişiminin reddedilmesi
- İçe aktarma işinin sonucu

## 39.3. Uçtan uca testler

### Halka açık site

1. Türkçe ana sayfayı aç.
2. Kategoriye gir.
3. Ürünü aç.
4. Miktar gir.
5. WhatsApp bağlantısındaki mesajı doğrula.

### Form

1. Toplu alım formunu doldur.
2. Geçerli dosya yükle.
3. Formu gönder.
4. Başarı mesajını doğrula.
5. Yönetim panelinde kaydı doğrula.

### Yönetim paneli

1. Giriş yap.
2. Ürün oluştur.
3. İngilizce zorunlu alanı boş bırakarak yayınlamayı dene.
4. Doğrulama hatasını doğrula.
5. Alanları tamamla ve yayınla.
6. Halka açık sayfada ürünü doğrula.

### İçe aktarma

1. Örnek XLSX yükle.
2. Hatalı satırları önizle.
3. Geçerli satırları içe aktar.
4. Tekrar yüklemede tekrar davranışını doğrula.

## 39.4. Tarayıcı ve cihaz testi

- Güncel Chrome
- Safari
- Firefox
- Edge
- iOS Safari
- Android Chrome

---

# 40. Kabul Kriterleri

## 40.1. Ürün kataloğu

- Kullanıcı ürünleri kategoriye göre filtreleyebiliyor.
- Arama ürün adı ve marka üzerinden sonuç getiriyor.
- Ürün kartında fiyat görünmüyor.
- Ürün detayında stok durumu ve satış birimi görünüyor.
- WhatsApp mesajı doğru ürün ve miktarı içeriyor.

## 40.2. Yönetim paneli

- Yetkisiz kullanıcı admin sayfasını açamıyor.
- Yönetici ürün ekleyebiliyor ve düzenleyebiliyor.
- Yönetici kategori ve alt kategori oluşturabiliyor.
- Yönetici marka ekleyebiliyor.
- Yönetici site iletişim bilgilerini değiştirebiliyor.
- Değişen bilgiler halka açık sitede kod değişmeden görünüyor.

## 40.3. Formlar

- Geçersiz alanlar açık hata gösteriyor.
- Geçerli form veritabanına kaydediliyor.
- Yönetim panelinde “Yeni” durumuyla görünüyor.
- E-posta bildirimi deneniyor.
- Ek dosya güvenli biçimde saklanıyor.

## 40.4. Çok dil

- Türkçe ve İngilizce URL’ler çalışıyor.
- Dil değiştirici aynı içeriğin karşılık gelen sayfasına gidiyor.
- İngilizce sayfada Türkçe sistem metni görünmüyor.
- `hreflang` ve canonical bağlantıları doğru üretiliyor.

## 40.5. İçe aktarma

- Kullanıcı şablon indirebiliyor.
- XLSX veya CSV önizleniyor.
- Hatalı satırlar açıklanıyor.
- Tekrar kayıt davranışı kullanıcı tarafından seçilebiliyor.
- Sonuç raporu indirilebiliyor.

---

# 41. Kullanıcı Deneyimi Ayrıntıları

## 41.1. Boş durumlar

Örnekler:

- Henüz ürün bulunmuyor.
- Bu filtrelerle eşleşen ürün bulunamadı.
- Henüz marka eklenmemiş.
- Yeni talep bulunmuyor.
- İçe aktarma geçmişi bulunmuyor.

Her boş durumda kullanıcıya uygun sonraki eylem sunulmalıdır.

## 41.2. Yüklenme durumları

- Skeleton veya sade yüklenme göstergesi
- Aynı işlemin iki kez gönderilmesini engelleme
- Buton üzerinde işlem metni

## 41.3. Silme davranışı

- Ürünlerde arşivleme varsayılan olmalıdır.
- Kalıcı silme yalnızca bağımlılık yoksa ve açık onayla yapılmalıdır.
- Medya silme kullanım kontrolünden sonra yapılmalıdır.

## 41.4. Toplu eylemler

Ürün listesinde:

- Kategoriyi değiştir
- Stok durumunu değiştir
- Aktif veya pasif yap
- Öne çıkan durumunu değiştir
- Dışa aktar
- Arşivle

## 41.5. Toast ve bildirimler

Başarı mesajları eylemi açıkça belirtmelidir:

- “Ürün kaydedildi.”
- “Stok durumu güncellendi.”
- “Talep İşlemde olarak işaretlendi.”

Sadece “Başarılı” gibi belirsiz mesaj kullanılmamalıdır.

---

# 42. İçerik ve Metin Kuralları

## 42.1. Ton

- Açık
- Güvenilir
- Yerel işletmeye uygun
- Abartısız
- Teknik olmayan kullanıcı için anlaşılır

## 42.2. Yasak içerik varsayımları

- Ürün garantisi uydurulmamalıdır.
- Stokta olduğuna dair otomatik vaat verilmemelidir.
- Fiyat avantajı veya “en ucuz” gibi kanıtlanmamış iddia kullanılmamalıdır.
- Belirli marka yetkili satıcılığı, veri girilmeden iddia edilmemelidir.

## 42.3. Sistem metinleri

Tüm buton ve hata metinleri çeviri dosyalarında bulunmalıdır. Arayüz içine dağınık sabit metin yazılmamalıdır.

---

# 43. Önerilen Yönetim Paneli Menü Yapısı

1. Gösterge Paneli
2. Ürünler
3. Kategoriler
4. Markalar
5. Talepler
6. İçe Aktarma
7. Dışa Aktarma
8. Medya
9. Site Ayarları
10. Yönetici Kullanıcıları
11. İşlem Kayıtları
12. Profilim
13. Çıkış

“Talepler” menüsünde yeni talep sayısı rozet olarak gösterilebilir.

---

# 44. Yayına Alma Süreci

## 44.1. Ortamlar

- Yerel geliştirme
- Önizleme veya staging
- Üretim

## 44.2. CI kontrolleri

Her ana dal birleştirmesinde:

- Kod biçimi
- Lint
- Type check
- Birim testleri
- Entegrasyon testleri
- Build

çalışmalıdır.

## 44.3. Üretim öncesi kontrol listesi

- Alan adı bağlandı
- HTTPS çalışıyor
- Veritabanı migration tamamlandı
- İlk yönetici oluşturuldu
- Örnek içerik kaldırıldı
- Firma bilgileri girildi
- WhatsApp ve telefon bağlantıları test edildi
- Formlar test edildi
- E-posta alıcıları test edildi
- Harita bağlantısı test edildi
- Sitemap ve robots doğrulandı
- İngilizce içerik kontrol edildi
- Yedekleme etkin
- Hata izleme etkin
- Yönetim paneli indekslenmiyor

---

# 45. Geliştirme Aşamaları

## Aşama 1 — Temel proje ve mimari

- Proje kurulumu
- Kod kalite araçları
- Veritabanı bağlantısı
- Migration altyapısı
- Ortam değişkenleri
- Temel tema
- Çok dil altyapısı

## Aşama 2 — Kimlik doğrulama ve yönetim kabuğu

- Admin giriş
- Oturum yönetimi
- Yönetim paneli yerleşimi
- Yönetici kullanıcıları
- Audit log temeli

## Aşama 3 — Kategori, marka ve ürün alanı

- Veri modelleri
- CRUD işlemleri
- Görsel yükleme
- Teknik bilgiler
- Yayın durumları
- Validasyonlar

## Aşama 4 — Halka açık katalog

- Ana sayfa
- Katalog
- Filtreleme
- Arama
- Ürün detay
- WhatsApp akışı
- Marka sayfası

## Aşama 5 — Firma sayfaları ve ayarlar

- Hakkımızda
- İletişim
- Harita
- Çalışma saatleri
- Site ayarları
- Tema ve logo

## Aşama 6 — Formlar ve talep yönetimi

- Toplu alım formu
- Genel iletişim formu
- Dosya yükleme
- E-posta bildirimleri
- Talep durumları
- İç notlar

## Aşama 7 — İçe ve dışa aktarma

- Şablon
- XLSX ve CSV okuma
- Önizleme
- Doğrulama
- Tekrar tespiti
- ZIP görselleri
- Sonuç raporu

## Aşama 8 — SEO, güvenlik ve kalite

- Metadata
- Sitemap
- Yapısal veri
- Güvenlik başlıkları
- Oran sınırlama
- Spam koruması
- Erişilebilirlik
- Performans optimizasyonu

## Aşama 9 — Test ve yayınlama

- Test kapsamı
- Staging
- Kullanıcı kabul testi
- Yedekleme
- Üretim dağıtımı
- Dokümantasyon

---

# 46. MVP Önceliklendirmesi

## P0 — Yayın için zorunlu

- Admin giriş
- Birden fazla yönetici
- Site ayarları
- Kategori ve alt kategori
- Ürün CRUD
- Marka CRUD
- Türkçe ve İngilizce
- Ürün kataloğu
- Ürün detay
- Stok durumu
- Satış birimi
- WhatsApp mesajı
- Telefon bağlantısı
- İletişim sayfası
- Google Maps
- İki form
- Talep yönetimi
- E-posta bildirimi
- Güvenli dosya yükleme
- SEO temeli
- XLSX veya CSV ürün içe aktarma
- Ürün dışa aktarma

## P1 — Güçlü şekilde önerilen

- ZIP ile görsel içe aktarma
- Audit log
- Slug yönlendirmeleri
- Medya kütüphanesi
- İç notlar
- Analitik olayları
- Gelişmiş import geçmişi

## P2 — Gelecek sürüm

- Gelişmiş roller
- İki faktörlü doğrulama
- Özel tatil çalışma saatleri
- Otomatik çeviri taslağı
- Ürün karşılaştırma
- Favori listesi
- ERP veya muhasebe entegrasyonu
- WhatsApp Business API
- Gerçek çok kiracılı SaaS

---

# 47. Gelecekte Eklenebilecek Özellikler

Bu özellikler MVP’ye eklenmemelidir; mimariyi bozmayacak biçimde geleceğe bırakılmalıdır:

- Ürün varyantları
- Fiyat yönetimi
- Teklif PDF’i oluşturma
- Stok miktarı
- Depo entegrasyonu
- Satış temsilcisi atama
- Talep e-posta yanıt geçmişi
- Müşteri hesabı
- Favoriler
- QR kod ile ürün sayfası
- Barkod tarayarak ürün bulma
- Birden fazla şube
- Gelişmiş raporlama
- Mobil yönetim uygulaması

---

# 48. Claude Code İçin Uygulama Talimatları

Aşağıdaki kurallar uygulama sözleşmesi olarak kabul edilmelidir.

1. Önce bu belgedeki gereksinimleri analiz et ve görev listesini oluştur.
2. Belirsizlik olduğunda e-ticaret özelliği ekleme yönünde varsayım yapma.
3. Firma adı, Fethiye, telefon, adres, WhatsApp numarası veya logo gibi işletmeye özel hiçbir değeri kaynak koda sabitleme.
4. Tüm işletme verilerini yönetim paneli ve veritabanı üzerinden yönet.
5. Uygulama bir fiyat alanı, sepet veya ödeme akışı içermesin.
6. Kodda TypeScript strict mode veya eşdeğer güvenli tip denetimi kullan.
7. Sunucu tarafı doğrulamaları zorunlu tut.
8. Her veri değişikliğinde yetkilendirme kontrolü yap.
9. Migration, seed, test ve kurulum belgelerini oluştur.
10. `.env.example` üret; gerçek gizli değerleri ekleme.
11. README içinde yerel kurulum, veritabanı, ilk yönetici, depolama, e-posta ve yayınlama adımlarını açıkla.
12. Kullanıcıya gösterilen hata mesajlarını Türkçe ve İngilizce yönet.
13. Yönetim paneli ilk sürümde Türkçe olabilir; halka açık site iki dilli olmak zorundadır.
14. Import sistemi doğrulama ve önizleme olmadan doğrudan veritabanına yazmamalıdır.
15. Form kaydı e-posta servisinin başarısına bağımlı olmamalıdır.
16. Dosya yükleme güvenlik kurallarını atlama.
17. Kod tekrarını azalt, ancak gereksiz soyutlama yapma.
18. Çalışmayan yer tutucu buton bırakma.
19. Test verisi ve demo içeriğini üretimden ayır.
20. Her aşama sonunda build ve testleri çalıştır.

---

# 49. Teslimat Çıktıları

Claude Code tamamlandığında aşağıdakiler bulunmalıdır:

- Çalışan kaynak kodu
- Veritabanı şeması
- Migration dosyaları
- Geliştirme seed verisi
- `.env.example`
- Yerel kurulum README’si
- Üretim yayınlama rehberi
- İlk yönetici oluşturma komutu veya akışı
- Ürün import şablonu
- Örnek CSV ve XLSX
- Testler
- Kullanıcı kabul kontrol listesi
- Yedekleme ve geri yükleme notları
- Yönetim paneli kısa kullanım kılavuzu

---

# 50. Son Tanım

Bu projenin sonunda ortaya çıkacak ürün:

> Bir yapı marketin ürünlerini fiyat göstermeden sergileyebildiği, müşterilerin ürün adı ve miktar bilgisiyle WhatsApp üzerinden hızlıca iletişim kurabildiği, toplu alım ve genel iletişim taleplerinin yönetilebildiği, Türkçe ve İngilizce çalışan, teknik bilgisi olmayan birden fazla yetkilinin içerikleri düzenleyebildiği, Excel veya CSV ile toplu ürün aktarımını destekleyen ve düşük maliyetli altyapıda yayınlanabilen tam kapsamlı bir web uygulamasıdır.

Uygulamanın en önemli ilkeleri:

- Basitlik
- Gerçek mağaza hissi
- Yönetilebilirlik
- Güvenli iletişim
- Mobil kullanılabilirlik
- Yeniden kullanılabilir yapı
- Düşük bakım maliyeti
- Kod içine firma özel bilgisi sabitlememe

---

# Ek A — WhatsApp Mesaj Örnekleri

## Türkçe

```text
Merhaba, PVC Atık Su Borusu ürününden 10 adet için fiyat ve stok bilgisi almak istiyorum.
Ürün: https://ornekalanadi.com/tr/urunler/tesisat/pvc-atik-su-borusu
```

## İngilizce

```text
Hello, I would like to ask for price and stock information for 10 pieces of PVC Waste Pipe.
Product: https://example.com/en/products/plumbing/pvc-waste-pipe
```

---

# Ek B — Örnek Ürün Kaydı

```yaml
external_id: URN-0001
sku: PVC-50-3M
name_tr: 50 mm PVC Atık Su Borusu
name_en: 50 mm PVC Waste Pipe
category_tr: Tesisat
category_en: Plumbing
subcategory_tr: PVC Borular
subcategory_en: PVC Pipes
brand: Örnek Marka
short_description_tr: Atık su tesisatlarında kullanıma uygun PVC boru.
short_description_en: PVC pipe suitable for wastewater installations.
stock_status: IN_STOCK
sales_unit: PIECE
featured: true
active: true
image_filenames: pvc-50-front.webp|pvc-50-detail.webp
```

---

# Ek C — Örnek Stok ve Birim Enumları

```text
StockStatus:
- IN_STOCK
- LIMITED_STOCK
- CONTACT_US
- OUT_OF_STOCK

SalesUnit:
- PIECE
- METER
- PACKAGE
- BOX
- KILOGRAM
- LITER
- LENGTH
- ROLL
- SET
- OTHER
```

---

# Ek D — Yönetim Paneli Hızlı Kullanım Akışı

## Yeni ürün ekleme

1. Yönetim paneline giriş yap.
2. Ürünler menüsünü aç.
3. Yeni Ürün butonuna bas.
4. Kategori, marka, stok ve satış birimini seç.
5. Türkçe ve İngilizce bilgileri gir.
6. Görselleri yükle.
7. Teknik bilgileri ekle.
8. Önizle.
9. Yayınla.

## Yeni talebi işleme

1. Talepler menüsünü aç.
2. “Yeni” durumundaki talebi seç.
3. İletişim bilgilerini ve talebi incele.
4. Müşteriye tercih ettiği kanaldan dönüş yap.
5. Durumu “İşlemde” yap.
6. Gerekirse iç not ekle.
7. İşlem bitince “Tamamlandı” yap.

## Excel ile ürün yükleme

1. İçe Aktarma menüsünü aç.
2. Şablonu indir.
3. Ürünleri şablona ekle.
4. Dosyayı yükle.
5. Sütun eşleşmesini kontrol et.
6. Hata ve uyarıları incele.
7. Tekrar kayıt davranışını seç.
8. İçe aktarmayı onayla.
9. Sonuç raporunu indir.

---

# Ek E — Yayın Öncesi İçerik Listesi

İşletmeden alınması gereken içerikler:

- Firma adı
- Logo, varsa
- Telefon
- WhatsApp numarası
- E-posta
- Açık adres
- Google Maps bağlantısı
- Çalışma saatleri
- Hakkımızda metni Türkçe
- Hakkımızda metni İngilizce
- Hizmet bölgeleri
- Mağaza fotoğrafları
- Marka logoları
- Ana kategoriler
- Alt kategoriler
- İlk ürün listesi
- Ürün görselleri
- Gizlilik ve çerez metinleri
- Form bildirim alıcıları
- Sosyal medya bağlantıları

---

**Belge sonu**
