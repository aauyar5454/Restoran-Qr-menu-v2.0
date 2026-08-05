import { useEffect, useState, useRef } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useParams } from "react-router-dom";
import { Flame, Clock } from "lucide-react";
import api from "../../api/client.js";
import { getImageUrl } from "../../utils/imageUrl.js";

const DEFAULT_THEME = {
  bgColor: "#ffffff",
  fontFamily: "system",
  categoryBgColor: "#f3f4f6",
  categoryTextColor: "#374151",
  activeCategoryColor: "#f97316",
  cardBgColor: "#ffffff",
  cardBorderColor: "#e5e7eb",
  cardBorderRadius: "12",
  productNameColor: "#111827",
  descriptionColor: "#6b7280",
  priceColor: "#f97316",
  campaignBgColor: "#fff7ed",
  campaignBorderColor: "#fed7aa",
};

function getFontFamily(fontFamily) {
  if (fontFamily === "serif") return "Georgia, 'Times New Roman', serif";
  if (fontFamily === "mono") return "'Courier New', Courier, monospace";
  return "system-ui, -apple-system, sans-serif";
}

export default function MenuPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  useEffect(() => {
    if (data?.name) document.title = data.name;
  }, [data?.name]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCat, setActiveCat] = useState(null);
  const [imgRatios, setImgRatios] = useState({});
  const catBarRef = useRef(null);

  const handleImgLoad = (id, e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (naturalHeight === 0) return;
    setImgRatios((prev) => ({ ...prev, [id]: naturalWidth / naturalHeight }));
  };

  useEffect(() => {
    api.get(`/menu/${slug}`)
      .then((r) => {
        setData(r.data);
        if (r.data.categories?.length) setActiveCat(r.data.categories[0].id);
      })
      .catch((err) => {
        if (err.response?.status === 403) setError("suspended");
        else setError("notfound");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin w-12 h-12 border-4 border-orange-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error === "suspended") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-orange-50 p-6 text-center">
        <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mb-5">
          <span className="text-3xl">🚫</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Geçici Olarak Kapalı</h1>
        <p className="text-gray-500">Bu işletmenin menüsü şu an erişime kapalıdır.</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="text-5xl mb-4">🍽️</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Menü Bulunamadı</h1>
        <p className="text-gray-500">Bu QR koduna ait bir menü bulunamadı.</p>
      </div>
    );
  }

  const t = { ...DEFAULT_THEME, ...data.themeSettings };
  const fontFamily = getFontFamily(t.fontFamily);
  const radius = `${t.cardBorderRadius || 12}px`;
  const activeCatData = data.categories?.find((c) => c.id === activeCat);

  const scrollCatIntoView = (id) => {
    setActiveCat(id);
    const bar = catBarRef.current;
    if (!bar) return;
    const btn = bar.querySelector(`[data-catid="${id}"]`);
    if (btn) btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: t.bgColor,
        fontFamily,
      }}
    >
      {/* Ortalanmış wrapper */}
      <div className="max-w-[720px] mx-auto min-h-screen flex flex-col">

        {/* ── Restoran Başlığı ─────────────────────────────────── */}
        <header className="px-4 pt-5 pb-4">
          <div className="flex items-center gap-4">
            {data.logoUrl ? (
              <img src={getImageUrl(data.logoUrl)} alt={data.name} className="w-14 h-14 rounded-2xl object-cover flex-shrink-0 shadow-sm" />
            ) : (
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-white font-black text-xl shadow-sm"
                style={{ backgroundColor: t.activeCategoryColor }}
              >
                {data.name?.[0]?.toUpperCase()}
              </div>
            )}
            <h1 className="font-black text-3xl leading-tight" style={{ color: t.productNameColor }}>{data.name}</h1>
          </div>
        </header>

        {/* ── Kampanyalar ──────────────────────────────────────── */}
        {data.campaignMenus?.length > 0 && (
          <div className="px-4 mb-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Flame size={14} style={{ color: t.priceColor }} />
              <p className="text-xs font-bold" style={{ color: t.priceColor }}>FIRSAT MENÜLER</p>
            </div>
            <div className="space-y-2">
              {data.campaignMenus.map((camp) => (
                <div
                  key={camp.id}
                  className="p-3 rounded-2xl border"
                  style={{ backgroundColor: t.campaignBgColor, borderColor: t.campaignBorderColor }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="font-bold text-sm" style={{ color: t.productNameColor }}>{camp.name}</p>
                      <p className="text-xs mt-1" style={{ color: t.descriptionColor }}>
                        {camp.items.map((i) => `${i.quantity}x ${i.product?.name || ""}`).join(" + ")}
                      </p>
                    </div>
                    <p className="font-black text-lg flex-shrink-0" style={{ color: t.priceColor }}>
                      ₺{parseFloat(camp.campaignPrice).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Kategori Sekmeleri (sticky) ──────────────────────── */}
        {data.categories?.length > 0 && (
          <div
            className="sticky top-0 z-10 px-4 py-2 border-b"
            style={{ backgroundColor: t.bgColor, borderColor: t.cardBorderColor }}
          >
            <div
              ref={catBarRef}
              className="flex gap-2 overflow-x-auto"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  data-catid={cat.id}
                  onClick={() => scrollCatIntoView(cat.id)}
                  className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                  style={{
                    backgroundColor: activeCat === cat.id ? t.activeCategoryColor : t.categoryBgColor,
                    color: activeCat === cat.id ? "#fff" : t.categoryTextColor,
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Ürünler ─────────────────────────────────────────── */}
        <div className="flex-1 px-4 py-4">
          {!activeCatData || activeCatData.products?.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-3xl mb-2">🍽️</p>
              <p className="text-sm" style={{ color: t.descriptionColor }}>Bu kategoride henüz ürün yok</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeCatData.products.map((product) => (
                <div
                  key={product.id}
                  className="border overflow-hidden"
                  style={{
                    backgroundColor: t.cardBgColor,
                    borderColor: t.cardBorderColor,
                    borderRadius: radius,
                  }}
                >
                  <div className="flex min-h-[7rem]">
                    {/* Sol: Fotoğraf - her zaman aynı boyut */}
                    <div
                      className="w-28 flex-shrink-0 p-1.5"
                      style={{ backgroundColor: t.cardBgColor }}
                    >
                      {product.imageUrl ? (() => {
                        const ratio = imgRatios[product.id];
                        const isSquarish = !ratio || (ratio > 0.75 && ratio < 1.33);
                        return (
                          <div
                            className="relative w-full aspect-square overflow-hidden"
                            style={{ borderRadius: radius, backgroundColor: isSquarish ? "transparent" : "#ffffff" }}
                          >
                            <img
                              src={getImageUrl(product.imageUrl)}
                              alt={product.name}
                              onLoad={(e) => handleImgLoad(product.id, e)}
                              className={`relative w-full h-full z-10 ${isSquarish ? "object-cover" : "object-contain"}`}
                            />
                          </div>
                        );
                      })() : (
                        <div
                          className="w-full aspect-square"
                          style={{ borderRadius: radius, backgroundColor: t.cardBgColor }}
                        />
                      )}
                    </div>

                    {/* Sağ: İçerik */}
                    <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                      <div className="min-w-0">
                        <p className="font-bold text-sm leading-tight" style={{ color: t.productNameColor }}>
                          {product.name}
                        </p>
                        {product.description && (
                          <p className="text-xs mt-1 leading-relaxed" style={{ color: t.descriptionColor }}>
                            {product.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-end justify-between mt-2">
                        {product.calories ? (
                          <p className="text-xs" style={{ color: t.descriptionColor }}>
                            {product.calories} kcal
                          </p>
                        ) : <span />}
                        {product.prepTime ? (
                          <div className="flex items-center gap-0.5" style={{ color: t.descriptionColor }}>
                            <Clock size={11} />
                            <span className="text-xs">{product.prepTime} dk</span>
                          </div>
                        ) : <span />}
                        <p className="font-black text-lg" style={{ color: t.priceColor }}>
                          ₺{parseFloat(product.price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-5 text-center border-t" style={{ borderColor: t.cardBorderColor }}>
          <p className="text-xs" style={{ color: t.descriptionColor }}>
            Bizi tercih ettiğiniz için teşekkür ederiz!
          </p>
        </div>
      </div>
    </div>
  );
}
