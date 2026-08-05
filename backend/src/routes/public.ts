import { Router } from "express";
import { prisma } from "../lib/prisma.ts";
import { FRONTEND_URL } from "../lib/config.ts";

const router = Router();

// QR kod yönlendirme: /q/:shortCode
router.get("/q/:shortCode", async (req, res) => {
  const { shortCode } = req.params;

  const qr = await prisma.qrCode.findUnique({
    where: { shortCode },
    include: {
      restaurant: { select: { slug: true, isActive: true, subscriptionEnd: true } },
    },
  });

  if (!qr || !qr.restaurant) {
    return res.status(404).json({ error: "QR kod geçersiz veya henüz atanmamış" });
  }

  const { restaurant } = qr;

  // Abonelik süresi dolmuş veya hesap askıya alınmışsa suspended'a yönlendir
  const subscriptionExpired = new Date(restaurant.subscriptionEnd) < new Date();
  if (!restaurant.isActive || subscriptionExpired) {
    return res.redirect(`${FRONTEND_URL}/suspended`);
  }

  res.redirect(`${FRONTEND_URL}/menu/${restaurant.slug}`);
});

// Menü görüntüleme: /menu/:slug
router.get("/menu/:slug", async (req, res) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: req.params.slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      isActive: true,
      subscriptionEnd: true,
      city: { select: { name: true } },
      categories: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          products: {
            where: { isAvailable: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      },
      campaignMenus: {
        where: { isActive: true },
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, imageUrl: true } },
            },
          },
        },
      },
      themeSettings: true,
    },
  });

  if (!restaurant) return res.status(404).json({ error: "Menü bulunamadı" });

  // Abonelik süresi dolmuşsa otomatik askıya al
  if (restaurant.isActive && new Date(restaurant.subscriptionEnd) < new Date()) {
    await prisma.restaurant.update({ where: { slug: req.params.slug }, data: { isActive: false } });
    restaurant.isActive = false;
  }

  if (!restaurant.isActive) return res.status(403).json({ error: "Bu işletmenin menüsü geçici olarak durdurulmuştur" });

  res.json(restaurant);
});

export default router;
