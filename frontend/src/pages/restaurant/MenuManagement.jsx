import { useEffect, useState, useRef } from "react";
import useTitle from "../../hooks/useTitle.js";
import {
  Plus, Pencil, Trash2, Check, X, ToggleLeft, ToggleRight,
  UtensilsCrossed, AlertTriangle, Package, AlertCircle,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight,
} from "lucide-react";
import rApi from "../../api/restaurantClient.js";
import ImageUpload from "../../components/ImageUpload.jsx";
import { getImageUrl } from "../../utils/imageUrl.js";

const inputCls =
  "w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm transition bg-white";
const textareaCls = `${inputCls} resize-none`;

// ── Ürün Modal ────────────────────────────────────────────────────────────────

function ProductModal({ open, onClose, onSave, initialData, categoryId }) {
  const [form, setForm] = useState({
    name: "", description: "", price: "", calories: "", prepTime: "", imageUrl: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setForm({
        name: initialData?.name || "",
        description: initialData?.description || "",
        price: initialData?.price ? String(initialData.price) : "",
        calories: initialData?.calories ? String(initialData.calories) : "",
        prepTime: initialData?.prepTime ? String(initialData.prepTime) : "",
        imageUrl: initialData?.imageUrl || "",
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        categoryId,
        name: form.name,
        description: form.description || undefined,
        price: parseFloat(form.price),
        calories: form.calories ? parseInt(form.calories) : undefined,
        prepTime: form.prepTime ? parseInt(form.prepTime) : undefined,
        imageUrl: form.imageUrl || null,
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Kayıt başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="font-bold text-lg text-gray-900">
            {initialData ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Ürün Adı <span className="text-red-500">*</span></label>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Örn: Classic Burger" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Açıklama</label>
            <textarea className={textareaCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Malzemeler, pişirme yöntemi..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Fiyat (₺) <span className="text-red-500">*</span></label>
              <input className={inputCls} type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="45.00" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Kalori</label>
              <input className={inputCls} type="number" min="0" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} placeholder="450 kcal" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Hazırlanma Süresi (dk)</label>
            <input className={inputCls} type="number" min="0" value={form.prepTime} onChange={(e) => setForm({ ...form, prepTime: e.target.value })} placeholder="Örn: 15" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ürün Fotoğrafı</label>
            <div className="flex items-center gap-3">
              <ImageUpload
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url || "" })}
                shape="square"
                size="md"
              />
              <p className="text-xs text-gray-400 leading-relaxed">
                Fotoğraf eklemek için kutucuğa tıklayın.<br />
                Kameradan çekebilir veya galeriden seçebilirsiniz.
              </p>
            </div>
          </div>

          {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50">
              İptal
            </button>
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl text-sm font-semibold transition disabled:opacity-60">
              {loading ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Onay Modal (Kategori veya Ürün silme) ─────────────────────────────────────

function ConfirmModal({ open, onClose, onConfirm, title, message, danger }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full">
        <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={22} className="text-red-600" />
        </div>
        <h3 className="font-bold text-gray-900 text-center mb-2">{title}</h3>
        <p className="text-gray-500 text-sm text-center mb-4">{message}</p>
        {danger && (
          <p className="text-red-600 text-sm text-center mb-4 font-medium">{danger}</p>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50">
            İptal
          </button>
          <button onClick={onConfirm} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-sm font-semibold transition">
            Evet, Sil
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Ana Sayfa ──────────────────────────────────────────────────────────────────

export default function MenuManagement() {
  useTitle("Menü Yönetimi");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCatId, setSelectedCatId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState("");
  const editInputRef = useRef(null);
  const longPressTimer = useRef(null);
  const longPressFired = useRef(false);

  const startLongPress = (cat) => {
    longPressFired.current = false;
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      setDeleteCatModal(cat);
    }, 600);
  };
  const cancelLongPress = () => clearTimeout(longPressTimer.current);

  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  const [productModal, setProductModal] = useState(null);
  const [deleteCatModal, setDeleteCatModal] = useState(null);
  const [deleteProductModal, setDeleteProductModal] = useState(null);

  const loadData = (keepSelection = true) => {
    rApi.get("/restaurant/categories").then((r) => {
      setCategories(r.data);
      if (!keepSelection || !selectedCatId) {
        if (r.data.length > 0) setSelectedCatId(r.data[0].id);
      }
    }).catch(() => {
      setErrorMsg("Kategoriler yüklenemedi");
    }).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(false); }, []);

  useEffect(() => {
    if (editingCatId && editInputRef.current) editInputRef.current.focus();
  }, [editingCatId]);

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 4000);
  };

  const selectedCat = categories.find((c) => c.id === selectedCatId);

  // ── Kategori işlemleri ──────────────────────────────────────────────────────

  const addCategory = async () => {
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      const { data } = await rApi.post("/restaurant/categories", { name: newCatName.trim() });
      setNewCatName("");
      setSelectedCatId(data.id);
      loadData(true);
    } catch (err) {
      showError(err.response?.data?.error || "Kategori eklenemedi");
    } finally {
      setAddingCat(false);
    }
  };

  const saveCategory = async (id) => {
    if (!editingCatName.trim()) { setEditingCatId(null); return; }
    try {
      await rApi.put(`/restaurant/categories/${id}`, { name: editingCatName.trim() });
      loadData(true);
    } catch (err) {
      showError(err.response?.data?.error || "Kategori güncellenemedi");
    }
    setEditingCatId(null);
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCatModal) return;
    try {
      await rApi.delete(`/restaurant/categories/${deleteCatModal.id}`);
      if (selectedCatId === deleteCatModal.id) setSelectedCatId(null);
      loadData(false);
    } catch (err) {
      showError(err.response?.data?.error || "Kategori silinemedi");
    }
    setDeleteCatModal(null);
  };

  // ── Ürün işlemleri ──────────────────────────────────────────────────────────

  const addProduct = (payload) => rApi.post("/restaurant/products", payload).then(() => loadData(true));

  const editProduct = (id, payload) => rApi.put(`/restaurant/products/${id}`, payload).then(() => loadData(true));

  const confirmDeleteProduct = async () => {
    if (!deleteProductModal) return;
    try {
      await rApi.delete(`/restaurant/products/${deleteProductModal.id}`);
      loadData(true);
    } catch (err) {
      showError(err.response?.data?.error || "Ürün silinemedi");
    }
    setDeleteProductModal(null);
  };

  const toggleProduct = async (id) => {
    try {
      await rApi.patch(`/restaurant/products/${id}/toggle`);
      loadData(true);
    } catch (err) {
      showError(err.response?.data?.error || "Durum değiştirilemedi");
    }
  };

  const moveCategory = async (id, direction) => {
    const idx = categories.findIndex((c) => c.id === id);
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === categories.length - 1) return;

    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    const reordered = [...categories];
    [reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]];
    const withOrder = reordered.map((c, i) => ({ ...c, sortOrder: i }));

    setCategories(withOrder);

    try {
      await rApi.patch("/restaurant/categories/reorder", {
        items: withOrder.map((c) => ({ id: c.id, sortOrder: c.sortOrder })),
      });
    } catch (err) {
      showError(err.response?.data?.error || "Sıralama kaydedilemedi");
      loadData(true);
    }
  };

  const moveProduct = async (id, direction) => {
    const products = selectedCat?.products;
    if (!products) return;
    const idx = products.findIndex((p) => p.id === id);
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === products.length - 1) return;

    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    const reordered = [...products];
    [reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]];
    const withOrder = reordered.map((p, i) => ({ ...p, sortOrder: i }));

    // Önce UI'ı güncelle (optimistic)
    setCategories((prev) =>
      prev.map((c) => c.id === selectedCatId ? { ...c, products: withOrder } : c)
    );

    try {
      await rApi.patch("/restaurant/products/reorder", {
        items: withOrder.map((p) => ({ id: p.id, sortOrder: p.sortOrder })),
      });
    } catch (err) {
      showError(err.response?.data?.error || "Sıralama kaydedilemedi");
      loadData(true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 bg-white border-b border-orange-100 flex-shrink-0">
        <h1 className="text-xl font-bold text-gray-900">Menü Yönetimi</h1>
        <p className="text-gray-400 text-xs mt-0.5">Kategorilerinizi ve ürünlerinizi yönetin</p>
      </div>

      {/* Hata bildirimi */}
      {errorMsg && (
        <div className="mx-4 mt-3 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
          <AlertCircle size={16} className="flex-shrink-0" />
          {errorMsg}
          <button onClick={() => setErrorMsg("")} className="ml-auto text-red-400 hover:text-red-600"><X size={14} /></button>
        </div>
      )}

      {/* ── Mobil: Kategori Sekmeleri (header altında sticky) ──── */}
      <div className="lg:hidden sticky top-0 z-10 bg-white border-b border-orange-100 px-3 py-2 flex-shrink-0">
        <div className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          {categories.map((cat, catIdx) => (
            <div
              key={cat.id}
              className={`flex-shrink-0 flex items-center rounded-xl overflow-hidden transition select-none ${
                selectedCatId === cat.id
                  ? "bg-orange-500 text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              <button
                onClick={(e) => { e.stopPropagation(); moveCategory(cat.id, "up"); }}
                disabled={catIdx === 0}
                className="px-1.5 py-2 disabled:opacity-20 disabled:cursor-not-allowed hover:bg-black/10 transition"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                onClick={() => { if (!longPressFired.current) setSelectedCatId(cat.id); }}
                onTouchStart={() => startLongPress(cat)}
                onTouchEnd={cancelLongPress}
                onTouchMove={cancelLongPress}
                onContextMenu={(e) => e.preventDefault()}
                className="px-3 py-2 text-sm font-medium"
              >
                {cat.name}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); moveCategory(cat.id, "down"); }}
                disabled={catIdx === categories.length - 1}
                className="px-1.5 py-2 disabled:opacity-20 disabled:cursor-not-allowed hover:bg-black/10 transition"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          ))}
          <button
            onClick={() => {
              const name = window.prompt("Kategori adı:");
              if (name?.trim()) {
                rApi.post("/restaurant/categories", { name: name.trim() })
                  .then(({ data }) => { setSelectedCatId(data.id); loadData(true); })
                  .catch(() => showError("Kategori eklenemedi"));
              }
            }}
            className="flex-shrink-0 w-9 h-9 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">

        {/* ── Sol: Kategoriler (masaüstü) ─────────────────────────── */}
        <aside className="w-64 flex-shrink-0 bg-white border-r border-orange-100 flex flex-col hidden lg:flex">
          <div className="p-4 border-b border-orange-50">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Kategoriler</p>
            <div className="flex gap-2">
              <input
                className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-300 focus:border-orange-400 outline-none"
                placeholder="Yeni kategori..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addCategory()}
              />
              <button
                onClick={addCategory}
                disabled={addingCat || !newCatName.trim()}
                className="p-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-2">
            {categories.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Package size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-400">Henüz kategori yok</p>
              </div>
            ) : (
              categories.map((cat, catIdx) => (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`mx-2 mb-0.5 rounded-xl cursor-pointer group transition-colors ${
                    selectedCatId === cat.id
                      ? "bg-orange-50 border border-orange-200"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  {editingCatId === cat.id ? (
                    <div className="flex items-center gap-1.5 px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        ref={editInputRef}
                        className="flex-1 px-2 py-1 border border-orange-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-orange-400"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveCategory(cat.id);
                          if (e.key === "Escape") setEditingCatId(null);
                        }}
                      />
                      <button onClick={() => saveCategory(cat.id)} className="p-1 text-green-600 hover:bg-green-50 rounded-lg"><Check size={14} /></button>
                      <button onClick={() => setEditingCatId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg"><X size={14} /></button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-2 py-2">
                      {/* Sıralama okları */}
                      <div className="flex flex-col flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => moveCategory(cat.id, "up")}
                          disabled={catIdx === 0}
                          className="p-0.5 text-gray-300 hover:text-orange-500 disabled:opacity-20 disabled:cursor-not-allowed rounded transition"
                        >
                          <ChevronUp size={13} />
                        </button>
                        <button
                          onClick={() => moveCategory(cat.id, "down")}
                          disabled={catIdx === categories.length - 1}
                          className="p-0.5 text-gray-300 hover:text-orange-500 disabled:opacity-20 disabled:cursor-not-allowed rounded transition"
                        >
                          <ChevronDown size={13} />
                        </button>
                      </div>
                      <span className={`flex-1 text-sm font-medium truncate ${selectedCatId === cat.id ? "text-orange-700" : "text-gray-700"}`}>
                        {cat.name}
                      </span>
                      <span className="text-xs text-gray-400 flex-shrink-0">{cat.products?.length || 0}</span>
                      <div className="hidden group-hover:flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }}
                          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={() => setDeleteCatModal(cat)}
                          className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* ── Sağ: Ürünler ──────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto">
          {!selectedCat ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <UtensilsCrossed size={48} className="text-orange-200 mb-4" />
              <p className="text-gray-500 font-medium">Bir kategori seçin</p>
              <p className="text-gray-400 text-sm mt-1">Soldaki listeden kategori seçerek ürünleri görüntüleyin</p>
            </div>
          ) : (
            <div className="p-4 sm:p-6">
              {/* Başlık */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-gray-900 text-lg">{selectedCat.name}</h2>
                  <p className="text-xs text-gray-400">{selectedCat.products?.length || 0} ürün</p>
                </div>
                <button
                  onClick={() => setProductModal({ mode: "add" })}
                  className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold transition shadow-sm shadow-orange-200"
                >
                  <Plus size={16} />
                  <span className="hidden sm:inline">Ürün Ekle</span>
                  <span className="sm:hidden">Ekle</span>
                </button>
              </div>

              {/* Ürün listesi */}
              {!selectedCat.products?.length ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Package size={40} className="text-gray-200 mb-3" />
                  <p className="text-gray-400 font-medium">Henüz ürün yok</p>
                  <p className="text-gray-300 text-sm mt-1">Yukarıdaki butona tıklayarak ürün ekleyin</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedCat.products.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`bg-white rounded-2xl border p-4 transition ${
                        p.isAvailable ? "border-gray-100" : "border-gray-100 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Sıralama okları */}
                        <div className="flex flex-col flex-shrink-0 mt-0.5">
                          <button
                            onClick={() => moveProduct(p.id, "up")}
                            disabled={idx === 0}
                            className="p-1 text-gray-300 hover:text-orange-500 disabled:opacity-20 disabled:cursor-not-allowed rounded-lg transition"
                          >
                            <ChevronUp size={15} />
                          </button>
                          <button
                            onClick={() => moveProduct(p.id, "down")}
                            disabled={idx === selectedCat.products.length - 1}
                            className="p-1 text-gray-300 hover:text-orange-500 disabled:opacity-20 disabled:cursor-not-allowed rounded-lg transition"
                          >
                            <ChevronDown size={15} />
                          </button>
                        </div>

                        {/* Aktif/Pasif toggle */}
                        <button
                          onClick={() => toggleProduct(p.id)}
                          className={`mt-0.5 flex-shrink-0 transition-colors ${p.isAvailable ? "text-orange-500" : "text-gray-300"}`}
                        >
                          {p.isAvailable ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                        </button>

                        {/* Ürün fotoğrafı */}
                        {p.imageUrl && (
                          <img
                            src={getImageUrl(p.imageUrl)}
                            alt={p.name}
                            className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                          />
                        )}

                        {/* Bilgiler */}
                        <div className="flex-1 min-w-0 flex flex-col">
                          <div>
                            <p className={`font-semibold text-sm ${p.isAvailable ? "text-gray-900" : "text-gray-400"}`}>{p.name}</p>
                            {p.description && (
                              <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{p.description}</p>
                            )}
                            {p.calories && (
                              <p className="text-xs text-gray-300 mt-0.5">{p.calories} kcal</p>
                            )}
                          </div>
                          <div className="flex items-end justify-between mt-2">
                            {!p.isAvailable ? (
                              <span className="text-xs text-gray-400">Pasif</span>
                            ) : <span />}
                            <p className="font-bold text-orange-600 text-base">
                              ₺{parseFloat(p.price).toFixed(2)}
                            </p>
                          </div>
                        </div>

                        {/* Düzenle / Sil */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => setProductModal({ mode: "edit", product: p })}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteProductModal(p)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ── Modaller ── */}
      <ProductModal
        open={!!productModal}
        onClose={() => setProductModal(null)}
        categoryId={selectedCatId}
        initialData={productModal?.mode === "edit" ? productModal.product : null}
        onSave={
          productModal?.mode === "edit"
            ? (payload) => editProduct(productModal.product.id, payload)
            : addProduct
        }
      />

      <ConfirmModal
        open={!!deleteCatModal}
        onClose={() => setDeleteCatModal(null)}
        onConfirm={confirmDeleteCategory}
        title="Kategoriyi Sil"
        message={`"${deleteCatModal?.name}" kategorisi silinecek.`}
        danger={deleteCatModal?.products?.length > 0
          ? `İçindeki ${deleteCatModal.products.length} ürün de kalıcı olarak silinecek!`
          : null}
      />

      <ConfirmModal
        open={!!deleteProductModal}
        onClose={() => setDeleteProductModal(null)}
        onConfirm={confirmDeleteProduct}
        title="Ürünü Sil"
        message={`"${deleteProductModal?.name}" ürünü kalıcı olarak silinecek.`}
      />
    </div>
  );
}
