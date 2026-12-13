import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { Plus, X, MessageSquareText, Clock } from "lucide-react";
import rApi from "../../api/restaurantClient.js";

const STATUS = {
  BEKLEMEDE: { label: "Beklemede", className: "bg-amber-100 text-amber-700" },
  INCELENIYOR: { label: "İnceleniyor", className: "bg-blue-100 text-blue-700" },
  COZULDU: { label: "Çözüldü", className: "bg-green-100 text-green-700" },
  REDDEDILDI: { label: "Reddedildi", className: "bg-red-100 text-red-700" },
};

function formatDate(d) {
  return new Date(d).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
}

// ── Yeni Talep Modal ───────────────────────────────────────────────────────────

function TalepModal({ open, onClose, onSave }) {
  const [form, setForm] = useState({ subject: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm({ subject: "", description: "" });
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Talep gönderilemedi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="font-bold text-lg text-gray-900">Yeni Talep</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Konu <span className="text-red-500">*</span></label>
            <input
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Örn: Logo güncellenmiyor"
              maxLength={150}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Açıklama <span className="text-red-500">*</span></label>
            <textarea
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm resize-none"
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Talebinizi detaylı şekilde açıklayın..."
              maxLength={2000}
              required
            />
          </div>
          {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl text-sm font-semibold transition disabled:opacity-60">
              {loading ? "Gönderiliyor..." : "Gönder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Ana Sayfa ──────────────────────────────────────────────────────────────────

export default function Talepler() {
  useTitle("Taleplerim");
  const [talepler, setTalepler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchAll = () => {
    rApi.get("/restaurant/talepler")
      .then((r) => setTalepler(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const createTalep = async (payload) => {
    await rApi.post("/restaurant/talepler", payload);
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
          <h1 className="text-xl font-bold text-gray-900">Taleplerim</h1>
          <p className="text-gray-400 text-xs mt-0.5">Yönetime destek talebi oluşturun ve takip edin</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold transition shadow-sm shadow-orange-200"
        >
          <Plus size={16} />
          <span>Yeni Talep</span>
        </button>
      </div>

      {talepler.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageSquareText size={28} className="text-orange-300" />
          </div>
          <p className="font-medium text-gray-500">Henüz talep oluşturmadınız</p>
          <p className="text-sm text-gray-400 mt-1">Bir sorununuz mu var? Yeni talep oluşturun</p>
        </div>
      ) : (
        <div className="space-y-4">
          {talepler.map((t) => {
            const status = STATUS[t.status] || STATUS.BEKLEMEDE;
            return (
              <div key={t.id} className="bg-white rounded-2xl border border-gray-100 p-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="font-bold text-gray-900">{t.subject}</h3>
                  <span className={`flex-shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </div>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{t.description}</p>
                <div className="flex items-center gap-1 text-xs text-gray-400 mt-3">
                  <Clock size={11} />
                  {formatDate(t.createdAt)}
                </div>

                {t.reply && (
                  <div className="mt-3 bg-gray-50 border border-gray-100 rounded-xl p-3">
                    <p className="text-xs font-semibold text-gray-500 mb-1">Yönetim Yanıtı</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{t.reply}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <TalepModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={createTalep} />
    </div>
  );
}
