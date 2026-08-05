import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.ts";
import { signToken } from "../middleware/auth.ts";
import { JWT_SECRET } from "../lib/config.ts";

const router = Router();

// POST /api/auth/admin/login
router.post("/admin/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Kullanıcı adı ve şifre gerekli" });
  }

  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }

  const token = signToken(admin.id, "admin");
  res.json({ token, user: { id: admin.id, username: admin.username, role: "admin" } });
});

// POST /api/auth/restaurant/login
router.post("/restaurant/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Kullanıcı adı ve şifre gerekli" });
  }

  const restaurant = await prisma.restaurant.findUnique({ where: { username } });
  if (!restaurant || !(await bcrypt.compare(password, restaurant.passwordHash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }
  // Abonelik süresi kontrolü — dolmuşsa otomatik askıya al
  if (new Date(restaurant.subscriptionEnd) < new Date()) {
    if (restaurant.isActive) {
      await prisma.restaurant.update({ where: { id: restaurant.id }, data: { isActive: false } });
    }
    return res.status(403).json({ error: "Aboneliğinizin süresi dolmuştur. Lütfen yöneticinizle iletişime geçin." });
  }

  if (!restaurant.isActive) {
    return res.status(403).json({ error: "Hesabınız askıya alınmıştır. Lütfen yönetici ile iletişime geçin." });
  }

  const token = signToken(restaurant.id, "restaurant");
  res.json({
    token,
    user: {
      id: restaurant.id,
      username: restaurant.username,
      name: restaurant.name,
      slug: restaurant.slug,
      logoUrl: restaurant.logoUrl,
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
      const admin = await prisma.admin.findUnique({ where: { id: payload.id } });
      if (!admin) return res.status(404).json({ error: "Bulunamadı" });
      return res.json({ id: admin.id, username: admin.username, role: "admin" });
    }

    const restaurant = await prisma.restaurant.findUnique({ where: { id: payload.id } });
    if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });
    res.json({
      id: restaurant.id,
      username: restaurant.username,
      name: restaurant.name,
      slug: restaurant.slug,
      logoUrl: restaurant.logoUrl,
      role: "restaurant",
    });
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
});

export default router;
