import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { User, Lock, Calendar, Phone, Mail, Store, CheckCircle, Receipt } from "lucide-react";
import rApi from "../../api/restaurantClient.js";
import ImageUpload from "../../components/ImageUpload.jsx";

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={14} className="text-orange-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400 font-medium">{label}</p>
        <p className="text-sm font-medium text-gray-900 mt-0.5">{value || "—"}</p>
      </div>
    </div>
  );
}

function daysLeft(date) {
  return Math.ceil((new Date(date) - new Date()) / 86400000);
}

function updateStoredUser(patch) {
  try {
    const inSession = !!sessionStorage.getItem("restaurant_user");
    const raw = sessionStorage.getItem("restaurant_user") || localStorage.getItem("restaurant_user");
    const updated = { ...JSON.parse(raw), ...patch };
    if (inSession) sessionStorage.setItem("restaurant_user", JSON.stringify(updated));
    else localStorage.setItem("restaurant_user", JSON.stringify(updated));
    window.dispatchEvent(new Event("restaurant-user-updated"));
  } catch { /* ignore */ }
}

export default function AccountSettings() {
  useTitle("Hesap Ayarları");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);

  useEffect(() => {
    rApi.get("/restaurant/me").then((r) => setProfile(r.data)).finally(() => setLoading(false));
    rApi.get("/restaurant/odemeler").then((r) => setPayments(r.data)).catch(() => {});
  }, []);

  const handleLogoChange = async (url) => {
    try {
      await rApi.patch("/restaurant/me/logo", { logoUrl: url });
      setProfile((prev) => ({ ...prev, logoUrl: url }));
      updateStoredUser({ logoUrl: url });
    } catch { /* ignore */ }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess(false);

    if (pwForm.newPassword.length < 6) { setPwError("Yeni şifre en az 6 karakter olmalı"); return; }
    if (pwForm.newPassword !== pwForm.confirm) { setPwError("Şifreler eşleşmiyor"); return; }

    setPwLoading(true);
    try {
      await rApi.patch("/restaurant/me/password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess(true);
      setPwForm({ currentPassword: "", newPassword: "", confirm: "" });
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (err) {
      setPwError(err.response?.data?.error || "Şifre değiştirilemedi");
    } finally {
      setPwLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full" />
    </div>
  );

  const days = profile?.subscriptionEnd ? daysLeft(profile.subscriptionEnd) : null;

  const inputCls = "w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm transition bg-gray-50 focus:bg-white";

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Hesabım</h1>
        <p className="text-gray-400 text-xs mt-0.5">Profil bilgilerinizi ve şifrenizi yönetin</p>
      </div>

      <div className="space-y-5">
        {/* Profil */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-50">
            <div className="relative">
              <ImageUpload
                value={profile?.logoUrl}
                onChange={handleLogoChange}
                shape="square"
                size="lg"
              />
              <p className="text-[10px] text-gray-400 text-center mt-1">Logo</p>
            </div>
            <div>
              <p className="font-bold text-gray-900">{profile?.name}</p>
              <p className="text-xs text-gray-400">@{profile?.username}</p>
              <p className="text-xs text-gray-400 mt-1">Logo yüklemek için fotoğrafa tıklayın</p>
            </div>
          </div>

          <InfoRow icon={Store} label="İşletme Adı" value={profile?.name} />
          <InfoRow icon={User} label="Sahip Adı" value={profile?.ownerName} />
          <InfoRow icon={Phone} label="Telefon" value={profile?.phone} />
          <InfoRow icon={Mail} label="E-Posta" value={profile?.email} />

          <div className="flex items-start gap-3 py-3">
            <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
              <Calendar size={14} className="text-orange-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Abonelik Durumu</p>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-sm font-medium text-gray-900">
                  {profile?.subscriptionEnd
                    ? new Date(profile.subscriptionEnd).toLocaleDateString("tr-TR")
                    : "—"}
                </p>
                {days !== null && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    days <= 0 ? "bg-red-100 text-red-700" :
                    days <= 15 ? "bg-amber-100 text-amber-700" :
                    "bg-green-100 text-green-700"
                  }`}>
                    {days <= 0 ? "Süresi doldu" : `${days} gün kaldı`}
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-400 mt-2 bg-gray-50 rounded-xl px-3 py-2">
            Profil bilgilerinizi değiştirmek için yöneticinizle iletişime geçin.
          </p>
        </div>

        {/* Ödeme Geçmişi */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-50">
            <Receipt size={16} className="text-orange-500" />
            <h2 className="font-semibold text-gray-900">Ödeme Geçmişi</h2>
          </div>

          {payments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Henüz ödeme kaydı yok</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-gray-50">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">₺{parseFloat(p.amount).toFixed(2)}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(p.periodStart).toLocaleDateString("tr-TR")} – {new Date(p.periodEnd).toLocaleDateString("tr-TR")}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400">{new Date(p.paymentDate).toLocaleDateString("tr-TR")}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Şifre Değiştir */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-50">
            <Lock size={16} className="text-orange-500" />
            <h2 className="font-semibold text-gray-900">Şifre Değiştir</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mevcut Şifre</label>
              <input
                className={inputCls}
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                placeholder="••••••••"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Yeni Şifre</label>
              <input
                className={inputCls}
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                placeholder="En az 6 karakter"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Yeni Şifre (Tekrar)</label>
              <input
                className={inputCls}
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                placeholder="••••••••"
                required
              />
            </div>

            {pwError && <p className="text-red-600 text-sm bg-red-50 px-4 py-3 rounded-2xl">{pwError}</p>}
            {pwSuccess && (
              <div className="flex items-center gap-2 text-green-700 bg-green-50 px-4 py-3 rounded-2xl text-sm">
                <CheckCircle size={16} /> Şifre başarıyla güncellendi!
              </div>
            )}

            <button
              type="submit"
              disabled={pwLoading}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-2xl font-semibold text-sm transition shadow-sm shadow-orange-200 disabled:opacity-60"
            >
              {pwLoading ? "Güncelleniyor..." : "Şifreyi Güncelle"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
