import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { Copy, Check, ExternalLink, QrCode, Download, AlertCircle } from "lucide-react";
import rApi from "../../api/restaurantClient.js";

export default function ShareMenu() {
  useTitle("QR & Paylaşım");
  const user = (() => { try { return JSON.parse(sessionStorage.getItem("restaurant_user") || localStorage.getItem("restaurant_user")); } catch { return null; } })();
  const slug = user?.slug || "";
  const BASE = import.meta.env.VITE_FRONTEND_URL || window.location.origin;
  const menuUrl = `${BASE}/menu/${slug}`;

  const [copied, setCopied] = useState(false);
  const [hasQr, setHasQr] = useState(null); // null = yükleniyor, true/false = sonuç

  useEffect(() => {
    rApi.get("/restaurant/me").then((r) => {
      setHasQr(!!r.data.qrCode);
    }).catch(() => {
      setHasQr(false);
    });
  }, []);

  const copyLink = () => {
    navigator.clipboard.writeText(menuUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const downloadQR = () => {
    const a = document.createElement("a");
    a.href = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=30&data=${encodeURIComponent(menuUrl)}`;
    a.download = `${slug}-qr-menu.png`;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=20&data=${encodeURIComponent(menuUrl)}`;

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Menüyü Paylaş</h1>
        <p className="text-gray-400 text-xs mt-0.5">Müşterilerinizin menünüze erişmesi için link veya QR kod kullanın</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

        {/* QR Kod */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 flex flex-col items-center">
          <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center mb-4">
            <QrCode size={24} className="text-orange-500" />
          </div>
          <h2 className="font-semibold text-gray-900 mb-1">Fiziksel QR Kod</h2>

          {/* Yükleniyor */}
          {hasQr === null && (
            <div className="w-44 h-44 flex items-center justify-center">
              <div className="animate-spin w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full" />
            </div>
          )}

          {/* QR Atanmamış */}
          {hasQr === false && (
            <div className="flex flex-col items-center text-center mt-2">
              <div className="w-44 h-44 bg-gray-50 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-gray-200 mb-4">
                <AlertCircle size={32} className="text-gray-300 mb-2" />
                <p className="text-xs text-gray-400 px-3 leading-relaxed">
                  Henüz fiziksel QR kodu atanmadı
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 w-full">
                <p className="text-xs font-semibold text-amber-800 mb-1">QR Kodunuz Yok</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Masanıza yerleştirilecek fiziksel QR kod için yöneticinizle iletişime geçin.
                </p>
              </div>
            </div>
          )}

          {/* QR Atanmış */}
          {hasQr === true && (
            <>
              <p className="text-xs text-gray-400 text-center mb-4">
                Masaya yazdırın veya dijital ortamda paylaşın
              </p>
              <div className="bg-white border-2 border-orange-100 rounded-2xl p-3 mb-4">
                <img
                  src={qrImageUrl}
                  alt="Menü QR Kodu"
                  className="w-44 h-44 block"
                  onError={(e) => {
                    e.target.style.display = "none";
                    e.target.nextSibling.style.display = "flex";
                  }}
                />
                <div className="w-44 h-44 bg-gray-50 rounded-xl items-center justify-center hidden">
                  <p className="text-xs text-gray-400 text-center px-2">İnternet bağlantısı gerekli</p>
                </div>
              </div>
              <button
                onClick={downloadQR}
                className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold transition shadow-sm shadow-orange-200 w-full justify-center"
              >
                <Download size={16} />
                QR İndir (PNG)
              </button>
            </>
          )}
        </div>

        {/* Menü Linki — QR bağımsız, her zaman göster */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 flex flex-col">
          <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center mb-4">
            <ExternalLink size={24} className="text-orange-500" />
          </div>
          <h2 className="font-semibold text-gray-900 mb-1">Menü Linki</h2>
          <p className="text-xs text-gray-400 mb-4">
            WhatsApp, Instagram veya diğer platformlarda paylaşın
          </p>

          <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100 mb-3 flex-1">
            <p className="text-xs font-mono text-gray-600 break-all">{menuUrl}</p>
          </div>

          <button
            onClick={copyLink}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition w-full justify-center ${
              copied
                ? "bg-green-500 text-white"
                : "bg-orange-500 hover:bg-orange-600 text-white shadow-sm shadow-orange-200"
            }`}
          >
            {copied ? <><Check size={16} /> Kopyalandı!</> : <><Copy size={16} /> Linki Kopyala</>}
          </button>

          <a
            href={menuUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 mt-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 border border-gray-200 transition w-full justify-center"
          >
            <ExternalLink size={14} />
            Menüyü Görüntüle
          </a>
        </div>
      </div>
    </div>
  );
}
