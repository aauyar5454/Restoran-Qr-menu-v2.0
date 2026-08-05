import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  QrCode, Palette, Utensils, Zap, Clock, BarChart3,
  Phone, MapPin, MessageCircle, ChevronRight, CheckCircle,
  Star, Smartphone, RefreshCw, Shield,
} from "lucide-react";

const PHONE = "05510317867";
const WA_LINK = `https://wa.me/90${PHONE.slice(1)}`;

const FEATURES = [
  {
    icon: QrCode,
    title: "QR Kod Yönetimi",
    desc: "Önceden üretilmiş QR kodları tek adımda işletmenize atanır. Fiziksel baskı hazır olduğunda sistem devreye girer, kurulum anında tamamlanır.",
    color: "bg-orange-50 text-orange-500",
  },
  {
    icon: Utensils,
    title: "Merkezi Menü Yönetimi",
    desc: "Kategori yapısı, ürün bilgileri, fiyatlandırma ve görsellerinizin tamamını tek yönetim panelinden düzenleyin.",
    color: "bg-blue-50 text-blue-500",
  },
  {
    icon: Palette,
    title: "Marka Kimliğine Uygun Tasarım",
    desc: "Renk paleti, yazı tipi ve kart düzenini işletmenizin kimliğine göre özelleştirin. Hazır tema seçenekleri de sunulmaktadır.",
    color: "bg-purple-50 text-purple-500",
  },
  {
    icon: Zap,
    title: "Gerçek Zamanlı Güncelleme",
    desc: "Fiyat değişikliği, ürün ekleme veya kaldırma gibi tüm işlemler menüye anında yansır; herhangi bir teknik müdahale gerektirmez.",
    color: "bg-yellow-50 text-yellow-500",
  },
  {
    icon: Clock,
    title: "Ürün Detay Bilgileri",
    desc: "Her ürüne hazırlanma süresi ve kalori değeri tanımlayın. Şeffaf ürün bilgisi müşteri güvenini artırır ve tercihi kolaylaştırır.",
    color: "bg-green-50 text-green-500",
  },
  {
    icon: BarChart3,
    title: "Kampanya & Fırsat Menüsü",
    desc: "Ürün kombinasyonlarından oluşan fırsat menüleri oluşturun, özel fiyatlandırma uygulayın ve satış odaklı içerik yayınlayın.",
    color: "bg-red-50 text-red-500",
  },
];

const STEPS = [
  {
    n: "1",
    title: "Görüşme & Kurulum",
    desc: "Bize ulaşın, işletmenizi sisteme tanıtalım. QR kod havuzunuzdan atama yapılarak hesabınız aktif hale getirilir.",
  },
  {
    n: "2",
    title: "Menünüzü Oluşturun",
    desc: "Kategori ve ürün yapınızı yönetim panelinden tanımlayın. Fiyat, açıklama ve görselleri dilediğiniz zaman güncelleyin.",
  },
  {
    n: "3",
    title: "Yayına Alın",
    desc: "QR kod fiziksel ortama yerleştirilir. Misafirler herhangi bir uygulama indirmeden tarayıcıları üzerinden menünüze erişir.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Cepte Menü - Dijital QR Menü Sistemi";
  }, []);

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "system-ui, sans-serif" }}>

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center">
              <QrCode size={18} className="text-white" />
            </div>
            <span className="text-lg font-black text-gray-900 tracking-tight">Cepte<span className="text-orange-500">Menü</span></span>
          </div>
          <button
            onClick={() => navigate("/restaurant-login")}
            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm shadow-orange-200"
          >
            Restoran Girişi <ChevronRight size={15} />
          </button>
        </div>
      </header>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
        {/* Dekoratif arka plan */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-orange-400 blur-3xl" />
          <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-blue-400 blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center">
          <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-400/30 rounded-full px-4 py-1.5 text-orange-300 text-sm font-medium mb-6">
            <Star size={13} className="fill-orange-400 text-orange-400" />
            Dijital dönüşümde bir adım öne geçin
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight mb-5">
            Restoranınızın Menüsü<br />
            <span className="text-orange-400">Artık Cepte</span>
          </h1>
          <p className="text-gray-300 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Restoranınızın tüm menü içeriğini dijital ortamda yönetin. Ürün, fiyat ve kampanya güncellemeleri yönetim panelinizden gerçek zamanlı olarak yayına girer. Baskı maliyeti ve süreç ortadan kalkar.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={WA_LINK}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white px-7 py-3.5 rounded-xl font-semibold text-base transition shadow-lg shadow-green-900/30"
            >
              <MessageCircle size={18} />
              WhatsApp'tan Ulaşın
            </a>
            <a
              href={`tel:${PHONE}`}
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-7 py-3.5 rounded-xl font-semibold text-base transition"
            >
              <Phone size={18} />
              {PHONE}
            </a>
          </div>
        </div>
      </section>

      {/* ── ÖZELLİKLER ─────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Ne Sunuyoruz?</h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">Her şey tek sistemde, her şey panelden, her şey anlık.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                  <Icon size={20} />
                </div>
                <h3 className="font-bold text-gray-900 text-base mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── NASIL ÇALIŞIR ───────────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Nasıl Çalışır?</h2>
            <p className="text-gray-500 text-lg">3 adımda dijital menüye sahip olun.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Bağlantı çizgisi (masaüstü) */}
            <div className="hidden md:block absolute top-8 left-1/6 right-1/6 h-0.5 bg-orange-100 -z-0" />
            {STEPS.map(({ n, title, desc }) => (
              <div key={n} className="text-center relative">
                <div className="w-16 h-16 rounded-2xl bg-orange-500 text-white text-2xl font-black flex items-center justify-center mx-auto mb-5 shadow-lg shadow-orange-200">
                  {n}
                </div>
                <h3 className="font-bold text-gray-900 text-lg mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── NEDEN BİZ ───────────────────────────────────────────────────────── */}
      <section className="py-16 bg-orange-500">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center text-white">
          <h2 className="text-3xl sm:text-4xl font-black mb-4">Kâğıt Menüye Son</h2>
          <p className="text-orange-100 text-lg mb-10 max-w-2xl mx-auto">
            Baskı masrafı, güncelleme bekleme süresi, dağılan menüler... Hepsi geride kaldı.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { val: "0₺", label: "Baskı Masrafı" },
              { val: "Anlık", label: "Güncelleme" },
              { val: "∞", label: "Ürün Ekleyebilme" },
              { val: "7/24", label: "Erişilebilir Menü" },
            ].map(({ val, label }) => (
              <div key={label} className="bg-white/10 border border-white/20 rounded-2xl p-4">
                <p className="text-3xl font-black">{val}</p>
                <p className="text-orange-100 text-sm mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── İLETİŞİM ────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Hemen Başlayalım</h2>
            <p className="text-gray-500 text-lg">Bize ulaşın, restoranınıza özel kurulumu birlikte yapalım.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* WhatsApp */}
            <a
              href={WA_LINK}
              target="_blank"
              rel="noreferrer"
              className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition text-center block"
            >
              <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-500 flex items-center justify-center mx-auto mb-4">
                <MessageCircle size={22} />
              </div>
              <p className="font-bold text-gray-900 mb-1">WhatsApp</p>
              <p className="text-green-600 text-sm font-medium">Mesaj Gönderin</p>
            </a>

            {/* Telefon */}
            <a
              href={`tel:${PHONE}`}
              className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition text-center block"
            >
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-4">
                <Phone size={22} />
              </div>
              <p className="font-bold text-gray-900 mb-1">Telefon</p>
              <p className="text-orange-500 text-sm font-medium">{PHONE}</p>
            </a>

            {/* Adres */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mx-auto mb-4">
                <MapPin size={22} />
              </div>
              <p className="font-bold text-gray-900 mb-1">Adres</p>
              <p className="text-gray-500 text-sm leading-snug">
                Yukarı Kirazca Mah.<br />
                Demiryolu Cd.<br />
                Arifiye / Sakarya
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-lg bg-orange-500 flex items-center justify-center">
            <QrCode size={12} className="text-white" />
          </div>
          <span className="text-white font-bold">Cepte Menü</span>
        </div>
        <p>© {new Date().getFullYear()} Cepte Menü. Tüm hakları saklıdır.</p>
      </footer>

    </div>
  );
}
