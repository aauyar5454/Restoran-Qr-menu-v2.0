import { Phone, MessageCircle, Clock, Mail } from "lucide-react";
import useTitle from "../../hooks/useTitle.js";

const PHONES = ["05510317867", "05524949075"];
const EMAIL = "menudestek@gmail.com";

export default function Contact() {
  useTitle("Destek");
  return (
    <div className="p-4 sm:p-6 max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Destek</h1>
        <p className="text-gray-400 text-xs mt-0.5">Sorularınız için bizimle iletişime geçin</p>
      </div>

      <div className="space-y-4">
        {/* Telefon */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Phone size={20} className="text-orange-600" />
            </div>
            <p className="text-sm font-semibold text-gray-700">Telefon</p>
          </div>
          <div className="space-y-2">
            {PHONES.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone}`}
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 transition"
              >
                <span className="font-bold text-gray-900 text-sm">{phone}</span>
                <span className="text-xs text-orange-600">Tıklayarak ara</span>
              </a>
            ))}
          </div>
        </div>

        {/* WhatsApp */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <MessageCircle size={20} className="text-green-600" />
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
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-green-50 hover:bg-green-100 transition"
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
          className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 p-5 hover:border-blue-200 hover:bg-blue-50 transition group"
        >
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition">
            <Mail size={22} className="text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">E-Posta</p>
            <p className="font-bold text-gray-900 mt-0.5">{EMAIL}</p>
            <p className="text-xs text-blue-600 mt-0.5">Mail gönder</p>
          </div>
        </a>

        {/* Çalışma saatleri */}
        <div className="flex items-center gap-4 bg-orange-50 rounded-2xl border border-orange-100 p-5">
          <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center flex-shrink-0">
            <Clock size={22} className="text-orange-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Çalışma Saatleri</p>
            <p className="font-semibold text-gray-900 mt-0.5">Pazartesi - Cumartesi</p>
            <p className="text-sm text-gray-600">09:00 – 18:00</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5 text-center">
          <p className="text-sm text-gray-500 leading-relaxed">
            Menü içeriğiyle ilgili sorunlar, teknik yardım veya hesap işlemleri için
            yukarıdaki kanallardan bize ulaşabilirsiniz.
          </p>
        </div>
      </div>
    </div>
  );
}
