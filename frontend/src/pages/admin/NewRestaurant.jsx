import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, QrCode, User, Phone, Mail, Calendar, Lock, Building } from "lucide-react";
import api from "../../api/client.js";

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100">
        <Icon size={18} className="text-blue-600" />
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Field({ label, children, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = "w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition text-gray-900";
const selectCls = `${inputCls} bg-white`;

export default function NewRestaurant() {
  useTitle("Yeni Restoran");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [cities, setCities] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [autoSubscription, setAutoSubscription] = useState(true);

  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: "", ownerName: "", phone: "", email: "",
    username: "", password: "",
    cityId: "", districtId: "",
    streetAddress: "", latitude: "", longitude: "", fullAddress: "",
    subscriptionStart: today,
    subscriptionEnd: nextYear,
    qrShortCode: "",
  });

  useEffect(() => { api.get("/admin/cities").then((r) => setCities(r.data)); }, []);

  useEffect(() => {
    if (form.cityId) {
      api.get(`/admin/cities/${form.cityId}/districts`).then((r) => setDistricts(r.data));
      setForm((f) => ({ ...f, districtId: "" }));
    } else {
      setDistricts([]);
    }
  }, [form.cityId]);

  useEffect(() => {
    if (autoSubscription && form.subscriptionStart) {
      const end = new Date(new Date(form.subscriptionStart).getTime() + 365 * 86400000)
        .toISOString().slice(0, 10);
      setForm((f) => ({ ...f, subscriptionEnd: end }));
    }
  }, [form.subscriptionStart, autoSubscription]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.qrShortCode) delete payload.qrShortCode;
      await api.post("/admin/restaurants", payload);
      navigate("/admin/restaurants");
    } catch (err) {
      setError(err.response?.data?.error || "Kayıt başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-xl transition">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Yeni Müşteri Ekle</h1>
          <p className="text-gray-500 text-sm">Yeni restoran kaydı oluştur</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* A. İşletme Bilgileri */}
        <Section title="İşletme ve Kişisel Bilgiler" icon={Building}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Restoran İsmi" required>
              <input className={inputCls} value={form.name} onChange={set("name")} placeholder="Burger House" required />
            </Field>
            <Field label="Sahibinin Adı Soyadı" required>
              <input className={inputCls} value={form.ownerName} onChange={set("ownerName")} placeholder="Ahmet Yılmaz" required />
            </Field>
            <Field label="Telefon Numarası" required>
              <input className={inputCls} value={form.phone} onChange={set("phone")} placeholder="0532 000 0000" required />
            </Field>
            <Field label="E-Posta" required>
              <input className={inputCls} type="email" value={form.email} onChange={set("email")} placeholder="ahmet@gmail.com" required />
            </Field>
          </div>
        </Section>

        {/* B. Konum */}
        <Section title="Konum ve Adres Bilgileri" icon={MapPin}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="İl">
              <select className={selectCls} value={form.cityId} onChange={set("cityId")}>
                <option value="">İl seçin</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="İlçe">
              <select className={selectCls} value={form.districtId} onChange={set("districtId")} disabled={!form.cityId}>
                <option value="">İlçe seçin</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Açık Adres">
              <textarea
                className={inputCls}
                rows={2}
                value={form.fullAddress}
                onChange={set("fullAddress")}
                placeholder="Cadde, sokak, kapı no, bina adı..."
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <Field label="Enlem (Opsiyonel)">
              <input className={inputCls} type="number" step="any" value={form.latitude} onChange={set("latitude")} placeholder="41.0082" />
            </Field>
            <Field label="Boylam (Opsiyonel)">
              <input className={inputCls} type="number" step="any" value={form.longitude} onChange={set("longitude")} placeholder="28.9784" />
            </Field>
          </div>
        </Section>

        {/* C. Abonelik */}
        <Section title="Abonelik ve Ödeme Ayarları" icon={Calendar}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Başlangıç Tarihi">
              <input
                className={inputCls}
                type="date"
                value={form.subscriptionStart}
                onChange={set("subscriptionStart")}
              />
            </Field>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-gray-700">Bitiş Tarihi</label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <div
                    onClick={() => setAutoSubscription(!autoSubscription)}
                    className={`w-8 h-4 rounded-full transition-colors relative ${autoSubscription ? "bg-blue-500" : "bg-gray-300"}`}
                  >
                    <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${autoSubscription ? "translate-x-4" : "translate-x-0.5"}`} />
                  </div>
                  <span className="text-xs text-gray-500">{autoSubscription ? "Otomatik (1 yıl)" : "Manuel"}</span>
                </label>
              </div>
              <input
                className={`${inputCls} ${autoSubscription ? "bg-gray-50 text-gray-400" : ""}`}
                type="date"
                value={form.subscriptionEnd}
                onChange={set("subscriptionEnd")}
                readOnly={autoSubscription}
              />
            </div>
          </div>
        </Section>

        {/* D. QR Ata */}
        <Section title="Fiziksel QR Kod Ata" icon={QrCode}>
          <Field label="QR Kod ID'si">
            <input
              className={inputCls}
              value={form.qrShortCode}
              onChange={set("qrShortCode")}
              placeholder="Örn: 8A2B9X (masaya koyduğunuz QR kodun altındaki ID)"
              style={{ fontFamily: "monospace", letterSpacing: "0.1em" }}
            />
          </Field>
          <p className="text-xs text-gray-400 mt-2">
            Boş bırakırsanız sonradan atayabilirsiniz.
          </p>
        </Section>

        {/* E. Hesap */}
        <Section title="Hesap Oluşturma" icon={Lock}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Kullanıcı Adı" required>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  className={`${inputCls} pl-9`}
                  value={form.username}
                  onChange={set("username")}
                  placeholder="burgerhouse"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
              </div>
            </Field>
            <Field label="Şifre" required>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  className={`${inputCls} pl-9`}
                  type="password"
                  value={form.password}
                  onChange={set("password")}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
            </Field>
          </div>
        </Section>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition">
            İptal
          </button>
          <button type="submit" disabled={loading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition disabled:opacity-60">
            {loading ? "Kaydediliyor..." : "Tamamla / Kaydet"}
          </button>
        </div>
      </form>
    </div>
  );
}
