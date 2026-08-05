import { useEffect, useState, useCallback } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search, Plus, MapPin, Phone, Calendar,
  CheckCircle, XCircle, ChevronLeft, ChevronRight, ChevronRight as Arrow
} from "lucide-react";
import api from "../../api/client.js";

function formatDate(d) {
  return new Date(d).toLocaleDateString("tr-TR");
}
function daysLeft(date) {
  return Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
}

// Mobilde kart, masaüstünde tablo satırı
function RestaurantRow({ r, onClick }) {
  const days = daysLeft(r.subscriptionEnd);
  const daysColor = days <= 0 ? "text-red-600" : days <= 15 ? "text-amber-600" : "text-gray-400";
  const daysLabel = days <= 0 ? "Süresi doldu" : `${days} gün kaldı`;

  return (
    <>
      {/* ── MASAÜSTÜ satır ── */}
      <tr
        onClick={onClick}
        className="hidden md:table-row border-b border-gray-50 hover:bg-blue-50 cursor-pointer transition"
      >
        <td className="px-4 py-3">
          <div className="font-medium text-gray-900">{r.name}</div>
          <div className="text-gray-400 text-xs">{r.ownerName}</div>
        </td>
        <td className="px-4 py-3">
          {r.city && (
            <div className="flex items-center gap-1 text-gray-600 text-xs">
              <MapPin size={11} />
              {r.city.name}{r.district && ` / ${r.district.name}`}
            </div>
          )}
        </td>
        <td className="px-4 py-3 text-xs text-gray-600">
          <div className="flex items-center gap-1"><Phone size={11} />{r.phone}</div>
          <div className="text-gray-400">{r.email}</div>
        </td>
        <td className="px-4 py-3 text-xs">
          <div className="flex items-center gap-1 text-gray-600"><Calendar size={11} />{formatDate(r.subscriptionEnd)}</div>
          <div className={`mt-0.5 font-medium ${daysColor}`}>{daysLabel}</div>
        </td>
        <td className="px-4 py-3">
          {r.qrCode
            ? <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded-lg">{r.qrCode.shortCode}</span>
            : <span className="text-xs text-gray-300">—</span>}
        </td>
        <td className="px-4 py-3">
          <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
            r.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}>
            {r.isActive ? <><CheckCircle size={10} />Aktif</> : <><XCircle size={10} />Pasif</>}
          </span>
        </td>
      </tr>

      {/* ── MOBİL kart ── */}
      <div
        onClick={onClick}
        className="md:hidden flex items-center gap-3 p-4 border-b border-gray-100 hover:bg-blue-50 active:bg-blue-100 cursor-pointer transition"
      >
        {/* Avatar */}
        <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-base flex-shrink-0">
          {r.name[0]?.toUpperCase()}
        </div>

        {/* Bilgiler */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900 truncate text-sm">{r.name}</span>
            <span className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${
              r.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}>{r.isActive ? "Aktif" : "Pasif"}</span>
          </div>
          <div className="text-xs text-gray-500 truncate">{r.ownerName} · {r.phone}</div>
          <div className="flex items-center gap-3 mt-1">
            {r.city && (
              <span className="flex items-center gap-0.5 text-xs text-gray-400">
                <MapPin size={10} />{r.city.name}
              </span>
            )}
            <span className={`text-xs font-medium ${daysColor}`}>{daysLabel}</span>
          </div>
        </div>
        <Arrow size={16} className="text-gray-300 flex-shrink-0" />
      </div>
    </>
  );
}

export default function Restaurants() {
  useTitle("Restoranlar");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [cityId, setCityId] = useState(searchParams.get("cityId") || "");
  const [districtId, setDistrictId] = useState(searchParams.get("districtId") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [page, setPage] = useState(1);

  useEffect(() => { api.get("/admin/cities").then((r) => setCities(r.data)); }, []);
  useEffect(() => {
    if (cityId) api.get(`/admin/cities/${cityId}/districts`).then((r) => setDistricts(r.data));
    else setDistricts([]);
    setDistrictId("");
  }, [cityId]);

  const fetchRestaurants = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15 };
    if (search) params.search = search;
    if (cityId) params.cityId = cityId;
    if (districtId) params.districtId = districtId;
    if (status) params.status = status;
    api.get("/admin/restaurants", { params })
      .then((r) => { setRestaurants(r.data.restaurants); setTotal(r.data.total); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  }, [search, cityId, districtId, status, page]);

  useEffect(() => { fetchRestaurants(); }, [fetchRestaurants]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Restoranlar</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-0.5">{total} kayıtlı restoran</p>
        </div>
        <button
          onClick={() => navigate("/admin/restaurants/new")}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2.5 sm:px-4 rounded-xl font-medium transition text-sm"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">Yeni Müşteri Ekle</span>
          <span className="sm:hidden">Ekle</span>
        </button>
      </div>

      {/* Filtreler */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-5">
        {/* Arama — tam genişlik */}
        <div className="relative mb-3">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Restoran adı ara..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        {/* Dropdown'lar */}
        <div className="grid grid-cols-3 gap-2">
          <select
            value={cityId}
            onChange={(e) => { setCityId(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-xl px-2 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-700 bg-white"
          >
            <option value="">Tüm İller</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select
            value={districtId}
            onChange={(e) => { setDistrictId(e.target.value); setPage(1); }}
            disabled={!cityId}
            className="border border-gray-200 rounded-xl px-2 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-700 bg-white disabled:bg-gray-50 disabled:text-gray-400"
          >
            <option value="">Tüm İlçeler</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-xl px-2 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-700 bg-white"
          >
            <option value="">Tümü</option>
            <option value="active">Aktif</option>
            <option value="inactive">Pasif</option>
          </select>
        </div>
      </div>

      {/* Liste */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : restaurants.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Search size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Sonuç bulunamadı</p>
          </div>
        ) : (
          <>
            {/* Masaüstü tablo başlığı */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <th className="text-left px-4 py-3 font-medium">Restoran</th>
                    <th className="text-left px-4 py-3 font-medium">Konum</th>
                    <th className="text-left px-4 py-3 font-medium">İletişim</th>
                    <th className="text-left px-4 py-3 font-medium">Abonelik</th>
                    <th className="text-left px-4 py-3 font-medium">QR</th>
                    <th className="text-left px-4 py-3 font-medium">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {restaurants.map((r) => (
                    <RestaurantRow key={r.id} r={r} onClick={() => navigate(`/admin/restaurants/${r.id}`)} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobil kart listesi */}
            <div className="md:hidden divide-y divide-gray-100">
              {restaurants.map((r) => (
                <RestaurantRow key={r.id} r={r} onClick={() => navigate(`/admin/restaurants/${r.id}`)} />
              ))}
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">Sayfa {page}/{pages}</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition">
                    <ChevronLeft size={15} />
                  </button>
                  <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition">
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
