import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

import { FRONTEND_URL, PORT, NODE_ENV } from "./lib/config.ts";
import authRouter from "./routes/auth.ts";
import adminRouter from "./routes/admin.ts";
import restaurantRouter from "./routes/restaurant.ts";
import publicRouter from "./routes/public.ts";
import uploadRouter from "./routes/upload.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Nginx reverse proxy arkasında çalıştığı için trust proxy gerekli (rate-limit IP tespiti)
app.set("trust proxy", 1);

// ── Güvenlik başlıkları ──────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }, // /uploads statik dosyaları için
}));

// ── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = NODE_ENV === "production"
  ? [FRONTEND_URL]
  : ["http://localhost:5173", "http://localhost:4173", "http://192.168.1.9:5173", FRONTEND_URL];

app.use(cors({
  origin: (origin, callback) => {
    // Sunucu-sunucu istekleri (origin yok) veya izin listesinde olan originler
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: '${origin}' izin verilmemiş`));
  },
  credentials: true,
}));

// ── Rate Limiting ─────────────────────────────────────────────────────────────

// Login endpoint'leri: 5 dakikada max 10 deneme
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: { error: "Çok fazla giriş denemesi. 5 dakika sonra tekrar deneyin." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public menü / QR: 1 dakikada max 120 istek (60 eşzamanlı kullanıcı × 2)
const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: "Çok fazla istek. Lütfen bekleyin." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Genel API: 1 dakikada max 200 istek
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  message: { error: "Çok fazla istek. Lütfen bekleyin." },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── Body parser ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));

// ── Statik dosyalar ───────────────────────────────────────────────────────────
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ── Route'lar ─────────────────────────────────────────────────────────────────
app.use("/api/auth/admin/login", loginLimiter);
app.use("/api/auth/restaurant/login", loginLimiter);
app.use("/api/auth", authRouter);

app.use("/api/admin", generalLimiter, adminRouter);
app.use("/api/restaurant", generalLimiter, restaurantRouter);
app.use("/api/upload", generalLimiter, uploadRouter);

app.use("/api/menu", publicLimiter);
app.use("/api/q", publicLimiter);
app.use("/api", publicRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const isDev = NODE_ENV === "development";
  console.error(`[ERROR] ${err.message}`, isDev ? err.stack : "");
  res.status(500).json({
    error: isDev ? err.message : "Sunucu hatası. Lütfen tekrar deneyin.",
  });
});

app.listen(PORT, () => {
  console.log(`[${NODE_ENV}] Server http://localhost:${PORT} adresinde çalışıyor`);
});
