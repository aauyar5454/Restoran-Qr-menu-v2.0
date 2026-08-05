const BACKEND = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/api$/, "");

export function getImageUrl(url) {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${BACKEND}${url}`;
}
