import { useRef, useState } from "react";
import { Camera, Image, X, Upload } from "lucide-react";
import rApi from "../api/restaurantClient.js";
import { getImageUrl } from "../utils/imageUrl.js";

export default function ImageUpload({ value, onChange, shape = "square", size = "md" }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setShowOptions(false);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await rApi.post("/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onChange(data.url);
    } catch {
      alert("Fotoğraf yüklenemedi. Lütfen tekrar deneyin.");
    } finally {
      setUploading(false);
      if (galleryRef.current) galleryRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
    }
  };

  const sizeMap = { sm: "w-16 h-16", md: "w-24 h-24", lg: "w-32 h-32" };
  const shapeClass = shape === "circle" ? "rounded-full" : "rounded-2xl";

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowOptions(true)}
        className={`${sizeMap[size]} ${shapeClass} overflow-hidden border-2 border-dashed border-gray-200 hover:border-orange-400 transition-colors flex items-center justify-center bg-gray-50 hover:bg-orange-50 flex-shrink-0 cursor-pointer`}
      >
        {uploading ? (
          <div className="w-6 h-6 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
        ) : value ? (
          <img src={getImageUrl(value)} alt="" className={`w-full h-full object-cover ${shapeClass}`} />
        ) : (
          <div className="flex flex-col items-center gap-1 pointer-events-none">
            <Upload size={16} className="text-gray-400" />
            <span className="text-[10px] text-gray-400 font-medium">Fotoğraf</span>
          </div>
        )}
      </button>

      {value && !uploading && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-sm transition-colors z-10"
        >
          <X size={10} />
        </button>
      )}

      {showOptions && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
          onClick={() => setShowOptions(false)}
        >
          <div
            className="bg-white w-full sm:max-w-xs rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-bold text-gray-900 text-center mb-4">Fotoğraf Seç</p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => { cameraRef.current?.click(); }}
                className="flex items-center gap-3 w-full px-4 py-3 bg-orange-50 hover:bg-orange-100 rounded-2xl text-sm font-medium text-gray-800 transition-colors"
              >
                <Camera size={18} className="text-orange-500 flex-shrink-0" />
                Kameradan Çek
              </button>
              <button
                type="button"
                onClick={() => { galleryRef.current?.click(); }}
                className="flex items-center gap-3 w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-2xl text-sm font-medium text-gray-800 transition-colors"
              >
                <Image size={18} className="text-blue-500 flex-shrink-0" />
                Galeriden Seç
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => { onChange(null); setShowOptions(false); }}
                  className="flex items-center gap-3 w-full px-4 py-3 bg-red-50 hover:bg-red-100 rounded-2xl text-sm font-medium text-red-600 transition-colors"
                >
                  <X size={18} className="flex-shrink-0" />
                  Fotoğrafı Kaldır
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowOptions(false)}
                className="w-full px-4 py-2.5 text-sm text-gray-400 hover:text-gray-600 text-center"
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
