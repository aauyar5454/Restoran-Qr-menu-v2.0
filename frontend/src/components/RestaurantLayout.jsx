import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  UtensilsCrossed, Tag, Palette, Share2, User, Phone, MessageSquareText, LogOut, Menu, X, ChefHat, Eye,
} from "lucide-react";
import { useState, useEffect } from "react";
import { getImageUrl } from "../utils/imageUrl.js";
import rApi from "../api/restaurantClient.js";

const nav = [
  { to: "/restaurant-panel/menu", icon: UtensilsCrossed, label: "Menüm" },
  { to: "/restaurant-panel/campaigns", icon: Tag, label: "Kampanyalar" },
  { to: "/restaurant-panel/theme", icon: Palette, label: "Tema" },
  { to: "/restaurant-panel/share", icon: Share2, label: "QR Kodum" },
  { to: "/restaurant-panel/talepler", icon: MessageSquareText, label: "Taleplerim" },
  { to: "/restaurant-panel/account", icon: User, label: "Hesabım" },
  { to: "/restaurant-panel/contact", icon: Phone, label: "Destek" },
];

function readStoredUser() {
  try { return JSON.parse(sessionStorage.getItem("restaurant_user") || localStorage.getItem("restaurant_user")); } catch { return null; }
}

export default function RestaurantLayout({ children }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(readStoredUser);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = () => setUser(readStoredUser());
    window.addEventListener("restaurant-user-updated", handler);
    return () => window.removeEventListener("restaurant-user-updated", handler);
  }, []);

  useEffect(() => {
    rApi.get("/restaurant/me").then((r) => {
      const { passwordHash, ...safe } = r.data;
      const inSession = !!sessionStorage.getItem("restaurant_user");
      if (inSession) sessionStorage.setItem("restaurant_user", JSON.stringify(safe));
      else localStorage.setItem("restaurant_user", JSON.stringify(safe));
      setUser(safe);
    }).catch(() => {});
  }, []);

  const menuUrl = user?.slug ? `${window.location.origin}/menu/${user.slug}` : null;

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    const handler = () => { if (window.innerWidth >= 1024) setOpen(false); };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const handleLogout = async () => {
    try { await rApi.post("/auth/logout"); } catch { /* yoksay */ }
    sessionStorage.removeItem("restaurant_token");
    sessionStorage.removeItem("restaurant_user");
    localStorage.removeItem("restaurant_token");
    localStorage.removeItem("restaurant_user");
    navigate("/restaurant-login");
  };

  return (
    <div className="flex h-screen bg-orange-50 overflow-hidden">

      {/* Overlay (mobil) */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30
        w-64 bg-white border-r border-orange-100 flex flex-col flex-shrink-0
        transition-transform duration-200
        ${open ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="flex items-center h-16 px-5 border-b border-orange-100">
          {user?.logoUrl ? (
            <img
              src={getImageUrl(user.logoUrl)}
              alt={user.name}
              className="w-9 h-9 rounded-xl object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <ChefHat size={17} className="text-white" />
            </div>
          )}
          <div className="ml-3 flex-1 min-w-0">
            <p className="font-bold text-gray-900 text-sm truncate">{user?.name || "Restoran"}</p>
            <p className="text-xs text-gray-400 truncate">@{user?.username}</p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-0.5 px-3 overflow-y-auto">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl transition-colors text-sm font-medium ${
                  isActive
                    ? "bg-orange-50 text-orange-600 font-semibold"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                }`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Müşteri Görünümü */}
        {menuUrl && (
          <div className="px-3 pb-2">
            <a
              href={menuUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition-colors border border-emerald-100"
            >
              <Eye size={18} className="flex-shrink-0" />
              <span>Müşteri Görünümü</span>
            </a>
          </div>
        )}

        {/* Çıkış */}
        <div className="p-3 border-t border-orange-100">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-3 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors text-sm"
          >
            <LogOut size={18} className="flex-shrink-0" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Üst bar (sadece mobil) */}
        <header className="lg:hidden flex items-center h-14 px-4 bg-white border-b border-orange-100 flex-shrink-0">
          <button
            onClick={() => setOpen(true)}
            className="p-2 text-gray-600 hover:bg-orange-50 rounded-xl"
          >
            <Menu size={22} />
          </button>
          {user?.logoUrl ? (
            <img
              src={getImageUrl(user.logoUrl)}
              alt={user?.name}
              className="w-7 h-7 rounded-lg object-cover ml-3 flex-shrink-0"
            />
          ) : (
            <div className="w-7 h-7 bg-gradient-to-br from-orange-400 to-amber-500 rounded-lg flex items-center justify-center ml-3 flex-shrink-0">
              <ChefHat size={13} className="text-white" />
            </div>
          )}
          <span className="ml-2 font-semibold text-gray-900 text-sm">{user?.name || "Restoran"}</span>
        </header>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
