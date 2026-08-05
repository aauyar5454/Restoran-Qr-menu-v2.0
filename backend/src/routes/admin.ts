import { Router } from "express";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { prisma } from "../lib/prisma.ts";
import { requireAdmin, type AuthRequest } from "../middleware/auth.ts";
import { JWT_SECRET } from "../lib/config.ts";
import { validate, restaurantCreateRules, resetPasswordRules, subscriptionRules, paginationRules } from "../lib/validate.ts";

const router = Router();
router.use(requireAdmin);

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

router.get("/dashboard", async (_req, res) => {
  const now = new Date();
  const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

  const [total, active, inactive, expiringSoon, recent] = await Promise.all([
    prisma.restaurant.count(),
    prisma.restaurant.count({ where: { isActive: true } }),
    prisma.restaurant.count({ where: { isActive: false } }),
    prisma.restaurant.findMany({
      where: {
        isActive: true,
        subscriptionEnd: { lte: in15Days, gte: now },
      },
      select: {
        id: true,
        name: true,
        ownerName: true,
        phone: true,
        subscriptionEnd: true,
      },
      orderBy: { subscriptionEnd: "asc" },
    }),
    prisma.restaurant.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        ownerName: true,
        isActive: true,
        createdAt: true,
        city: { select: { name: true } },
        district: { select: { name: true } },
      },
    }),
  ]);

  const expiringSoonWithDays = expiringSoon.map((r) => ({
    ...r,
    daysLeft: Math.ceil((new Date(r.subscriptionEnd).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
  }));

  res.json({ total, active, inactive, expiringSoon: expiringSoonWithDays, recent });
});

// ─── LOKASYON ─────────────────────────────────────────────────────────────────

router.get("/cities", async (_req, res) => {
  const cities = await prisma.city.findMany({ orderBy: { name: "asc" } });
  res.json(cities);
});

router.get("/cities/:cityId/districts", async (req, res) => {
  const districts = await prisma.district.findMany({
    where: { cityId: Number(req.params.cityId) },
    orderBy: { name: "asc" },
  });
  res.json(districts);
});

router.get("/districts/:districtId/neighborhoods", async (req, res) => {
  const neighborhoods = await prisma.neighborhood.findMany({
    where: { districtId: Number(req.params.districtId) },
    orderBy: { name: "asc" },
  });
  res.json(neighborhoods);
});

// ─── RESTORAN LİSTESİ ─────────────────────────────────────────────────────────

router.get("/restaurants", validate(paginationRules), async (req, res) => {
  const { search, cityId, districtId, status, page = "1", limit = "20" } = req.query as Record<string, string>;

  const where: Record<string, unknown> = {};
  if (search) where.name = { contains: search, mode: "insensitive" };
  if (cityId) where.cityId = Number(cityId);
  if (districtId) where.districtId = Number(districtId);
  if (status === "active") where.isActive = true;
  if (status === "inactive") where.isActive = false;

  const safeLimit = Math.min(Number(limit) || 20, 100);
  const skip = (Number(page) - 1) * safeLimit;

  const [restaurants, total] = await Promise.all([
    prisma.restaurant.findMany({
      where,
      skip,
      take: safeLimit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        ownerName: true,
        phone: true,
        email: true,
        slug: true,
        isActive: true,
        subscriptionStart: true,
        subscriptionEnd: true,
        city: { select: { name: true } },
        district: { select: { name: true } },
        qrCode: { select: { shortCode: true, status: true } },
        createdAt: true,
      },
    }),
    prisma.restaurant.count({ where }),
  ]);

  res.json({ restaurants, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// ─── RESTORAN DETAY ───────────────────────────────────────────────────────────

router.get("/restaurants/:id", async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: req.params.id },
    include: {
      city: true,
      district: true,
      neighborhood: true,
      qrCode: true,
    },
  });
  if (!restaurant) return res.status(404).json({ error: "Restoran bulunamadı" });
  const { passwordHash, ...safe } = restaurant;
  res.json(safe);
});

// ─── RESTORAN EKLE ────────────────────────────────────────────────────────────

router.post("/restaurants", validate(restaurantCreateRules), async (req, res) => {
  const {
    name, ownerName, phone, email, username, password,
    cityId, districtId, neighborhoodId, streetAddress, latitude, longitude, fullAddress,
    subscriptionStart, subscriptionEnd,
    qrShortCode,
  } = req.body;

  // Slug üret
  const baseSlug = name
    .toLowerCase()
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  // Çakışma varsa -2, -3 ... ekle
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (await prisma.restaurant.findUnique({ where: { slug: uniqueSlug } })) {
    uniqueSlug = `${baseSlug}-${counter}`;
    counter++;
  }

  // QR kod kontrolü
  if (qrShortCode) {
    const qr = await prisma.qrCode.findUnique({ where: { shortCode: qrShortCode } });
    if (!qr) return res.status(400).json({ error: "Bu QR kod bulunamadı" });
    if (qr.status !== "AVAILABLE") return res.status(400).json({ error: "Bu QR kod zaten kullanımda" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const subStart = subscriptionStart ? new Date(subscriptionStart) : new Date();
  const subEnd = subscriptionEnd
    ? new Date(subscriptionEnd)
    : new Date(subStart.getTime() + 365 * 24 * 60 * 60 * 1000);

  const restaurant = await prisma.restaurant.create({
    data: {
      name,
      slug: uniqueSlug,
      ownerName,
      phone,
      email,
      username,
      passwordHash,
      cityId: cityId ? Number(cityId) : null,
      districtId: districtId ? Number(districtId) : null,
      neighborhoodId: neighborhoodId ? Number(neighborhoodId) : null,
      streetAddress,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      fullAddress,
      subscriptionStart: subStart,
      subscriptionEnd: subEnd,
      themeSettings: { create: {} },
    },
  });

  // QR kodu restorана bağla
  if (qrShortCode) {
    await prisma.qrCode.update({
      where: { shortCode: qrShortCode },
      data: { restaurantId: restaurant.id, status: "ASSIGNED" },
    });
  }

  const { passwordHash: _, ...safe } = restaurant;
  res.status(201).json(safe);
});

// ─── RESTORAN GÜNCELLE ────────────────────────────────────────────────────────

router.put("/restaurants/:id", async (req, res) => {
  const {
    name, ownerName, phone, email,
    cityId, districtId, neighborhoodId, streetAddress,
    latitude, longitude, fullAddress,
  } = req.body;

  const restaurant = await prisma.restaurant.update({
    where: { id: req.params.id },
    data: {
      name, ownerName, phone, email,
      cityId: cityId ? Number(cityId) : null,
      districtId: districtId ? Number(districtId) : null,
      neighborhoodId: neighborhoodId ? Number(neighborhoodId) : null,
      streetAddress, latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null, fullAddress,
    },
  });

  const { passwordHash, ...safe } = restaurant;
  res.json(safe);
});

// ─── ABONELİK YENİLE ──────────────────────────────────────────────────────────

router.patch("/restaurants/:id/subscription", validate(subscriptionRules), async (req, res) => {
  const { subscriptionEnd } = req.body;
  const restaurant = await prisma.restaurant.update({
    where: { id: req.params.id },
    data: { subscriptionEnd: new Date(subscriptionEnd), isActive: true },
  });
  const { passwordHash, ...safe } = restaurant;
  res.json(safe);
});

// ─── HESABI ASKIYA AL / AKTİF ET ─────────────────────────────────────────────

router.patch("/restaurants/:id/toggle-active", async (req, res) => {
  const current = await prisma.restaurant.findUnique({
    where: { id: req.params.id },
    select: { isActive: true },
  });
  if (!current) return res.status(404).json({ error: "Bulunamadı" });

  const restaurant = await prisma.restaurant.update({
    where: { id: req.params.id },
    data: { isActive: !current.isActive },
  });
  const { passwordHash, ...safe } = restaurant;
  res.json(safe);
});

// ─── ŞİFRE SIFIRLA ───────────────────────────────────────────────────────────

router.patch("/restaurants/:id/reset-password", validate(resetPasswordRules), async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword) return res.status(400).json({ error: "Yeni şifre gerekli" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.restaurant.update({ where: { id: req.params.id }, data: { passwordHash } });
  res.json({ message: "Şifre başarıyla sıfırlandı" });
});

// ─── GHOST LOGIN ──────────────────────────────────────────────────────────────

router.post("/restaurants/:id/ghost-login", async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({ where: { id: req.params.id } });
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });

  const { default: jwt } = await import("jsonwebtoken");
  const token = jwt.sign(
    { id: restaurant.id, role: "restaurant", ghost: true },
    JWT_SECRET,
    { expiresIn: "2h" }
  );
  res.json({
    token,
    user: { id: restaurant.id, username: restaurant.username, name: restaurant.name, slug: restaurant.slug, role: "restaurant" },
  });
});

// ─── KALICI SİL ───────────────────────────────────────────────────────────────

router.delete("/restaurants/:id", async (req, res) => {
  const id = String(req.params.id);
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      include: { qrCode: true },
    });
    if (!restaurant) return res.status(404).json({ error: "Restoran bulunamadı" });

    console.log("[DELETE restaurant] id:", id, "qrCode:", restaurant.qrCode?.shortCode ?? "yok");

    if (restaurant.qrCode) {
      await prisma.qrCode.update({
        where: { shortCode: restaurant.qrCode.shortCode },
        data: { status: "CANCELLED", restaurantId: null },
      });
      console.log("[DELETE restaurant] QR iptal edildi:", restaurant.qrCode.shortCode);
    }

    await prisma.restaurant.delete({ where: { id } });
    res.json({ message: "Restoran kalıcı olarak silindi" });
  } catch (err) {
    console.error("[DELETE restaurant] HATA:", err);
    res.status(500).json({ error: "Silme işlemi başarısız" });
  }
});

// ─── QR KODU DEĞİŞTİR ────────────────────────────────────────────────────────

router.patch("/restaurants/:id/assign-qr", async (req, res) => {
  const { qrShortCode } = req.body;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: req.params.id },
    include: { qrCode: true },
  });
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });

  const newQr = await prisma.qrCode.findUnique({ where: { shortCode: qrShortCode } });
  if (!newQr) return res.status(400).json({ error: "QR kod bulunamadı" });
  if (newQr.status !== "AVAILABLE") return res.status(400).json({ error: "Bu QR kod kullanımda" });

  // Eski kodu serbest bırak
  if (restaurant.qrCode) {
    await prisma.qrCode.update({
      where: { id: restaurant.qrCode.id },
      data: { restaurantId: null, status: "AVAILABLE" },
    });
  }

  await prisma.qrCode.update({
    where: { shortCode: qrShortCode },
    data: { restaurantId: restaurant.id, status: "ASSIGNED" },
  });

  res.json({ message: "QR kod başarıyla atandı" });
});

// ─── QR HAVUZU ────────────────────────────────────────────────────────────────

router.get("/qr-pool", async (req, res) => {
  const { status, page = "1", limit = "50" } = req.query as Record<string, string>;

  const where: Record<string, unknown> = {};
  if (status) where.status = status.toUpperCase();

  const skip = (Number(page) - 1) * Number(limit);

  const [codes, total, stats] = await Promise.all([
    prisma.qrCode.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { createdAt: "desc" },
      include: { restaurant: { select: { name: true, slug: true } } },
    }),
    prisma.qrCode.count({ where }),
    prisma.qrCode.groupBy({ by: ["status"], _count: true }),
  ]);

  const statMap = { AVAILABLE: 0, ASSIGNED: 0, CANCELLED: 0 };
  for (const s of stats) statMap[s.status] = s._count;

  res.json({ codes, total, page: Number(page), pages: Math.ceil(total / Number(limit)), stats: statMap });
});

router.post("/qr-pool/generate", async (req, res) => {
  const { count = 10 } = req.body;
  if (count < 1 || count > 500) return res.status(400).json({ error: "1-500 arası bir değer girin" });

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const generateCode = () => Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");

  const created = [];
  for (let i = 0; i < count; i++) {
    let shortCode: string;
    let exists = true;
    do {
      shortCode = generateCode();
      exists = !!(await prisma.qrCode.findUnique({ where: { shortCode } }));
    } while (exists);

    const qr = await prisma.qrCode.create({ data: { shortCode } });
    created.push(qr);
  }

  res.status(201).json({ created: created.length, codes: created });
});

router.patch("/qr-pool/:id/cancel", async (req, res) => {
  await prisma.qrCode.update({
    where: { id: req.params.id },
    data: { status: "CANCELLED", restaurantId: null },
  });
  res.json({ message: "QR kod iptal edildi" });
});

export default router;
