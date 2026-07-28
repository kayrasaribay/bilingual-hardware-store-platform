/**
 * İçe aktarma sütunları (şartname 21.4, 21.5).
 *
 * Sütun eşleştirme (şartname 21.6 adım 3) başlık adlarına göre otomatik
 * yapılır: büyük/küçük harf, boşluk ve ayırıcı farkları göz ardı edilir ve
 * yaygın Türkçe karşılıklar takma ad olarak kabul edilir. Eşleşmeyen başlıklar
 * yok sayılır, eksik zorunlu sütunlar hata olarak bildirilir.
 */

export type ImportColumn = {
  /** Şartname 21.4'teki sütun adı. */
  key: string;
  /** Zorunluluk durumu; koşullu sütunlar satır doğrulamasında denetlenir. */
  requirement: "required" | "optional" | "conditional";
  description: string;
  /** Şablondaki örnek değer. */
  sample: string;
  aliases?: string[];
};

export const IMPORT_COLUMNS: ImportColumn[] = [
  {
    key: "external_id",
    requirement: "optional",
    description: "Dış sistem kimliği. Tekrar kayıt tespitinde ilk sırada kullanılır.",
    sample: "URN-1001",
    aliases: ["dis_id", "dis_kimlik", "externalid"],
  },
  {
    key: "sku",
    requirement: "optional",
    description: "Ürün kodu.",
    sample: "PVC-100-3M",
    aliases: ["urun_kodu", "stok_kodu"],
  },
  {
    key: "name_tr",
    requirement: "required",
    description: "Türkçe ürün adı.",
    sample: "PVC Atık Su Borusu 100 mm",
    aliases: ["ad_tr", "urun_adi_tr", "urun_adi"],
  },
  {
    key: "name_en",
    requirement: "required",
    description: "İngilizce ürün adı.",
    sample: "PVC Waste Pipe 100 mm",
    aliases: ["ad_en", "urun_adi_en"],
  },
  {
    key: "category_tr",
    requirement: "required",
    description: "Ana kategorinin Türkçe adı.",
    sample: "Tesisat",
    aliases: ["kategori_tr", "kategori"],
  },
  {
    key: "category_en",
    requirement: "optional",
    description: "Ana kategorinin İngilizce adı. Kategori oluşturulacaksa kullanılır.",
    sample: "Plumbing",
    aliases: ["kategori_en"],
  },
  {
    key: "subcategory_tr",
    requirement: "optional",
    description: "Alt kategorinin Türkçe adı.",
    sample: "Atık Su Boruları",
    aliases: ["alt_kategori_tr", "alt_kategori"],
  },
  {
    key: "subcategory_en",
    requirement: "optional",
    description: "Alt kategorinin İngilizce adı.",
    sample: "Waste Pipes",
    aliases: ["alt_kategori_en"],
  },
  {
    key: "brand",
    requirement: "optional",
    description: "Marka adı.",
    sample: "Örnek Marka",
    aliases: ["marka"],
  },
  {
    key: "short_description_tr",
    requirement: "required",
    description: "Türkçe kısa açıklama.",
    sample: "Dayanıklı PVC atık su borusu.",
    aliases: ["kisa_aciklama_tr"],
  },
  {
    key: "short_description_en",
    requirement: "required",
    description: "İngilizce kısa açıklama.",
    sample: "Durable PVC waste pipe.",
    aliases: ["kisa_aciklama_en"],
  },
  {
    key: "description_tr",
    requirement: "optional",
    description: "Türkçe detaylı açıklama.",
    sample: "",
    aliases: ["aciklama_tr"],
  },
  {
    key: "description_en",
    requirement: "optional",
    description: "İngilizce detaylı açıklama.",
    sample: "",
    aliases: ["aciklama_en"],
  },
  {
    key: "stock_status",
    requirement: "required",
    description: "IN_STOCK, LIMITED_STOCK, CONTACT_US veya OUT_OF_STOCK.",
    sample: "IN_STOCK",
    aliases: ["stok_durumu", "stok"],
  },
  {
    key: "sales_unit",
    requirement: "required",
    description: "PIECE, METER, PACKAGE, BOX, KILOGRAM, LITER, LENGTH, ROLL, SET veya OTHER.",
    sample: "PIECE",
    aliases: ["satis_birimi", "birim"],
  },
  {
    key: "custom_unit_tr",
    requirement: "conditional",
    description: "Satış birimi OTHER ise zorunludur.",
    sample: "",
    aliases: ["ozel_birim_tr"],
  },
  {
    key: "custom_unit_en",
    requirement: "conditional",
    description: "Satış birimi OTHER ise zorunludur.",
    sample: "",
    aliases: ["ozel_birim_en"],
  },
  {
    key: "featured",
    requirement: "optional",
    description: "true veya false.",
    sample: "false",
    aliases: ["one_cikan", "one_cikar"],
  },
  {
    key: "active",
    requirement: "optional",
    description: "true veya false.",
    sample: "true",
    aliases: ["aktif"],
  },
  {
    key: "usage_areas_tr",
    requirement: "optional",
    description: "| işaretiyle ayrılmış liste.",
    sample: "Bina tesisatı|Altyapı",
    aliases: ["kullanim_alanlari_tr"],
  },
  {
    key: "usage_areas_en",
    requirement: "optional",
    description: "| işaretiyle ayrılmış liste.",
    sample: "Building plumbing|Infrastructure",
    aliases: ["kullanim_alanlari_en"],
  },
  {
    key: "technical_specs",
    requirement: "optional",
    description: 'Basit biçim: "Etiket=Değer" satırları | ile ayrılır. Ayrıntı ikinci sayfada.',
    sample: "Çap=100 mm|Uzunluk=3 m",
    aliases: ["teknik_ozellikler"],
  },
  {
    key: "image_filenames",
    requirement: "optional",
    description: "| ile ayrılmış dosya adları. Görsel eşleştirme bu sürümde yapılmaz.",
    sample: "",
    aliases: ["gorseller", "gorsel_dosyalari"],
  },
];

/** Şartname 21.5'teki ikinci sayfanın adı ve sütunları. */
export const SPEC_SHEET_NAME = "technical_specs";

export const SPEC_SHEET_COLUMNS = [
  "product_external_id",
  "sku",
  "label_tr",
  "label_en",
  "value_tr",
  "value_en",
  "sort_order",
] as const;

const REQUIRED_KEYS = IMPORT_COLUMNS.filter((column) => column.requirement === "required").map(
  (column) => column.key,
);

/**
 * Başlığı karşılaştırılabilir hâle getirir: küçük harf, Türkçe karakterler
 * sadeleştirilir, harf ve rakam dışındaki her şey alt çizgiye dönüşür.
 */
export function normalizeHeader(header: string): string {
  return header
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const LOOKUP = new Map<string, string>();

for (const column of IMPORT_COLUMNS) {
  LOOKUP.set(normalizeHeader(column.key), column.key);

  for (const alias of column.aliases ?? []) {
    LOOKUP.set(normalizeHeader(alias), column.key);
  }
}

export type HeaderMapping = {
  /** Sütun anahtarı → dosyadaki sütun sırası. */
  columns: Record<string, number>;
  /** Eşleşen sütunların dosyadaki başlıkları (panelde gösterilir). */
  matched: { key: string; header: string }[];
  /** Tanınmayan ve yok sayılan başlıklar. */
  ignored: string[];
  /** Bulunamayan zorunlu sütunlar. */
  missingRequired: string[];
};

/** Başlık satırını sütun anahtarlarıyla eşleştirir (şartname 21.6 adım 3). */
export function mapHeaders(headers: string[]): HeaderMapping {
  const columns: Record<string, number> = {};
  const matched: { key: string; header: string }[] = [];
  const ignored: string[] = [];

  headers.forEach((header, index) => {
    const trimmed = header.trim();

    if (trimmed === "") {
      return;
    }

    const key = LOOKUP.get(normalizeHeader(trimmed));

    // Aynı sütun iki kez varsa ilki kullanılır.
    if (key === undefined || key in columns) {
      ignored.push(trimmed);
      return;
    }

    columns[key] = index;
    matched.push({ key, header: trimmed });
  });

  return {
    columns,
    matched,
    ignored,
    missingRequired: REQUIRED_KEYS.filter((key) => !(key in columns)),
  };
}
