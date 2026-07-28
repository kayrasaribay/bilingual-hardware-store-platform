/**
 * İçe aktarma sınırları.
 *
 * Bu değerler hem sunucu hem de istemci bileşenlerinde kullanıldığı için
 * dosya okuma modülünden ayrı tutulur; okuma modülü yalnızca sunucuda
 * çalışabilen XLSX kitaplığına bağlıdır.
 */

/** Yükleme üst sınırı. Büyük dosyalar sunucuyu kilitlememelidir (şartname 21.10). */
export const MAX_IMPORT_MB = 10;

/** Tek işte işlenebilecek en fazla veri satırı (şartname 21.10). */
export const MAX_IMPORT_ROWS = 2000;
