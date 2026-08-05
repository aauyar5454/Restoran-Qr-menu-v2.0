import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.ts";
import { requireRestaurant, type AuthRequest } from "../middleware/auth.ts";
import { validate, productRules, changePasswordRules, reorderRules } from "../lib/validate.ts";

const router = Router();
router.use(requireRestaurant);

// ─── PROFİL ───────────────────────────────────────────────────────────────────

router.get("/me", async (req: AuthRequest, res) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: req.restaurantId },
    include: {
      qrCode: true,
      city: { select: { name: true } },
      district: { select: { name: true } },
      neighborhood: { select: { name: true } },
      themeSettings: true,
    },
  });
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });
  const { passwordHash, ...safe } = restaurant;
  res.json(safe);
});

router.patch("/me/password", validate(changePasswordRules), async (req: AuthRequest, res) => {
  const { currentPassword, newPassword } = req.body;

  const restaurant = await prisma.restaurant.findUnique({ where: { id: req.restaurantId } });
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });

  const valid = await bcrypt.compare(currentPassword, restaurant.passwordHash);
  if (!valid) return res.status(400).json({ error: "Mevcut şifre hatalı" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.restaurant.update({ where: { id: req.restaurantId }, data: { passwordHash } });
  res.json({ message: "Şifre güncellendi" });
});

// ─── KATEGORİLER ──────────────────────────────────────────────────────────────

router.get("/categories", async (req: AuthRequest, res) => {
  const categories = await prisma.category.findMany({
    where: { restaurantId: req.restaurantId },
    orderBy: { sortOrder: "asc" },
    include: {
      products: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  res.json(categories);
});

router.post("/categories", async (req: AuthRequest, res) => {
  const { name } = req.body;
  const count = await prisma.category.count({ where: { restaurantId: req.restaurantId } });
  const category = await prisma.category.create({
    data: { name, restaurantId: req.restaurantId!, sortOrder: count },
  });
  res.status(201).json(category);
});

router.put("/categories/:id", async (req: AuthRequest, res) => {
  const { name, sortOrder } = req.body;
  const category = await prisma.category.findFirst({
    where: { id: req.params.id, restaurantId: req.restaurantId },
  });
  if (!category) return res.status(404).json({ error: "Bulunamadı" });

  const updated = await prisma.category.update({
    where: { id: req.params.id },
    data: { name, sortOrder },
  });
  res.json(updated);
});

router.delete("/categories/:id", async (req: AuthRequest, res) => {
  const category = await prisma.category.findFirst({
    where: { id: req.params.id, restaurantId: req.restaurantId },
  });
  if (!category) return res.status(404).json({ error: "Bulunamadı" });

  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ message: "Kategori ve içindeki ürünler silindi" });
});

router.patch("/categories/reorder", validate(reorderRules), async (req: AuthRequest, res) => {
  const { items } = req.body as { items: { id: string; sortOrder: number }[] };
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "Geçersiz veri" });

  try {
    await prisma.$transaction(
      items.map(({ id, sortOrder }) =>
        prisma.category.updateMany({
          where: { id, restaurantId: req.restaurantId },
          data: { sortOrder },
        })
      )
    );
    res.json({ message: "Sıralama güncellendi" });
  } catch (err) {
    console.error("[categories/reorder] hata:", err);
    res.status(500).json({ error: "Sıralama kaydedilemedi" });
  }
});

// ─── ÜRÜNLER ──────────────────────────────────────────────────────────────────

router.post("/products", validate(productRules), async (req: AuthRequest, res) => {
  try {
    const { categoryId, name, description, price, calories, prepTime, sortOrder, imageUrl } = req.body;

    const category = await prisma.category.findFirst({
      where: { id: categoryId, restaurantId: req.restaurantId },
    });
    if (!category) return res.status(404).json({ error: "Kategori bulunamadı" });

    const count = await prisma.product.count({ where: { categoryId } });
    const product = await prisma.product.create({
      data: {
        categoryId,
        restaurantId: req.restaurantId!,
        name,
        description,
        price,
        calories: calories ? Number(calories) : null,
        prepTime: prepTime ? Number(prepTime) : null,
        sortOrder: sortOrder ?? count,
        imageUrl: imageUrl || null,
      },
    });
    res.status(201).json(product);
  } catch (err: any) {
    console.error("[post /products] hata:", err);
    res.status(500).json({ error: err?.message || "Ürün kaydedilemedi" });
  }
});

router.put("/products/:id", validate(productRules), async (req: AuthRequest, res) => {
  try {
    const { name, description, price, calories, prepTime, isAvailable, sortOrder, categoryId, imageUrl } = req.body;

    const product = await prisma.product.findFirst({
      where: { id: req.params.id, restaurantId: req.restaurantId },
    });
    if (!product) return res.status(404).json({ error: "Bulunamadı" });

    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        name, description, price,
        calories: calories !== undefined ? Number(calories) : undefined,
        prepTime: prepTime !== undefined ? (prepTime ? Number(prepTime) : null) : undefined,
        isAvailable, sortOrder, categoryId,
        imageUrl: imageUrl !== undefined ? imageUrl : undefined,
      },
    });
    res.json(updated);
  } catch (err: any) {
    console.error("[put /products/:id] hata:", err);
    res.status(500).json({ error: err?.message || "Ürün güncellenemedi" });
  }
});

router.patch("/me/logo", async (req: AuthRequest, res) => {
  const { logoUrl } = req.body;
  await prisma.restaurant.update({ where: { id: req.restaurantId }, data: { logoUrl: logoUrl ?? null } });
  res.json({ message: "Logo güncellendi" });
});

router.patch("/products/:id/toggle", async (req: AuthRequest, res) => {
  const product = await prisma.product.findFirst({
    where: { id: req.params.id, restaurantId: req.restaurantId },
  });
  if (!product) return res.status(404).json({ error: "Bulunamadı" });

  const updated = await prisma.product.update({
    where: { id: req.params.id },
    data: { isAvailable: !product.isAvailable },
  });
  res.json(updated);
});

router.patch("/products/reorder", validate(reorderRules), async (req: AuthRequest, res) => {
  const { items } = req.body as { items: { id: string; sortOrder: number }[] };
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "Geçersiz veri" });

  try {
    await prisma.$transaction(
      items.map(({ id, sortOrder }) =>
        prisma.product.updateMany({
          where: { id, restaurantId: req.restaurantId },
          data: { sortOrder },
        })
      )
    );
    res.json({ message: "Sıralama güncellendi" });
  } catch (err) {
    console.error("[products/reorder] hata:", err);
    res.status(500).json({ error: "Sıralama kaydedilemedi" });
  }
});

router.delete("/products/:id", async (req: AuthRequest, res) => {
  const product = await prisma.product.findFirst({
    where: { id: req.params.id, restaurantId: req.restaurantId },
  });
  if (!product) return res.status(404).json({ error: "Bulunamadı" });

  const campaignCount = await prisma.campaignMenuItem.count({ where: { productId: req.params.id } });
  if (campaignCount > 0) {
    return res.status(400).json({ error: "Bu ürün bir kampanyaya ekli. Ürünü silmek için önce ilgili kampanyayı silin." });
  }

  try {
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ message: "Ürün silindi" });
  } catch (err) {
    console.error("[delete product] hata:", err);
    res.status(500).json({ error: "Ürün silinemedi" });
  }
});

// ─── KAMPANYA MENÜ ────────────────────────────────────────────────────────────

router.get("/campaigns", async (req: AuthRequest, res) => {
  const campaigns = await prisma.campaignMenu.findMany({
    where: { restaurantId: req.restaurantId },
    include: {
      items: { include: { product: true } },
    },
  });
  res.json(campaigns);
});

router.post("/campaigns", async (req: AuthRequest, res) => {
  try {
    const { name, campaignPrice, items } = req.body;

    // Tenant izolasyonu: tüm ürünlerin bu restorana ait olduğunu doğrula
    const productIds: string[] = items.map((i: { productId: string }) => i.productId);
    const ownedCount = await prisma.product.count({
      where: { id: { in: productIds }, restaurantId: req.restaurantId },
    });
    if (ownedCount !== productIds.length) {
      return res.status(403).json({ error: "Geçersiz ürün seçimi" });
    }

    const campaign = await prisma.campaignMenu.create({
      data: {
        restaurantId: req.restaurantId!,
        name,
        campaignPrice,
        items: {
          create: items.map((item: { productId: string; quantity: number }) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: { include: { product: true } } },
    });
    res.status(201).json(campaign);
  } catch (err: any) {
    console.error("[post /campaigns] hata:", err);
    res.status(500).json({ error: "Kampanya oluşturulamadı" });
  }
});

router.put("/campaigns/:id", async (req: AuthRequest, res) => {
  try {
    const { name, campaignPrice, isActive, items } = req.body;

    const campaign = await prisma.campaignMenu.findFirst({
      where: { id: req.params.id, restaurantId: req.restaurantId },
    });
    if (!campaign) return res.status(404).json({ error: "Bulunamadı" });

    // Tenant izolasyonu: güncellenen ürünlerin de bu restorana ait olduğunu doğrula
    if (items?.length) {
      const productIds: string[] = items.map((i: { productId: string }) => i.productId);
      const ownedCount = await prisma.product.count({
        where: { id: { in: productIds }, restaurantId: req.restaurantId },
      });
      if (ownedCount !== productIds.length) {
        return res.status(403).json({ error: "Geçersiz ürün seçimi" });
      }
    }

    await prisma.campaignMenuItem.deleteMany({ where: { campaignId: req.params.id } });

    const updated = await prisma.campaignMenu.update({
      where: { id: req.params.id },
      data: {
        name, campaignPrice, isActive,
        items: {
          create: items?.map((item: { productId: string; quantity: number }) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: { include: { product: true } } },
    });
    res.json(updated);
  } catch (err: any) {
    console.error("[put /campaigns/:id] hata:", err);
    res.status(500).json({ error: "Kampanya güncellenemedi" });
  }
});

router.delete("/campaigns/:id", async (req: AuthRequest, res) => {
  const campaign = await prisma.campaignMenu.findFirst({
    where: { id: req.params.id, restaurantId: req.restaurantId },
  });
  if (!campaign) return res.status(404).json({ error: "Bulunamadı" });

  await prisma.campaignMenu.delete({ where: { id: req.params.id } });
  res.json({ message: "Kampanya silindi" });
});

// ─── TEMA ─────────────────────────────────────────────────────────────────────

router.get("/theme", async (req: AuthRequest, res) => {
  const theme = await prisma.themeSettings.findUnique({
    where: { restaurantId: req.restaurantId },
  });
  res.json(theme);
});

router.put("/theme", async (req: AuthRequest, res) => {
  const {
    bgColor, bgType, bgImageUrl, bgPattern, fontFamily,
    categoryBgColor, categoryTextColor, activeCategoryColor,
    cardBgColor, cardBorderColor, cardBorderRadius,
    productNameColor, descriptionColor, priceColor,
    campaignBgColor, campaignBorderColor, presetTheme,
  } = req.body;

  const data = {
    bgColor, bgType, bgImageUrl, bgPattern, fontFamily,
    categoryBgColor, categoryTextColor, activeCategoryColor,
    cardBgColor, cardBorderColor,
    cardBorderRadius: cardBorderRadius !== undefined ? Number(cardBorderRadius) : undefined,
    productNameColor, descriptionColor, priceColor,
    campaignBgColor, campaignBorderColor, presetTheme,
  };

  try {
    const theme = await prisma.themeSettings.upsert({
      where: { restaurantId: req.restaurantId },
      update: data,
      create: { restaurantId: req.restaurantId!, ...data },
    });
    res.json(theme);
  } catch (err) {
    console.error("Theme save error:", err);
    res.status(500).json({ error: "Tema kaydedilemedi" });
  }
});

export default router;
