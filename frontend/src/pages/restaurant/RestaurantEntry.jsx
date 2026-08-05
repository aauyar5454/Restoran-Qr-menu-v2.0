import { useEffect, useState } from "react";
import useTitle from "../../hooks/useTitle.js";
import { useNavigate, useSearchParams } from "react-router-dom";
import rApi, { getRestaurantToken, clearRestaurantSession } from "../../api/restaurantClient.js";

export default function RestaurantEntry() {
  useTitle("Panel");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    const ghost = searchParams.get("ghost");

    if (ghost) {
      // Ghost login: sessionStorage kullan → tab'a özel, diğer sekmelerin token'ını ezmez
      sessionStorage.setItem("restaurant_token", ghost);
      rApi
        .get("/auth/me")
        .then((r) => {
          sessionStorage.setItem("restaurant_user", JSON.stringify(r.data));
          navigate("/restaurant-panel/menu", { replace: true });
        })
        .catch(() => {
          sessionStorage.removeItem("restaurant_token");
          setError("Geçersiz veya süresi dolmuş oturum bağlantısı.");
        });
      return;
    }

    // Normal oturum: localStorage'daki token'ı her zaman sunucuya doğrulat
    const token = getRestaurantToken();
    if (!token) {
      navigate("/restaurant-login", { replace: true });
      return;
    }

    rApi
      .get("/auth/me")
      .then((r) => {
        // Token hangi storage'daysa orada kullanıcıyı güncelle
        if (sessionStorage.getItem("restaurant_token")) {
          sessionStorage.setItem("restaurant_user", JSON.stringify(r.data));
        } else {
          localStorage.setItem("restaurant_user", JSON.stringify(r.data));
        }
        navigate("/restaurant-panel/menu", { replace: true });
      })
      .catch(() => {
        // Token geçersiz veya restoran silinmiş → temizle ve login'e yönlendir
        clearRestaurantSession();
        navigate("/restaurant-login", { replace: true });
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center">
          <p className="text-red-600 font-medium mb-4">{error}</p>
          <a href="/restaurant-login" className="text-orange-600 text-sm underline">
            Giriş sayfasına git
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-orange-50 flex items-center justify-center">
      <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full" />
    </div>
  );
}
