import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { Save, RotateCcw } from "lucide-react";
import rApi from "../../api/restaurantClient.js";

const PRESETS = {
  classic: {
    label: "Klasik Beyaz",
    bgColor: "#ffffff", fontFamily: "system",
    categoryBgColor: "#f3f4f6", categoryTextColor: "#374151", activeCategoryColor: "#f97316",
    cardBgColor: "#ffffff", cardBorderColor: "#e5e7eb", cardBorderRadius: "12",
    productNameColor: "#111827", descriptionColor: "#6b7280", priceColor: "#f97316",
    campaignBgColor: "#fff7ed", campaignBorderColor: "#fed7aa",
  },
  dark: {
    label: "Gece Karası",
    bgColor: "#0f172a", fontFamily: "system",
    categoryBgColor: "#1e293b", categoryTextColor: "#94a3b8", activeCategoryColor: "#38bdf8",
    cardBgColor: "#1e293b", cardBorderColor: "#334155", cardBorderRadius: "12",
    productNameColor: "#f1f5f9", descriptionColor: "#94a3b8", priceColor: "#38bdf8",
    campaignBgColor: "#0c1a2e", campaignBorderColor: "#1e40af",
  },
  warm: {
    label: "Sıcak Ahşap",
    bgColor: "#fef3c7", fontFamily: "system",
    categoryBgColor: "#fde68a", categoryTextColor: "#78350f", activeCategoryColor: "#d97706",
    cardBgColor: "#fffbeb", cardBorderColor: "#fde68a", cardBorderRadius: "16",
    productNameColor: "#1c1917", descriptionColor: "#78350f", priceColor: "#b45309",
    campaignBgColor: "#fef3c7", campaignBorderColor: "#fcd34d",
  },
  elegant: {
    label: "Zarif Siyah",
    bgColor: "#18181b", fontFamily: "serif",
    categoryBgColor: "#27272a", categoryTextColor: "#a1a1aa", activeCategoryColor: "#d4af37",
    cardBgColor: "#1f1f23", cardBorderColor: "#3f3f46", cardBorderRadius: "8",
    productNameColor: "#f4f4f5", descriptionColor: "#a1a1aa", priceColor: "#d4af37",
    campaignBgColor: "#27272a", campaignBorderColor: "#d4af37",
  },
  spring: {
    label: "Bahar Yeşili",
    bgColor: "#f0fdf4", fontFamily: "system",
    categoryBgColor: "#dcfce7", categoryTextColor: "#166534", activeCategoryColor: "#16a34a",
    cardBgColor: "#ffffff", cardBorderColor: "#bbf7d0", cardBorderRadius: "16",
    productNameColor: "#14532d", descriptionColor: "#4b7c5b", priceColor: "#16a34a",
    campaignBgColor: "#dcfce7", campaignBorderColor: "#86efac",
  },
};

const DEFAULT = PRESETS.classic;

const FONTS = [
  { value: "system", label: "Varsayılan" },
  { value: "serif", label: "Serif (Klasik)" },
  { value: "mono", label: "Mono (Modern)" },
];


function ColorRow({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-gray-600 flex-1">{label}</span>
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-xl border border-gray-200 shadow-sm flex-shrink-0 cursor-pointer overflow-hidden"
          style={{ backgroundColor: value }}
        >
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="opacity-0 w-full h-full cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-24 px-2 py-1 border border-gray-200 rounded-lg text-xs font-mono focus:ring-1 focus:ring-orange-400 outline-none"
        />
      </div>
    </div>
  );
}

function Preview({ theme }) {
  const fontFamily =
    theme.fontFamily === "serif" ? "Georgia, serif" :
    theme.fontFamily === "mono" ? "monospace" :
    "system-ui, sans-serif";

  const radius = `${theme.cardBorderRadius || 12}px`;

  return (
    <div
      className="rounded-2xl overflow-hidden shadow-xl border border-gray-200 w-full"
      style={{
        backgroundColor: theme.bgColor,
        fontFamily,
        minHeight: 420,
      }}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 text-white font-black text-sm"
            style={{ backgroundColor: theme.activeCategoryColor }}
          >
            R
          </div>
          <p className="font-black text-base" style={{ color: theme.productNameColor }}>Restoran Adı</p>
        </div>
      </div>

      {/* Kampanya */}
      <div className="mx-3 mt-3 p-3 rounded-2xl border" style={{ backgroundColor: theme.campaignBgColor, borderColor: theme.campaignBorderColor }}>
        <p className="text-xs font-bold mb-1" style={{ color: theme.priceColor }}>🔥 Fırsat Menü</p>
        <p className="text-xs" style={{ color: theme.productNameColor }}>2x Burger + 2x Kola</p>
        <p className="text-sm font-black mt-1" style={{ color: theme.priceColor }}>₺120</p>
      </div>

      {/* Kategori sekmeleri */}
      <div className="flex gap-2 px-3 mt-3 overflow-hidden">
        {["Burgerler", "Pizzalar", "İçecekler"].map((cat, i) => (
          <div
            key={cat}
            className="px-3 py-1.5 rounded-xl text-xs font-medium flex-shrink-0"
            style={{
              backgroundColor: i === 0 ? theme.activeCategoryColor : theme.categoryBgColor,
              color: i === 0 ? "#fff" : theme.categoryTextColor,
            }}
          >
            {cat}
          </div>
        ))}
      </div>

      {/* Ürünler */}
      <div className="p-3 space-y-2">
        {[
          { name: "Classic Burger", desc: "Dana eti, cheddar, soğan", price: "₺85" },
          { name: "BBQ Burger", desc: "Özel BBQ sos, bacon", price: "₺95" },
        ].map((p) => (
          <div
            key={p.name}
            className="p-3 border"
            style={{ backgroundColor: theme.cardBgColor, borderColor: theme.cardBorderColor, borderRadius: radius }}
          >
            <div className="flex justify-between gap-2">
              <div>
                <p className="text-xs font-semibold" style={{ color: theme.productNameColor }}>{p.name}</p>
                <p className="text-xs mt-0.5" style={{ color: theme.descriptionColor }}>{p.desc}</p>
              </div>
              <p className="text-sm font-bold flex-shrink-0" style={{ color: theme.priceColor }}>{p.price}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ThemeSettings() {
  useTitle("Tema Ayarları");
  const [theme, setTheme] = useState(DEFAULT);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    rApi.get("/restaurant/theme").then((r) => {
      if (r.data) setTheme({ ...DEFAULT, ...r.data });
    }).finally(() => setLoading(false));
  }, []);

  const set = (key) => (val) => setTheme((t) => ({ ...t, [key]: val }));

  const applyPreset = (key) => {
    const { label, ...vals } = PRESETS[key];
    setTheme({ ...vals, presetTheme: key });
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(false);
    try {
      await rApi.put("/restaurant/theme", theme);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setSaveError(true);
      setTimeout(() => setSaveError(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Tema Ayarları</h1>
          <p className="text-gray-400 text-xs mt-0.5">Menünüzün görünümünü özelleştirin</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm ${
            saved
              ? "bg-green-500 text-white shadow-green-200"
              : saveError
              ? "bg-red-500 text-white shadow-red-200"
              : "bg-orange-500 hover:bg-orange-600 text-white shadow-orange-200 disabled:opacity-60"
          }`}
        >
          <Save size={16} />
          {saving ? "Kaydediliyor..." : saved ? "Kaydedildi!" : saveError ? "Kayıt başarısız!" : "Kaydet"}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Ayarlar */}
        <div className="space-y-5">
          {/* Hazır Temalar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Hazır Temalar</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.entries(PRESETS).map(([key, p]) => (
                <button
                  key={key}
                  onClick={() => applyPreset(key)}
                  className={`relative p-3 rounded-2xl border-2 text-left transition ${
                    theme.presetTheme === key
                      ? "border-orange-400 bg-orange-50"
                      : "border-gray-100 hover:border-orange-200 hover:bg-orange-50"
                  }`}
                >
                  <div className="flex gap-1 mb-2">
                    <div className="w-4 h-4 rounded-full border border-white shadow" style={{ backgroundColor: p.bgColor }} />
                    <div className="w-4 h-4 rounded-full border border-white shadow" style={{ backgroundColor: p.activeCategoryColor }} />
                    <div className="w-4 h-4 rounded-full border border-white shadow" style={{ backgroundColor: p.cardBgColor }} />
                  </div>
                  <p className="text-xs font-semibold text-gray-700">{p.label}</p>
                </button>
              ))}
            </div>
            <button
              onClick={() => setTheme({ ...DEFAULT, presetTheme: null })}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 mt-3 transition"
            >
              <RotateCcw size={12} /> Sıfırla
            </button>
          </div>

          {/* Genel */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Genel</h3>
            <div className="space-y-3">
              <div>
                <ColorRow label="Arka plan rengi" value={theme.bgColor} onChange={set("bgColor")} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-600">Yazı tipi</span>
                <select
                  value={theme.fontFamily}
                  onChange={(e) => set("fontFamily")(e.target.value)}
                  className="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:ring-1 focus:ring-orange-400 outline-none bg-white"
                >
                  {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Kategoriler */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Kategori Sekmeleri</h3>
            <div className="space-y-3">
              <ColorRow label="Sekme arka planı" value={theme.categoryBgColor} onChange={set("categoryBgColor")} />
              <ColorRow label="Sekme yazı rengi" value={theme.categoryTextColor} onChange={set("categoryTextColor")} />
              <ColorRow label="Aktif sekme rengi" value={theme.activeCategoryColor} onChange={set("activeCategoryColor")} />
            </div>
          </div>

          {/* Ürün Kartları */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Ürün Kartları</h3>
            <div className="space-y-3">
              <ColorRow label="Kart arka planı" value={theme.cardBgColor} onChange={set("cardBgColor")} />
              <ColorRow label="Kart kenarlığı" value={theme.cardBorderColor} onChange={set("cardBorderColor")} />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-600">Köşe yuvarlama</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range" min="0" max="24" value={theme.cardBorderRadius || 12}
                    onChange={(e) => set("cardBorderRadius")(e.target.value)}
                    className="w-24 accent-orange-500"
                  />
                  <span className="text-xs text-gray-500 w-6 text-right">{theme.cardBorderRadius}px</span>
                </div>
              </div>
              <ColorRow label="Ürün adı rengi" value={theme.productNameColor} onChange={set("productNameColor")} />
              <ColorRow label="Açıklama rengi" value={theme.descriptionColor} onChange={set("descriptionColor")} />
              <ColorRow label="Fiyat rengi" value={theme.priceColor} onChange={set("priceColor")} />
            </div>
          </div>

          {/* Kampanya */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Kampanya Kartı</h3>
            <div className="space-y-3">
              <ColorRow label="Kampanya arka planı" value={theme.campaignBgColor} onChange={set("campaignBgColor")} />
              <ColorRow label="Kampanya kenarlığı" value={theme.campaignBorderColor} onChange={set("campaignBorderColor")} />
            </div>
          </div>

        </div>

        {/* Önizleme */}
        <div className="xl:sticky xl:top-6 xl:self-start">
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Canlı Önizleme</h3>
            <div className="max-w-xs mx-auto">
              <Preview theme={theme} />
            </div>
            <p className="text-xs text-gray-400 text-center mt-3">Gerçek menünüzün yaklaşık görünümü</p>
          </div>
        </div>
      </div>
    </div>
  );
}
