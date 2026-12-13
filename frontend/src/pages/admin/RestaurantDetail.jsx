import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Edit2, Save, X, Power, PowerOff, Trash2,
  QrCode, Lock, LogIn, Calendar, Phone, Mail, MapPin, User
} from "lucide-react";
import api from "../../api/client.js";

function formatDate(d) {
  return new Date(d).toLocaleDateString("tr-TR");
}

function daysLeft(date) {
  return Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
}

export default function RestaurantDetail() {
  useTitle("Restoran Detayı");
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [newSubEnd, setNewSubEnd] = useState("");
  const [newQrCode, setNewQrCode] = useState("");
  const [confirmSubRenew, setConfirmSubRenew] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionLoading, setActionLoading] = useState("");

  const fetch = () => {
    setLoading(true);
    api.get(`/admin/restaurants/${id}`)
      .then((r) => {
        setRestaurant(r.data);
        setEditForm({
          name: r.data.name, ownerName: r.data.ownerName,
          phone: r.data.phone, email: r.data.email,
          fullAddress: r.data.fullAddress || "",
        });
        setNewSubEnd(r.data.subscriptionEnd?.slice(0, 10));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, [id]);

  const doAction = async (label, fn) => {
    setActionLoading(label);
    try { await fn(); fetch(); } catch (e) { alert(e.response?.data?.error || "Hata oluştu"); }
    finally { setActionLoading(""); }
  };

  const handleSave = () => doAction("save", async () => {
    await api.put(`/admin/restaurants/${id}`, editForm);
    setEditMode(false);
  });

  const handleToggleActive = () => doAction("toggle",
    () => api.patch(`/admin/restaurants/${id}/toggle-active`));

  const handleSubRenew = () => {
    if (!newSubEnd) return alert("Tarih seçin");
    setConfirmSubRenew(true);
  };

  const confirmAndRenew = () => {
    setConfirmSubRenew(false);
    doAction("subrenew", () => api.patch(`/admin/restaurants/${id}/subscription`, { subscriptionEnd: newSubEnd }));
  };

  const handlePasswordReset = () => {
    if (!newPassword || newPassword.length < 6) return alert("En az 6 karakter girin");
    doAction("password", async () => {
      await api.patch(`/admin/restaurants/${id}/reset-password`, { newPassword });
      setNewPassword("");
      alert("Şifre sıfırlandı");
    });
  };

  const handleAssignQr = () => {
    if (!newQrCode) return alert("QR kod ID'si girin");
    doAction("qr", async () => {
      await api.patch(`/admin/restaurants/${id}/assign-qr`, { qrShortCode: newQrCode });
      setNewQrCode("");
    });
  };

  const handleGhostLogin = async () => {
    try {
      const { data } = await api.post(`/admin/restaurants/${id}/ghost-login`);
      const ghostToken = data.token;
      window.open(`${window.location.origin}/restaurant-panel?ghost=${ghostToken}`, "_blank");
    } catch { alert("Giriş başarısız"); }
  };

  const handleDelete = () => doAction("delete", async () => {
    await api.delete(`/admin/restaurants/${id}`);
    navigate("/admin/restaurants");
  });

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );
  if (!restaurant) return <div className="p-6 text-gray-500">Bulunamadı</div>;

  const days = daysLeft(restaurant.subscriptionEnd);
  const loading_ = (key) => actionLoading === key;

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 sm:mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-xl transition">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">{restaurant.name}</h1>
          <p className="text-gray-500 text-sm">{restaurant.ownerName}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          restaurant.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        }`}>
          {restaurant.isActive ? "Aktif" : "Pasif"}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sol Kolon */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bilgiler Kartı */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">İşletme Bilgileri</h2>
              {!editMode ? (
                <button onClick={() => setEditMode(true)} className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700">
                  <Edit2 size={14} /> Düzenle
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => setEditMode(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                    <X size={16} />
                  </button>
                  <button onClick={handleSave} disabled={loading_("save")} className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-60">
                    <Save size={14} /> {loading_("save") ? "..." : "Kaydet"}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                { label: "Restoran Adı", key: "name", icon: Building_ },
                { label: "Sahip", key: "ownerName", icon: User },
                { label: "Telefon", key: "phone", icon: Phone },
                { label: "E-Posta", key: "email", icon: Mail },
              ].map(({ label, key, icon: Icon }) => (
                <div key={key}>
                  <p className="text-gray-500 text-xs mb-1">{label}</p>
                  {editMode ? (
                    <input
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      value={editForm[key] || ""}
                      onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })}
                    />
                  ) : (
                    <p className="font-medium text-gray-900">{restaurant[key]}</p>
                  )}
                </div>
              ))}

              <div className="sm:col-span-2">
                <p className="text-gray-500 text-xs mb-1">Konum</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-gray-900 flex items-center gap-1">
                    <MapPin size={13} className="text-gray-400" />
                    {[restaurant.city?.name, restaurant.district?.name, restaurant.neighborhood?.name]
                      .filter(Boolean).join(" / ") || "—"}
                  </p>
                  {restaurant.latitude && restaurant.longitude && (
                    <a
                      href={`https://www.google.com/maps?q=${restaurant.latitude},${restaurant.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium underline"
                    >
                      Haritada Gör ({restaurant.latitude}, {restaurant.longitude})
                    </a>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <p className="text-gray-500 text-xs mb-1">Tam Adres</p>
                {editMode ? (
                  <textarea
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    rows={2}
                    value={editForm.fullAddress || ""}
                    onChange={(e) => setEditForm({ ...editForm, fullAddress: e.target.value })}
                  />
                ) : (
                  <p className="font-medium text-gray-900">{restaurant.fullAddress || "—"}</p>
                )}
              </div>
            </div>
          </div>

          {/* Abonelik Yenileme */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={18} className="text-blue-500" />
              <h2 className="font-semibold text-gray-900">Abonelik Yönetimi</h2>
            </div>
            <div className="flex gap-4 mb-4 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Başlangıç</p>
                <p className="font-medium">{formatDate(restaurant.subscriptionStart)}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Bitiş</p>
                <p className={`font-medium ${days <= 0 ? "text-red-600" : days <= 15 ? "text-amber-600" : "text-gray-900"}`}>
                  {formatDate(restaurant.subscriptionEnd)}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Kalan</p>
                <p className={`font-bold ${days <= 0 ? "text-red-600" : days <= 15 ? "text-amber-600" : "text-green-600"}`}>
                  {days <= 0 ? "Süresi doldu" : `${days} gün`}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <input
                type="date"
                value={newSubEnd}
                onChange={(e) => { setNewSubEnd(e.target.value); setConfirmSubRenew(false); }}
                className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              {!confirmSubRenew ? (
                <button
                  onClick={handleSubRenew}
                  disabled={loading_("subrenew")}
                  className="px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading_("subrenew") ? "..." : "Güncelle"}
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmSubRenew(false)}
                    className="px-3 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50"
                  >
                    İptal
                  </button>
                  <button
                    onClick={confirmAndRenew}
                    disabled={loading_("subrenew")}
                    className="px-3 py-2.5 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-60"
                  >
                    Onayla
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sağ Kolon */}
        <div className="space-y-4">
          {/* QR Kodu */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <QrCode size={16} className="text-blue-500" />
              <h3 className="font-semibold text-sm text-gray-900">QR Kodu</h3>
            </div>
            {restaurant.qrCode ? (
              <div className="mb-3">
                <p className="text-xs text-gray-500 mb-1">Mevcut Kod</p>
                <span className="font-mono text-lg font-bold tracking-widest text-gray-900 bg-gray-100 px-3 py-1.5 rounded-lg block text-center">
                  {restaurant.qrCode.shortCode}
                </span>
                <p className="text-xs text-center mt-1 text-green-600 font-medium">Aktif · Çalışıyor</p>
              </div>
            ) : (
              <p className="text-xs text-gray-400 mb-3">Henüz QR kod atanmamış</p>
            )}
            <div className="flex gap-2">
              <input
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Yeni QR ID..."
                value={newQrCode}
                onChange={(e) => setNewQrCode(e.target.value.toUpperCase())}
              />
              <button
                onClick={handleAssignQr}
                disabled={loading_("qr")}
                className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 disabled:opacity-60"
              >
                {loading_("qr") ? "..." : "Ata"}
              </button>
            </div>
          </div>

          {/* Şifre Sıfırla */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Lock size={16} className="text-purple-500" />
              <h3 className="font-semibold text-sm text-gray-900">Şifre Sıfırla</h3>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Yeni şifre (min. 6)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                onClick={handlePasswordReset}
                disabled={loading_("password")}
                className="px-3 py-2 bg-purple-600 text-white rounded-lg text-xs font-medium hover:bg-purple-700 disabled:opacity-60"
              >
                {loading_("password") ? "..." : "Sıfırla"}
              </button>
            </div>
          </div>

          {/* Ghost Login */}
          <button
            onClick={handleGhostLogin}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-2xl font-medium text-sm transition"
          >
            <LogIn size={16} />
            Müşteri Paneline Git
          </button>

          {/* Askıya Al / Aktif Et */}
          <button
            onClick={handleToggleActive}
            disabled={loading_("toggle")}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-medium text-sm transition disabled:opacity-60 ${
              restaurant.isActive
                ? "bg-amber-100 hover:bg-amber-200 text-amber-800"
                : "bg-green-100 hover:bg-green-200 text-green-800"
            }`}
          >
            {restaurant.isActive ? <><PowerOff size={16} /> Hesabı Askıya Al</> : <><Power size={16} /> Hesabı Aktif Et</>}
          </button>

          {/* Kalıcı Sil */}
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 py-3 rounded-2xl font-medium text-sm transition"
            >
              <Trash2 size={16} />
              Kalıcı Olarak Sil
            </button>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
              <p className="text-red-700 text-xs font-medium mb-3 text-center">
                Bu işlem geri alınamaz. Emin misiniz?
              </p>
              <div className="flex gap-2">
                <button onClick={() => setConfirmDelete(false)} className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-600 hover:bg-gray-50">
                  İptal
                </button>
                <button
                  onClick={handleDelete}
                  disabled={loading_("delete")}
                  className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 disabled:opacity-60"
                >
                  {loading_("delete") ? "..." : "Evet, Sil"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Building icon yok diye küçük component
function Building_({ size, className }) {
  return <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>;
}
