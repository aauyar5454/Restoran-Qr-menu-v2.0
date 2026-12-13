import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, QrCode, MessageSquareText, LogOut, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import api from "../api/client.js";

const nav = [
  { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/restaurants", icon: Users, label: "Restoranlar" },
  { to: "/admin/qr-pool", icon: QrCode, label: "QR Havuzu" },
  { to: "/admin/talepler", icon: MessageSquareText, label: "Talepler" },
];

export default function AdminLayout({ children }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Sayfa değişince mobil drawer'ı kapat
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Ekran büyüyünce drawer'ı kapat
  useEffect(() => {
    const handler = () => { if (window.innerWidth >= 1024) setOpen(false); };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const handleLogout = async () => {
    try { await api.post("/auth/logout"); } catch { /* yoksay */ }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">

      {/* ── OVERLAY (mobil) ─────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── SIDEBAR ─────────────────────────────────────── */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30
        w-64 bg-gray-900 flex flex-col flex-shrink-0
        transition-transform duration-200
        ${open ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
      `}>
        {/* Logo + kapat */}
        <div className="flex items-center h-16 px-5 border-b border-gray-700">
          <span className="text-white font-bold text-lg flex-1">QR Menü</span>
          <button
            onClick={() => setOpen(false)}
            className="text-gray-400 hover:text-white p-1 rounded lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-3">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl transition-colors text-sm font-medium ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Çıkış */}
        <div className="p-3 border-t border-gray-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-3 rounded-xl text-gray-400 hover:bg-gray-800 hover:text-white transition-colors text-sm"
          >
            <LogOut size={18} className="flex-shrink-0" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Üst bar (sadece mobil) */}
        <header className="lg:hidden flex items-center h-14 px-4 bg-white border-b border-gray-200 flex-shrink-0">
          <button
            onClick={() => setOpen(true)}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-xl"
          >
            <Menu size={22} />
          </button>
          <span className="ml-3 font-semibold text-gray-900">QR Menü</span>
        </header>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
