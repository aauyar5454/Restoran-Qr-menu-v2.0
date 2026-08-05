import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { Plus, Pencil, Trash2, X, Tag, ToggleLeft, ToggleRight, ChevronDown, ChevronUp } from "lucide-react";
import rApi from "../../api/restaurantClient.js";

// ── Ürün Seçici ───────────────────────────────────────────────────────────────

function ProductPicker({ categories, selected, onChange }) {
  const [open, setOpen] = useState(false);

  const allProducts = categories.flatMap((c) =>
    (c.products || []).map((p) => ({ ...p, categoryName: c.name }))
  );

  const toggle = (productId) => {
    if (selected.find((s) => s.productId === productId)) {
      onChange(selected.filter((s) => s.productId !== productId));
    } else {
      onChange([...selected, { productId, quantity: 1 }]);
    }
  };

  const setQty = (productId, qty) => {
    onChange(selected.map((s) => s.productId === productId ? { ...s, quantity: Math.max(1, qty) } : s));
  };

  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-sm font-medium text-gray-700 transition"
      >
        <span>{selected.length > 0 ? `${selected.length} ürün seçildi` : "Ürün seç..."}</span>
        {open ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>

      {open && (
        <div className="max-h-56 overflow-y-auto border-t border-gray-100">
          {allProducts.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Önce menüye ürün ekleyin</p>
          ) : (
            allProducts.map((p) => {
              const sel = selected.find((s) => s.productId === p.id);
              return (
                <div key={p.id} className={`flex items-center gap-3 px-4 py-2.5 border-b border-gray-50 hover:bg-orange-50 transition ${sel ? "bg-orange-50" : ""}`}>
                  <input
                    type="checkbox"
                    checked={!!sel}
                    onChange={() => toggle(p.id)}
                    className="w-4 h-4 accent-orange-500 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                    <p className="text-xs text-gray-400 truncate">{p.categoryName} · ₺{parseFloat(p.price).toFixed(2)}</p>
                  </div>
                  {sel && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button type="button" onClick={() => setQty(p.id, sel.quantity - 1)} className="w-6 h-6 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold flex items-center justify-center">-</button>
                      <span className="text-sm font-semibold text-gray-900 w-5 text-center">{sel.quantity}</span>
                      <button type="button" onClick={() => setQty(p.id, sel.quantity + 1)} className="w-6 h-6 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center">+</button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Seçili özet */}
      {selected.length > 0 && (
        <div className="px-4 py-2.5 border-t border-gray-100 flex flex-wrap gap-1.5">
          {selected.map((s) => {
            const p = allProducts.find((ap) => ap.id === s.productId);
            return (
              <span key={s.productId} className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded-lg font-medium">
                {s.quantity}x {p?.name || "?"}
                <button type="button" onClick={() => toggle(s.productId)} className="ml-0.5 hover:text-red-600"><X size={10} /></button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Kampanya Modal ────────────────────────────────────────────────────────────

function CampaignModal({ open, onClose, onSave, initialData, categories }) {
  const [form, setForm] = useState({ name: "", campaignPrice: "", items: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setForm({
        name: initialData?.name || "",
        campaignPrice: initialData?.campaignPrice ? String(initialData.campaignPrice) : "",
        items: initialData?.items?.map((i) => ({ productId: i.productId, quantity: i.quantity })) || [],
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.items.length === 0) { setError("En az bir ürün seçin"); return; }
    setError("");
    setLoading(true);
    try {
      await onSave({ name: form.name, campaignPrice: parseFloat(form.campaignPrice), items: form.items });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Kayıt başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="font-bold text-lg text-gray-900">{initialData ? "Kampanyayı Düzenle" : "Yeni Kampanya"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Kampanya Adı <span className="text-red-500">*</span></label>
            <input
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Örn: İkili Menü, Aile Paketi..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Kampanya Fiyatı (₺) <span className="text-red-500">*</span></label>
            <input
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm"
              type="number"
              step="0.01"
              min="0"
              value={form.campaignPrice}
              onChange={(e) => setForm({ ...form, campaignPrice: e.target.value })}
              placeholder="120.00"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Kampanya İçeriği <span className="text-red-500">*</span></label>
            <ProductPicker
              categories={categories}
              selected={form.items}
              onChange={(items) => setForm({ ...form, items })}
            />
          </div>
          {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl text-sm font-semibold transition disabled:opacity-60">
              {loading ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Ana Sayfa ──────────────────────────────────────────────────────────────────

export default function CampaignMenu() {
  useTitle("Kampanya Menü");
  const [campaigns, setCampaigns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const fetchAll = async () => {
    const [c, cats] = await Promise.all([
      rApi.get("/restaurant/campaigns"),
      rApi.get("/restaurant/categories"),
    ]);
    setCampaigns(c.data);
    setCategories(cats.data);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const saveCampaign = async (payload) => {
    if (modal?.campaign) {
      await rApi.put(`/restaurant/campaigns/${modal.campaign.id}`, { ...payload, items: payload.items });
    } else {
      await rApi.post("/restaurant/campaigns", payload);
    }
    fetchAll();
  };

  const toggleCampaign = async (c) => {
    await rApi.put(`/restaurant/campaigns/${c.id}`, {
      name: c.name, campaignPrice: c.campaignPrice, isActive: !c.isActive, items: c.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    });
    fetchAll();
  };

  const deleteCampaign = async (id) => {
    if (!confirm("Bu kampanyayı silmek istediğinize emin misiniz?")) return;
    await rApi.delete(`/restaurant/campaigns/${id}`);
    fetchAll();
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Kampanyalar</h1>
          <p className="text-gray-400 text-xs mt-0.5">Fırsat menülerinizi oluşturun</p>
        </div>
        <button
          onClick={() => setModal({})}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold transition shadow-sm shadow-orange-200"
        >
          <Plus size={16} />
          <span>Yeni Kampanya</span>
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Tag size={28} className="text-orange-300" />
          </div>
          <p className="font-medium text-gray-500">Henüz kampanya yok</p>
          <p className="text-sm text-gray-400 mt-1">İlk fırsat menünüzü oluşturun</p>
        </div>
      ) : (
        <div className="space-y-4">
          {campaigns.map((c) => (
            <div key={c.id} className={`bg-white rounded-2xl border p-5 transition ${c.isActive ? "border-orange-100" : "border-gray-100 opacity-70"}`}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-bold text-gray-900">{c.name}</h3>
                  <p className="text-2xl font-black text-orange-600 mt-1">₺{parseFloat(c.campaignPrice).toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => toggleCampaign(c)}
                    className={`transition-colors ${c.isActive ? "text-orange-500" : "text-gray-300"}`}
                    title={c.isActive ? "Pasife al" : "Aktife al"}
                  >
                    {c.isActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                  </button>
                  <button onClick={() => setModal({ campaign: c })} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition"><Pencil size={15} /></button>
                  <button onClick={() => deleteCampaign(c.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"><Trash2 size={15} /></button>
                </div>
              </div>

              {/* Ürün listesi */}
              <div className="flex flex-wrap gap-2">
                {c.items.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-100 text-orange-700 text-xs px-3 py-1.5 rounded-xl font-medium">
                    <span className="bg-orange-500 text-white text-xs font-bold w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0">
                      {item.quantity}
                    </span>
                    {item.product?.name || "Ürün"}
                  </span>
                ))}
              </div>

              {!c.isActive && (
                <p className="text-xs text-gray-400 mt-3 font-medium">● Pasif - Menüde gösterilmiyor</p>
              )}
            </div>
          ))}
        </div>
      )}

      <CampaignModal
        open={!!modal}
        onClose={() => setModal(null)}
        onSave={saveCampaign}
        initialData={modal?.campaign}
        categories={categories}
      />
    </div>
  );
}
