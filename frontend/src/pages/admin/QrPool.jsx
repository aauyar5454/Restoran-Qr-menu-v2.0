import { useEffect, useState, useCallback } from "react";
import useTitle from "../../hooks/useTitle.js";
import { QrCode, Plus, Ban, Package, CheckCircle, XCircle, ChevronLeft, ChevronRight, Download } from "lucide-react";
import api from "../../api/client.js";

const BASE_API = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

async function downloadQr(shortCode) {
  const qrUrl = `${BASE_API}/q/${shortCode}`;
  const imgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&format=png&data=${encodeURIComponent(qrUrl)}`;
  try {
    const res = await fetch(imgUrl);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = `qr-${shortCode}.png`;
    a.click();
    URL.revokeObjectURL(objectUrl);
  } catch {
    alert("QR indirme başarısız");
  }
}

const STATUS_LABEL = { AVAILABLE: "Boşta", ASSIGNED: "Kullanımda", CANCELLED: "İptal" };
const STATUS_COLOR = {
  AVAILABLE: "bg-green-100 text-green-700",
  ASSIGNED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-gray-100 text-gray-400",
};

export default function QrPool() {
  useTitle("QR Havuzu");
  const [codes, setCodes] = useState([]);
  const [stats, setStats] = useState({ AVAILABLE: 0, ASSIGNED: 0, CANCELLED: 0 });
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [genCount, setGenCount] = useState(10);
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState(null);

  const fetch = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 30 };
    if (statusFilter) params.status = statusFilter;
    api.get("/admin/qr-pool", { params })
      .then((r) => { setCodes(r.data.codes); setStats(r.data.stats); setTotal(r.data.total); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleGenerate = async () => {
    if (genCount < 1 || genCount > 500) return alert("1-500 arası girin");
    setGenLoading(true); setGenResult(null);
    try {
      const { data } = await api.post("/admin/qr-pool/generate", { count: genCount });
      setGenResult(data); fetch();
    } catch (e) { alert(e.response?.data?.error || "Hata"); }
    finally { setGenLoading(false); }
  };

  const handleCancel = async (id) => {
    if (!confirm("Bu QR kodu iptal etmek istediğinize emin misiniz?")) return;
    await api.patch(`/admin/qr-pool/${id}/cancel`); fetch();
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">QR Havuzu</h1>
        <p className="text-gray-500 text-xs sm:text-sm mt-0.5">Fiziksel QR kodların üretimi ve stok yönetimi</p>
      </div>

      {/* İstatistik kartları */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Toplam", value: stats.AVAILABLE + stats.ASSIGNED + stats.CANCELLED, icon: QrCode, color: "bg-gray-500" },
          { label: "Boşta (Stok)", value: stats.AVAILABLE, icon: Package, color: "bg-green-500" },
          { label: "Kullanımda", value: stats.ASSIGNED, icon: CheckCircle, color: "bg-blue-500" },
          { label: "İptal / Zayi", value: stats.CANCELLED, icon: XCircle, color: "bg-red-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
              <Icon size={17} className="text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-500 leading-tight">{label}</p>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Üretim Paneli ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 lg:p-6 h-fit">
          <div className="flex items-center gap-2 mb-3">
            <Plus size={17} className="text-blue-500" />
            <h2 className="font-semibold text-gray-900">Toplu QR Üret</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">Matbaada bastırmak için boş QR kodları üretin.</p>

          <label className="block text-sm font-medium text-gray-700 mb-1.5">Üretilecek Adet</label>
          <input
            type="number" min="1" max="500"
            value={genCount}
            onChange={(e) => setGenCount(Number(e.target.value))}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none mb-3"
          />
          <button
            onClick={handleGenerate} disabled={genLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium text-sm transition disabled:opacity-60"
          >
            {genLoading ? "Üretiliyor..." : `${genCount} Adet QR Üret`}
          </button>

          {genResult && (
            <div className="mt-3 bg-green-50 border border-green-200 rounded-xl p-3">
              <p className="text-green-700 text-sm font-medium text-center">✓ {genResult.created} kod oluşturuldu</p>
              <div className="mt-2 max-h-28 overflow-y-auto space-y-0.5">
                {genResult.codes.slice(0, 6).map((c) => (
                  <div key={c.id} className="text-xs font-mono text-center text-green-600 tracking-widest">{c.shortCode}</div>
                ))}
                {genResult.codes.length > 6 && (
                  <p className="text-xs text-green-500 text-center">+{genResult.codes.length - 6} daha...</p>
                )}
              </div>
            </div>
          )}

          {stats.AVAILABLE < 10 && (
            <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-amber-700 text-xs font-medium text-center">
                ⚠ Stokta yalnızca {stats.AVAILABLE} kod kaldı!
              </p>
            </div>
          )}
        </div>

        {/* ── Kod Listesi ── */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Filtre butonları */}
          <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 flex-wrap">
            <span className="text-sm font-semibold text-gray-900 mr-1">Listele:</span>
            {["", "AVAILABLE", "ASSIGNED", "CANCELLED"].map((s) => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === s ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {s === "" ? "Tümü" : STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full" />
            </div>
          ) : codes.length === 0 ? (
            <div className="text-center py-14 text-gray-400 text-sm">Kod bulunamadı</div>
          ) : (
            <>
              {/* ── Masaüstü: tablo ── */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                      <th className="text-left px-4 py-3 font-medium">Kod</th>
                      <th className="text-left px-4 py-3 font-medium">Durum</th>
                      <th className="text-left px-4 py-3 font-medium">Atanan Restoran</th>
                      <th className="text-left px-4 py-3 font-medium">Tarih</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((c) => (
                      <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono font-bold tracking-widest text-gray-900">{c.shortCode}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLOR[c.status]}`}>
                            {STATUS_LABEL[c.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{c.restaurant?.name || <span className="text-gray-300">—</span>}</td>
                        <td className="px-4 py-3 text-gray-400 text-xs">{new Date(c.createdAt).toLocaleDateString("tr-TR")}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button onClick={() => downloadQr(c.shortCode)}
                              className="p-1.5 text-gray-300 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition" title="QR İndir">
                              <Download size={13} />
                            </button>
                            {c.status !== "CANCELLED" && (
                              <button onClick={() => handleCancel(c.id)}
                                className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="İptal">
                                <Ban size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* ── Mobil: kart listesi ── */}
              <div className="sm:hidden divide-y divide-gray-100">
                {codes.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold tracking-widest text-gray-900">{c.shortCode}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[c.status]}`}>
                          {STATUS_LABEL[c.status]}
                        </span>
                      </div>
                      {c.restaurant && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">{c.restaurant.name}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => downloadQr(c.shortCode)}
                        className="p-2 text-gray-300 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition">
                        <Download size={15} />
                      </button>
                      {c.status !== "CANCELLED" && (
                        <button onClick={() => handleCancel(c.id)}
                          className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                          <Ban size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                  <span className="text-xs text-gray-500">{total} kod · Sayfa {page}/{pages}</span>
                  <div className="flex gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition">
                      <ChevronLeft size={14} />
                    </button>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}
                      className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
