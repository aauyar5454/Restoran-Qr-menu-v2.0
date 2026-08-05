import { useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useNavigate, useSearchParams } from "react-router-dom";
import { User, Lock, ChefHat, Phone, MessageCircle, Mail, Clock, X } from "lucide-react";
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const PHONES = ["05510317867", "05524949075"];
const EMAIL = "menudestek@gmail.com";

function SupportModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-3xl w-full max-w-md p-6 space-y-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-bold text-gray-900">Destek</h2>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 transition">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        {/* Telefon */}
        <div className="bg-gray-50 rounded-2xl p-4">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-xl flex items-center justify-center">
              <Phone size={16} className="text-orange-600" />
            </div>
            <p className="text-sm font-semibold text-gray-700">Telefon</p>
          </div>
          <div className="space-y-2">
            {PHONES.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone}`}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-orange-100 hover:bg-orange-50 transition"
              >
                <span className="font-bold text-gray-900 text-sm">{phone}</span>
                <span className="text-xs text-orange-600">Ara</span>
              </a>
            ))}
          </div>
        </div>

        {/* WhatsApp */}
        <div className="bg-gray-50 rounded-2xl p-4">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center">
              <MessageCircle size={16} className="text-green-600" />
            </div>
            <p className="text-sm font-semibold text-gray-700">WhatsApp</p>
          </div>
          <div className="space-y-2">
            {PHONES.map((phone) => (
              <a
                key={phone}
                href={`https://wa.me/90${phone.replace(/^0/, "")}?text=${encodeURIComponent("Merhaba, destek almak istiyorum.")}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-green-100 hover:bg-green-50 transition"
              >
                <span className="font-bold text-gray-900 text-sm">{phone}</span>
                <span className="text-xs text-green-600">Mesaj gönder</span>
              </a>
            ))}
          </div>
        </div>

        {/* E-Posta */}
        <a
          href={`mailto:${EMAIL}`}
          className="flex items-center gap-3 bg-gray-50 rounded-2xl p-4 hover:bg-blue-50 transition"
        >
          <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Mail size={16} className="text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">E-Posta</p>
            <p className="font-bold text-gray-900 text-sm">{EMAIL}</p>
          </div>
        </a>

        {/* Çalışma Saatleri */}
        <div className="flex items-center gap-3 bg-orange-50 rounded-2xl p-4">
          <div className="w-8 h-8 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Clock size={16} className="text-orange-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Çalışma Saatleri</p>
            <p className="font-semibold text-gray-900 text-sm">Pazartesi – Cumartesi, 09:00 – 18:00</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RestaurantLogin() {
  useTitle("Restoran Girişi");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState(decodeURIComponent(searchParams.get("reason") || ""));
  const [loading, setLoading] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await axios.post(`${BASE_URL}/auth/restaurant/login`, form);
      localStorage.setItem("restaurant_token", data.token);
      localStorage.setItem("restaurant_user", JSON.stringify(data.user));
      navigate("/restaurant-panel/menu", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Giriş başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-amber-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-200">
            <ChefHat size={38} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">İşletme Paneli</h1>
          <p className="text-gray-500 mt-1">Menünüzü yönetin</p>
        </div>

        {/* Kart */}
        <div className="bg-white rounded-3xl shadow-xl shadow-orange-100 border border-orange-50 p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Kullanıcı Adı</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm bg-gray-50 focus:bg-white transition"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="Kullanıcı adınız"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Şifre</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm bg-gray-50 focus:bg-white transition"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white py-3.5 rounded-2xl font-semibold text-sm transition-all shadow-md shadow-orange-200 disabled:opacity-60 disabled:shadow-none"
            >
              {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            Şifrenizi mi unuttunuz? Yöneticinizle iletişime geçin.
          </p>
        </div>

        {/* Destek butonu */}
        <div className="mt-6 text-center">
          <button
            onClick={() => setShowSupport(true)}
            className="text-sm text-gray-400 hover:text-orange-500 transition font-medium"
          >
            Yardım & Destek
          </button>
        </div>
      </div>

      {showSupport && <SupportModal onClose={() => setShowSupport(false)} />}
    </div>
  );
}
