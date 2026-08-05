import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

// sessionStorage (ghost login = tab'a özel) önce, sonra localStorage (normal login)
export function getRestaurantToken() {
  return sessionStorage.getItem("restaurant_token") || localStorage.getItem("restaurant_token");
}

export function getRestaurantUser() {
  try {
    const raw = sessionStorage.getItem("restaurant_user") || localStorage.getItem("restaurant_user");
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearRestaurantSession() {
  sessionStorage.removeItem("restaurant_token");
  sessionStorage.removeItem("restaurant_user");
  localStorage.removeItem("restaurant_token");
  localStorage.removeItem("restaurant_user");
}

const rApi = axios.create({ baseURL: BASE_URL });

rApi.interceptors.request.use((config) => {
  const token = getRestaurantToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

rApi.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const errorCode = err.response?.data?.error;

    if (status === 401) {
      clearRestaurantSession();
      window.location.href = "/restaurant-login";
    }

    if (status === 403 && (errorCode === "subscription_expired" || errorCode === "account_suspended")) {
      clearRestaurantSession();
      const msg = errorCode === "subscription_expired"
        ? "Aboneliğinizin süresi dolmuştur. Lütfen yöneticinizle iletişime geçin."
        : "Hesabınız askıya alınmıştır. Lütfen yöneticinizle iletişime geçin.";
      window.location.href = `/restaurant-login?reason=${encodeURIComponent(msg)}`;
    }

    return Promise.reject(err);
  }
);

export default rApi;
