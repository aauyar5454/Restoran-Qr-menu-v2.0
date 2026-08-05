import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useNavigate } from "react-router-dom";
import { Users, CheckCircle, XCircle, AlertTriangle, Clock, ChevronRight } from "lucide-react";
import api from "../../api/client.js";

function StatCard({ icon: Icon, label, value, color, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center gap-4 w-full text-left transition hover:shadow-md ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
      {onClick && <ChevronRight size={18} className="text-gray-400 ml-auto" />}
    </button>
  );
}

function daysLeft(date) {
  return Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
}

export default function Dashboard() {
  useTitle("Panel");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/admin/dashboard").then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-xs sm:text-sm mt-0.5">Sistem genel durumu</p>
      </div>

      {/* İstatistik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
        <StatCard
          icon={Users}
          label="Toplam Müşteri"
          value={data?.total ?? 0}
          color="bg-blue-500"
          onClick={() => navigate("/admin/restaurants")}
        />
        <StatCard
          icon={CheckCircle}
          label="Aktif"
          value={data?.active ?? 0}
          color="bg-green-500"
          onClick={() => navigate("/admin/restaurants?status=active")}
        />
        <StatCard
          icon={XCircle}
          label="Pasif / Askıya Alınmış"
          value={data?.inactive ?? 0}
          color="bg-red-500"
          onClick={() => navigate("/admin/restaurants?status=inactive")}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Yaklaşan Abonelikler */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-amber-500" />
            <h2 className="font-semibold text-gray-900">Yaklaşan Abonelikler</h2>
            <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
              ≤ 15 gün
            </span>
          </div>

          {data?.expiringSoon?.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">Yaklaşan abonelik yok</p>
          ) : (
            <div className="space-y-3">
              {data?.expiringSoon?.map((r) => {
                const days = daysLeft(r.subscriptionEnd);
                return (
                  <div
                    key={r.id}
                    onClick={() => navigate(`/admin/restaurants/${r.id}`)}
                    className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-amber-200 hover:bg-amber-50 cursor-pointer transition"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      days <= 5 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                    }`}>
                      {days}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate">{r.name}</p>
                      <p className="text-xs text-gray-500 truncate">{r.ownerName} · {r.phone}</p>
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">gün kaldı</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Son Aktiviteler */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-blue-500" />
            <h2 className="font-semibold text-gray-900">Son Eklenen Müşteriler</h2>
          </div>

          <div className="space-y-3">
            {data?.recent?.map((r) => (
              <div
                key={r.id}
                onClick={() => navigate(`/admin/restaurants/${r.id}`)}
                className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50 cursor-pointer transition"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm flex-shrink-0">
                  {r.name[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 truncate text-sm">{r.name}</p>
                  <p className="text-xs text-gray-400">
                    {r.city?.name} {r.district?.name && `· ${r.district.name}`}
                  </p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                  r.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                }`}>
                  {r.isActive ? "Aktif" : "Pasif"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
