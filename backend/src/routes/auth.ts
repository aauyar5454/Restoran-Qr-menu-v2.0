import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { one, pool } from "../lib/db.ts";
import { signToken } from "../middleware/auth.ts";
import { JWT_SECRET } from "../lib/config.ts";

const router = Router();

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function kaydetOturum(hesapId: string, token: string) {
  const sonKullanma = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // JWT ile ayni sure (7g)
  await pool.query(
    "INSERT INTO oturumlar (hesap_id, token_hash, son_kullanma_tarihi) VALUES ($1,$2,$3)",
    [hesapId, hashToken(token), sonKullanma]
  );
}

// POST /api/auth/admin/login
router.post("/admin/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Kullanıcı adı ve şifre gerekli" });
  }

  const admin = await one<{ id: string; kullanici_adi: string; parola_hash: string }>(
    `SELECT h.id, h.kullanici_adi, h.parola_hash
     FROM hesaplar h JOIN admin_hesaplari a ON a.hesap_id = h.id
     WHERE h.kullanici_adi = $1`,
    [username]
  );
  if (!admin || !(await bcrypt.compare(password, admin.parola_hash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }

  const token = signToken(admin.id, "admin");
  await kaydetOturum(admin.id, token);
  res.json({ token, user: { id: admin.id, username: admin.kullanici_adi, role: "admin" } });
});

// POST /api/auth/restaurant/login
router.post("/restaurant/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Kullanıcı adı ve şifre gerekli" });
  }

  const restaurant = await one<any>(
    `SELECT h.id, h.kullanici_adi, h.parola_hash, r.ad, r.slug, r.logo_url, r.aktif_mi, r.abonelik_bitis
     FROM hesaplar h JOIN restoranlar r ON r.id = h.id
     WHERE h.kullanici_adi = $1`,
    [username]
  );
  if (!restaurant || !(await bcrypt.compare(password, restaurant.parola_hash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }

  // Abonelik süresi kontrolü — dolmuşsa otomatik askıya al
  if (new Date(restaurant.abonelik_bitis) < new Date()) {
    if (restaurant.aktif_mi) {
      await one("UPDATE restoranlar SET aktif_mi = FALSE WHERE id = $1", [restaurant.id]);
    }
    return res.status(403).json({ error: "Aboneliğinizin süresi dolmuştur. Lütfen yöneticinizle iletişime geçin." });
  }

  if (!restaurant.aktif_mi) {
    return res.status(403).json({ error: "Hesabınız askıya alınmıştır. Lütfen yönetici ile iletişime geçin." });
  }

  const token = signToken(restaurant.id, "restaurant");
  await kaydetOturum(restaurant.id, token);
  res.json({
    token,
    user: {
      id: restaurant.id,
      username: restaurant.kullanici_adi,
      name: restaurant.ad,
      slug: restaurant.slug,
      logoUrl: restaurant.logo_url,
      role: "restaurant",
    },
  });
});

// GET /api/auth/me  (token doğrulama)
router.get("/me", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Token gerekli" });

  try {
    const { default: jwt } = await import("jsonwebtoken");
    const payload = jwt.verify(token, JWT_SECRET) as {
      id: string;
      role: string;
    };

    if (payload.role === "admin") {
      const admin = await one<any>(
        `SELECT h.id, h.kullanici_adi FROM hesaplar h WHERE h.id = $1`,
        [payload.id]
      );
      if (!admin) return res.status(404).json({ error: "Bulunamadı" });
      return res.json({ id: admin.id, username: admin.kullanici_adi, role: "admin" });
    }

    const restaurant = await one<any>(
      `SELECT h.id, h.kullanici_adi, r.ad, r.slug, r.logo_url
       FROM hesaplar h JOIN restoranlar r ON r.id = h.id WHERE h.id = $1`,
      [payload.id]
    );
    if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });
    res.json({
      id: restaurant.id,
      username: restaurant.kullanici_adi,
      name: restaurant.ad,
      slug: restaurant.slug,
      logoUrl: restaurant.logo_url,
      role: "restaurant",
    });
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
});

// POST /api/auth/logout — oturum kaydini iptal eder (token_hash ile eslestirir)
router.post("/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    await pool.query(
      "UPDATE oturumlar SET iptal_edildi_mi = TRUE WHERE token_hash = $1",
      [hashToken(token)]
    );
  }
  res.json({ message: "Çıkış yapıldı" });
});

export default router;
