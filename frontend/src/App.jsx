import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Admin
import AdminLayout from "./components/AdminLayout.jsx";
import Login from "./pages/admin/Login.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import Restaurants from "./pages/admin/Restaurants.jsx";
import NewRestaurant from "./pages/admin/NewRestaurant.jsx";
import RestaurantDetail from "./pages/admin/RestaurantDetail.jsx";
import QrPool from "./pages/admin/QrPool.jsx";
import AdminTalepler from "./pages/admin/Talepler.jsx";

// Restaurant Panel
import RestaurantLayout from "./components/RestaurantLayout.jsx";
import RestaurantLogin from "./pages/restaurant/RestaurantLogin.jsx";
import RestaurantEntry from "./pages/restaurant/RestaurantEntry.jsx";
import MenuManagement from "./pages/restaurant/MenuManagement.jsx";
import CampaignMenu from "./pages/restaurant/CampaignMenu.jsx";
import ThemeSettings from "./pages/restaurant/ThemeSettings.jsx";
import ShareMenu from "./pages/restaurant/ShareMenu.jsx";
import AccountSettings from "./pages/restaurant/AccountSettings.jsx";
import Contact from "./pages/restaurant/Contact.jsx";
import RestaurantTalepler from "./pages/restaurant/Talepler.jsx";

// Public
import MenuPage from "./pages/public/MenuPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";

// ── Guards ────────────────────────────────────────────────────────────────────

function RequireAdmin({ children }) {
  const user = (() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } })();
  if (!user || user.role !== "admin") return <Navigate to="/login" replace />;
  return children;
}

function RequireRestaurant({ children }) {
  const token = sessionStorage.getItem("restaurant_token") || localStorage.getItem("restaurant_token");
  const user = sessionStorage.getItem("restaurant_user") || localStorage.getItem("restaurant_user");
  if (!token || !user) return <Navigate to="/restaurant-login" replace />;
  return children;
}

// ── Wrappers ──────────────────────────────────────────────────────────────────

function AdminPage({ component: Component }) {
  return (
    <RequireAdmin>
      <AdminLayout>
        <Component />
      </AdminLayout>
    </RequireAdmin>
  );
}

function RestaurantPage({ component: Component }) {
  return (
    <RequireRestaurant>
      <RestaurantLayout>
        <Component />
      </RestaurantLayout>
    </RequireRestaurant>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ana Sayfa */}
        <Route path="/" element={<LandingPage />} />

        {/* Admin — link verilmiyor, URL bilinmeli */}
        <Route path="/login" element={<Login />} />
        <Route path="/admin/dashboard" element={<AdminPage component={Dashboard} />} />
        <Route path="/admin/restaurants" element={<AdminPage component={Restaurants} />} />
        <Route path="/admin/restaurants/new" element={<AdminPage component={NewRestaurant} />} />
        <Route path="/admin/restaurants/:id" element={<AdminPage component={RestaurantDetail} />} />
        <Route path="/admin/qr-pool" element={<AdminPage component={QrPool} />} />
        <Route path="/admin/talepler" element={<AdminPage component={AdminTalepler} />} />

        {/* Restoran Paneli */}
        <Route path="/restaurant-login" element={<RestaurantLogin />} />
        <Route path="/restaurant-panel" element={<RestaurantEntry />} />
        <Route path="/restaurant-panel/menu" element={<RestaurantPage component={MenuManagement} />} />
        <Route path="/restaurant-panel/campaigns" element={<RestaurantPage component={CampaignMenu} />} />
        <Route path="/restaurant-panel/theme" element={<RestaurantPage component={ThemeSettings} />} />
        <Route path="/restaurant-panel/share" element={<RestaurantPage component={ShareMenu} />} />
        <Route path="/restaurant-panel/account" element={<RestaurantPage component={AccountSettings} />} />
        <Route path="/restaurant-panel/contact" element={<RestaurantPage component={Contact} />} />
        <Route path="/restaurant-panel/talepler" element={<RestaurantPage component={RestaurantTalepler} />} />

        {/* Halka açık menü */}
        <Route path="/menu/:slug" element={<MenuPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
