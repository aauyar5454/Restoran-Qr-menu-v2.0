import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Zorunlu ortam değişkeni eksik: ${name}`);
  return value;
}

export const JWT_SECRET = requireEnv("JWT_SECRET");
export const DATABASE_URL = requireEnv("DATABASE_URL");
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
export const PORT = Number(process.env.PORT) || 3001;
export const NODE_ENV = process.env.NODE_ENV || "development";
