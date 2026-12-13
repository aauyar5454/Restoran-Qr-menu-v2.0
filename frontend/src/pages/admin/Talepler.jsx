import { useEffect, useState, useCallback } from "react";
import useTitle from "../../hooks/useTitle.js";
import { Search, X, Trash2, MessageSquareText, Store, Clock } from "lucide-react";
import api from "../../api/client.js";

const STATUS = {
  BEKLEMEDE: { label: "Beklemede", className: "bg-amber-100 text-amber-700" },
  INCELENIYOR: { label: "İnceleniyor", className: "bg-blue-100 text-blue-700" },
  COZULDU: { label: "Çözüldü", className: "bg-green-100 text-green-700" },
  REDDEDILDI: { label: "Reddedildi", className: "bg-red-100 text-red-700" },
};

function formatDate(d) {
  return new Date(d).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
}

// ── Yanıtla Modal ──────────────────────────────────────────────────────────────

function RespondModal({ talep, onClose, onSave, onDelete }) {
  const [status, setStatus] = useState("BEKLEMEDE");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (talep) {
      setStatus(talep.status);
      setReply(talep.reply || "");
      setError("");
    }
  }, [talep]);

  if (!talep) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onSave(talep.id, { status, reply });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Güncellenemedi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="font-bold text-lg text-gray-900">Talebi Yanıtla</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400"><X size={18} /></button>
        </div>

        <div className="px-6 pt-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Store size={12} />{talep.restaurantName}
            <span className="text-gray-300">·</span>
            <Clock size={12} />{formatDate(talep.createdAt)}
          </div>
          <h3 className="font-bold text-gray-900">{talep.subject}</h3>
          <p className="text-sm text-gray-600 whitespace-pre-wrap bg-gray-50 border border-gray-100 rounded-xl p-3 mt-2">{talep.description}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 pt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Durum</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white"
            >
              {Object.entries(STATUS).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Yanıt
              {(status === "COZULDU" || status === "REDDEDILDI") && <span className="text-red-500"> * (bu durum için zorunlu)</span>}
            </label>
            <textarea
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm resize-none"
              rows={4}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Restorana iletilecek yanıt..."
              maxLength={2000}
            />
          </div>
          {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => onDelete(talep.id)}
              className="p-3 border border-gray-200 rounded-2xl text-gray-400 hover:text-red-600 hover:bg-red-50 hover:border-red-100 transition"
              title="Talebi sil"
            >
              <Trash2 size={16} />
            </button>
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-sm font-semibold transition disabled:opacity-60">
              {loading ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Ana Sayfa ──────────────────────────────────────────────────────────────────

export default function Talepler() {
  useTitle("Talepler");
  const [talepler, setTalepler] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);

  const fetchAll = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (status) params.status = status;
    api.get("/admin/talepler", { params })
      .then((r) => setTalepler(r.data))
      .finally(() => setLoading(false));
  }, [search, status]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const respondTalep = async (id, payload) => {
    await api.patch(`/admin/talepler/${id}`, payload);
    fetchAll();
  };

  const deleteTalep = async (id) => {
    if (!confirm("Bu talebi silmek istediğinize emin misiniz?")) return;
    await api.delete(`/admin/talepler/${id}`);
    setSelected(null);
    fetchAll();
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Talepler</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-0.5">{talepler.length} talep</p>
        </div>
      </div>

      {/* Filtreler */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-5">
        <div className="relative mb-3">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Restoran veya konu ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full sm:w-56 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-700 bg-white"
        >
          <option value="">Tüm Durumlar</option>
          {Object.entries(STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {/* Liste */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : talepler.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <MessageSquareText size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Henüz talep yok</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {talepler.map((t) => {
              const s = STATUS[t.status] || STATUS.BEKLEMEDE;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelected(t)}
                  className="flex items-center gap-3 p-4 hover:bg-blue-50 cursor-pointer transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 flex-shrink-0">
                    <Store size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 truncate text-sm">{t.subject}</span>
                      <span className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${s.className}`}>{s.label}</span>
                    </div>
                    <div className="text-xs text-gray-500 truncate">{t.restaurantName}</div>
                    <div className="text-xs text-gray-400 truncate mt-0.5">{t.description}</div>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(t.createdAt)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RespondModal
        talep={selected}
        onClose={() => setSelected(null)}
        onSave={respondTalep}
        onDelete={deleteTalep}
      />
    </div>
  );
}
