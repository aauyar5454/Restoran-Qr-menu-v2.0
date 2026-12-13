import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool, one, many } from "../lib/db.ts";
import { requireRestaurant, type AuthRequest } from "../middleware/auth.ts";
import { validate, productRules, changePasswordRules, reorderRules, talepCreateRules } from "../lib/validate.ts";
import { mapRestaurant, mapCategory, mapProduct, mapCampaign, mapCampaignItem, mapTheme, mapQrCode, mapTalep, mapPayment } from "../lib/mappers.ts";

const router = Router();
router.use(requireRestaurant);

// ─── PROFİL ───────────────────────────────────────────────────────────────────

router.get("/me", async (req: AuthRequest, res) => {
  const row = await one<any>(
    `SELECT r.*, h.kullanici_adi,
            s.ad AS city_ad, i.ad AS district_ad, m.ad AS neighborhood_ad,
            q.id AS qr_id, q.kisa_kod AS qr_kisa_kod, q.durum AS qr_durum,
            q.restoran_id AS qr_restoran_id, q.olusturma_tarihi AS qr_olusturma, q.guncelleme_tarihi AS qr_guncelleme
     FROM restoranlar r
     JOIN hesaplar h ON h.id = r.id
     LEFT JOIN sehirler s ON s.id = r.sehir_id
     LEFT JOIN ilceler i ON i.id = r.ilce_id
     LEFT JOIN mahalleler m ON m.id = r.mahalle_id
     LEFT JOIN qr_kodlari q ON q.restoran_id = r.id
     WHERE r.id = $1`,
    [req.restaurantId]
  );
  if (!row) return res.status(404).json({ error: "Bulunamadı" });

  const theme = await one<any>("SELECT * FROM tema_ayarlari WHERE restoran_id = $1", [req.restaurantId]);

  res.json({
    ...mapRestaurant(row),
    city: row.city_ad ? { name: row.city_ad } : null,
    district: row.district_ad ? { name: row.district_ad } : null,
    neighborhood: row.neighborhood_ad ? { name: row.neighborhood_ad } : null,
    qrCode: row.qr_id
      ? mapQrCode({
          id: row.qr_id, kisa_kod: row.qr_kisa_kod, durum: row.qr_durum,
          restoran_id: row.qr_restoran_id, olusturma_tarihi: row.qr_olusturma, guncelleme_tarihi: row.qr_guncelleme,
        })
      : null,
    themeSettings: theme ? mapTheme(theme) : null,
  });
});

router.patch("/me/password", validate(changePasswordRules), async (req: AuthRequest, res) => {
  const { currentPassword, newPassword } = req.body;

  const hesap = await one<{ parola_hash: string }>("SELECT parola_hash FROM hesaplar WHERE id = $1", [req.restaurantId]);
  if (!hesap) return res.status(404).json({ error: "Bulunamadı" });

  const valid = await bcrypt.compare(currentPassword, hesap.parola_hash);
  if (!valid) return res.status(400).json({ error: "Mevcut şifre hatalı" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query("UPDATE hesaplar SET parola_hash = $1 WHERE id = $2", [passwordHash, req.restaurantId]);
  res.json({ message: "Şifre güncellendi" });
});

// ─── KATEGORİLER ──────────────────────────────────────────────────────────────

router.get("/categories", async (req: AuthRequest, res) => {
  const categories = await many<any>(
    "SELECT * FROM kategoriler WHERE restoran_id = $1 ORDER BY sira ASC",
    [req.restaurantId]
  );
  const products = await many<any>(
    `SELECT u.* FROM urunler u
     JOIN kategoriler k ON k.id = u.kategori_id
     WHERE k.restoran_id = $1
     ORDER BY u.sira ASC`,
    [req.restaurantId]
  );

  const result = categories.map((c) => ({
    ...mapCategory(c),
    products: products.filter((p) => String(p.kategori_id) === String(c.id)).map(mapProduct),
  }));
  res.json(result);
});

router.post("/categories", async (req: AuthRequest, res) => {
  const { name } = req.body;
  const countRow = await one<{ count: string }>("SELECT COUNT(*) FROM kategoriler WHERE restoran_id = $1", [req.restaurantId]);
  const category = await one<any>(
    "INSERT INTO kategoriler (restoran_id, ad, sira) VALUES ($1, $2, $3) RETURNING *",
    [req.restaurantId, name, Number(countRow?.count ?? 0)]
  );
  res.status(201).json(mapCategory(category));
});

router.put("/categories/:id", async (req: AuthRequest, res) => {
  const { name, sortOrder } = req.body;
  const existing = await one("SELECT id FROM kategoriler WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
  if (!existing) return res.status(404).json({ error: "Bulunamadı" });

  const updated = await one<any>(
    "UPDATE kategoriler SET ad = $1, sira = $2 WHERE id = $3 RETURNING *",
    [name, sortOrder, req.params.id]
  );
  res.json(mapCategory(updated));
});

router.delete("/categories/:id", async (req: AuthRequest, res) => {
  const existing = await one("SELECT id FROM kategoriler WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
  if (!existing) return res.status(404).json({ error: "Bulunamadı" });

  await pool.query("DELETE FROM kategoriler WHERE id = $1", [req.params.id]);
  res.json({ message: "Kategori ve içindeki ürünler silindi" });
});

router.patch("/categories/reorder", validate(reorderRules), async (req: AuthRequest, res) => {
  const { items } = req.body as { items: { id: string; sortOrder: number }[] };
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "Geçersiz veri" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const { id, sortOrder } of items) {
      await client.query("UPDATE kategoriler SET sira = $1 WHERE id = $2 AND restoran_id = $3", [sortOrder, id, req.restaurantId]);
    }
    await client.query("COMMIT");
    res.json({ message: "Sıralama güncellendi" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("[categories/reorder] hata:", err);
    res.status(500).json({ error: "Sıralama kaydedilemedi" });
  } finally {
    client.release();
  }
});

// ─── ÜRÜNLER ──────────────────────────────────────────────────────────────────

router.post("/products", validate(productRules), async (req: AuthRequest, res) => {
  try {
    const { categoryId, name, description, price, calories, prepTime, sortOrder, imageUrl } = req.body;

    const category = await one("SELECT id FROM kategoriler WHERE id = $1 AND restoran_id = $2", [categoryId, req.restaurantId]);
    if (!category) return res.status(404).json({ error: "Kategori bulunamadı" });

    const countRow = await one<{ count: string }>("SELECT COUNT(*) FROM urunler WHERE kategori_id = $1", [categoryId]);
    const product = await one<any>(
      `INSERT INTO urunler (kategori_id, restoran_id, ad, aciklama, fiyat, kalori, hazirlanma_suresi, sira, gorsel_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        categoryId, req.restaurantId, name, description ?? null, price,
        calories ? Number(calories) : null, prepTime ? Number(prepTime) : null,
        sortOrder ?? Number(countRow?.count ?? 0), imageUrl || null,
      ]
    );
    res.status(201).json(mapProduct(product));
  } catch (err: any) {
    console.error("[post /products] hata:", err);
    res.status(500).json({ error: err?.message || "Ürün kaydedilemedi" });
  }
});

router.put("/products/:id", validate(productRules), async (req: AuthRequest, res) => {
  try {
    const { name, description, price, calories, prepTime, isAvailable, sortOrder, categoryId, imageUrl } = req.body;

    const product = await one("SELECT id FROM urunler WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
    if (!product) return res.status(404).json({ error: "Bulunamadı" });

    const updated = await one<any>(
      `UPDATE urunler SET
         ad = COALESCE($1, ad),
         aciklama = COALESCE($2, aciklama),
         fiyat = COALESCE($3, fiyat),
         kalori = COALESCE($4, kalori),
         hazirlanma_suresi = COALESCE($5, hazirlanma_suresi),
         stokta_mi = COALESCE($6, stokta_mi),
         sira = COALESCE($7, sira),
         kategori_id = COALESCE($8, kategori_id),
         gorsel_url = COALESCE($9, gorsel_url)
       WHERE id = $10
       RETURNING *`,
      [
        name, description, price,
        calories !== undefined ? Number(calories) : null,
        prepTime !== undefined ? (prepTime ? Number(prepTime) : null) : null,
        isAvailable, sortOrder, categoryId, imageUrl,
        req.params.id,
      ]
    );
    res.json(mapProduct(updated));
  } catch (err: any) {
    console.error("[put /products/:id] hata:", err);
    res.status(500).json({ error: err?.message || "Ürün güncellenemedi" });
  }
});

router.patch("/me/logo", async (req: AuthRequest, res) => {
  const { logoUrl } = req.body;
  await pool.query("UPDATE restoranlar SET logo_url = $1 WHERE id = $2", [logoUrl ?? null, req.restaurantId]);
  res.json({ message: "Logo güncellendi" });
});

router.patch("/products/:id/toggle", async (req: AuthRequest, res) => {
  const product = await one<any>("SELECT * FROM urunler WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
  if (!product) return res.status(404).json({ error: "Bulunamadı" });

  const updated = await one<any>(
    "UPDATE urunler SET stokta_mi = $1 WHERE id = $2 RETURNING *",
    [!product.stokta_mi, req.params.id]
  );
  res.json(mapProduct(updated));
});

router.patch("/products/reorder", validate(reorderRules), async (req: AuthRequest, res) => {
  const { items } = req.body as { items: { id: string; sortOrder: number }[] };
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "Geçersiz veri" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const { id, sortOrder } of items) {
      await client.query("UPDATE urunler SET sira = $1 WHERE id = $2 AND restoran_id = $3", [sortOrder, id, req.restaurantId]);
    }
    await client.query("COMMIT");
    res.json({ message: "Sıralama güncellendi" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("[products/reorder] hata:", err);
    res.status(500).json({ error: "Sıralama kaydedilemedi" });
  } finally {
    client.release();
  }
});

router.delete("/products/:id", async (req: AuthRequest, res) => {
  const product = await one("SELECT id FROM urunler WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
  if (!product) return res.status(404).json({ error: "Bulunamadı" });

  const campaignCountRow = await one<{ count: string }>(
    "SELECT COUNT(*) FROM kampanya_menu_urunleri WHERE urun_id = $1",
    [req.params.id]
  );
  if (Number(campaignCountRow?.count ?? 0) > 0) {
    return res.status(400).json({ error: "Bu ürün bir kampanyaya ekli. Ürünü silmek için önce ilgili kampanyayı silin." });
  }

  try {
    await pool.query("DELETE FROM urunler WHERE id = $1", [req.params.id]);
    res.json({ message: "Ürün silindi" });
  } catch (err) {
    console.error("[delete product] hata:", err);
    res.status(500).json({ error: "Ürün silinemedi" });
  }
});

// ─── KAMPANYA MENÜ ────────────────────────────────────────────────────────────

router.get("/campaigns", async (req: AuthRequest, res) => {
  const campaigns = await many<any>("SELECT * FROM kampanya_menuleri WHERE restoran_id = $1", [req.restaurantId]);
  const items = await many<any>(
    `SELECT kmu.*, u.ad AS urun_ad, u.aciklama AS urun_aciklama, u.fiyat AS urun_fiyat,
            u.gorsel_url AS urun_gorsel_url, u.kategori_id AS urun_kategori_id, u.restoran_id AS urun_restoran_id,
            u.kalori AS urun_kalori, u.hazirlanma_suresi AS urun_hazirlanma_suresi,
            u.stokta_mi AS urun_stokta_mi, u.sira AS urun_sira,
            u.olusturma_tarihi AS urun_olusturma_tarihi, u.guncelleme_tarihi AS urun_guncelleme_tarihi
     FROM kampanya_menu_urunleri kmu
     JOIN urunler u ON u.id = kmu.urun_id
     JOIN kampanya_menuleri k ON k.id = kmu.kampanya_id
     WHERE k.restoran_id = $1`,
    [req.restaurantId]
  );

  const result = campaigns.map((c) => ({
    ...mapCampaign(c),
    items: items
      .filter((i) => String(i.kampanya_id) === String(c.id))
      .map((i) => ({
        ...mapCampaignItem(i),
        product: mapProduct({
          id: i.urun_id, ad: i.urun_ad, aciklama: i.urun_aciklama, fiyat: i.urun_fiyat,
          gorsel_url: i.urun_gorsel_url, kategori_id: i.urun_kategori_id, restoran_id: i.urun_restoran_id,
          kalori: i.urun_kalori, hazirlanma_suresi: i.urun_hazirlanma_suresi, stokta_mi: i.urun_stokta_mi,
          sira: i.urun_sira, olusturma_tarihi: i.urun_olusturma_tarihi, guncelleme_tarihi: i.urun_guncelleme_tarihi,
        }),
      })),
  }));
  res.json(result);
});

router.post("/campaigns", async (req: AuthRequest, res) => {
  const client = await pool.connect();
  try {
    const { name, campaignPrice, items } = req.body;

    const productIds: string[] = items.map((i: { productId: string }) => i.productId);
    const ownedRow = await one<{ count: string }>(
      "SELECT COUNT(*) FROM urunler WHERE id = ANY($1::bigint[]) AND restoran_id = $2",
      [productIds, req.restaurantId]
    );
    if (Number(ownedRow?.count ?? 0) !== productIds.length) {
      return res.status(403).json({ error: "Geçersiz ürün seçimi" });
    }

    await client.query("BEGIN");
    const campaign = await client.query(
      "INSERT INTO kampanya_menuleri (restoran_id, ad, kampanya_fiyati, aktif_mi) VALUES ($1,$2,$3,FALSE) RETURNING *",
      [req.restaurantId, name, campaignPrice]
    );
    const campaignRow = campaign.rows[0];

    for (const item of items as { productId: string; quantity: number }[]) {
      await client.query(
        "INSERT INTO kampanya_menu_urunleri (kampanya_id, urun_id, adet) VALUES ($1,$2,$3)",
        [campaignRow.id, item.productId, item.quantity]
      );
    }

    const activated = await client.query(
      "UPDATE kampanya_menuleri SET aktif_mi = TRUE WHERE id = $1 RETURNING *",
      [campaignRow.id]
    );
    await client.query("COMMIT");

    const itemsResult = await many<any>(
      `SELECT kmu.*, u.* FROM kampanya_menu_urunleri kmu JOIN urunler u ON u.id = kmu.urun_id WHERE kmu.kampanya_id = $1`,
      [campaignRow.id]
    );

    res.status(201).json({
      ...mapCampaign(activated.rows[0]),
      items: itemsResult.map((i) => ({ ...mapCampaignItem(i), product: mapProduct(i) })),
    });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("[post /campaigns] hata:", err);
    res.status(400).json({ error: err?.message || "Kampanya oluşturulamadı" });
  } finally {
    client.release();
  }
});

router.put("/campaigns/:id", async (req: AuthRequest, res) => {
  const client = await pool.connect();
  try {
    const { name, campaignPrice, isActive, items } = req.body;

    const campaign = await one("SELECT id FROM kampanya_menuleri WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
    if (!campaign) return res.status(404).json({ error: "Bulunamadı" });

    if (items?.length) {
      const productIds: string[] = items.map((i: { productId: string }) => i.productId);
      const ownedRow = await one<{ count: string }>(
        "SELECT COUNT(*) FROM urunler WHERE id = ANY($1::bigint[]) AND restoran_id = $2",
        [productIds, req.restaurantId]
      );
      if (Number(ownedRow?.count ?? 0) !== productIds.length) {
        return res.status(403).json({ error: "Geçersiz ürün seçimi" });
      }
    }

    await client.query("BEGIN");
    await client.query("DELETE FROM kampanya_menu_urunleri WHERE kampanya_id = $1", [req.params.id]);
    for (const item of (items ?? []) as { productId: string; quantity: number }[]) {
      await client.query(
        "INSERT INTO kampanya_menu_urunleri (kampanya_id, urun_id, adet) VALUES ($1,$2,$3)",
        [req.params.id, item.productId, item.quantity]
      );
    }

    await client.query("UPDATE kampanya_menuleri SET aktif_mi = FALSE WHERE id = $1", [req.params.id]);
    const updated = await client.query(
      "UPDATE kampanya_menuleri SET ad = $1, kampanya_fiyati = $2, aktif_mi = $3 WHERE id = $4 RETURNING *",
      [name, campaignPrice, isActive ?? true, req.params.id]
    );
    await client.query("COMMIT");

    const itemsResult = await many<any>(
      `SELECT kmu.*, u.* FROM kampanya_menu_urunleri kmu JOIN urunler u ON u.id = kmu.urun_id WHERE kmu.kampanya_id = $1`,
      [req.params.id]
    );

    res.json({
      ...mapCampaign(updated.rows[0]),
      items: itemsResult.map((i) => ({ ...mapCampaignItem(i), product: mapProduct(i) })),
    });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("[put /campaigns/:id] hata:", err);
    res.status(400).json({ error: err?.message || "Kampanya güncellenemedi" });
  } finally {
    client.release();
  }
});

router.delete("/campaigns/:id", async (req: AuthRequest, res) => {
  const campaign = await one("SELECT id FROM kampanya_menuleri WHERE id = $1 AND restoran_id = $2", [req.params.id, req.restaurantId]);
  if (!campaign) return res.status(404).json({ error: "Bulunamadı" });

  await pool.query("DELETE FROM kampanya_menuleri WHERE id = $1", [req.params.id]);
  res.json({ message: "Kampanya silindi" });
});

// ─── TEMA ─────────────────────────────────────────────────────────────────────

router.get("/theme", async (req: AuthRequest, res) => {
  const theme = await one<any>("SELECT * FROM tema_ayarlari WHERE restoran_id = $1", [req.restaurantId]);
  res.json(theme ? mapTheme(theme) : null);
});

router.put("/theme", async (req: AuthRequest, res) => {
  const {
    bgColor, fontFamily,
    categoryBgColor, categoryTextColor, activeCategoryColor,
    cardBgColor, cardBorderColor, cardBorderRadius,
    productNameColor, descriptionColor, priceColor,
    campaignBgColor, campaignBorderColor, presetTheme,
  } = req.body;

  try {
    const existing = await one("SELECT id FROM tema_ayarlari WHERE restoran_id = $1", [req.restaurantId]);

    let theme;
    if (existing) {
      theme = await one<any>(
        `UPDATE tema_ayarlari SET
           arkaplan_rengi = COALESCE($1, arkaplan_rengi),
           yazi_tipi = COALESCE($2, yazi_tipi),
           kategori_arkaplan_rengi = COALESCE($3, kategori_arkaplan_rengi),
           kategori_yazi_rengi = COALESCE($4, kategori_yazi_rengi),
           aktif_kategori_rengi = COALESCE($5, aktif_kategori_rengi),
           kart_arkaplan_rengi = COALESCE($6, kart_arkaplan_rengi),
           kart_kenarlik_rengi = COALESCE($7, kart_kenarlik_rengi),
           kart_kenarlik_radius = COALESCE($8, kart_kenarlik_radius),
           urun_adi_rengi = COALESCE($9, urun_adi_rengi),
           aciklama_rengi = COALESCE($10, aciklama_rengi),
           fiyat_rengi = COALESCE($11, fiyat_rengi),
           kampanya_arkaplan_rengi = COALESCE($12, kampanya_arkaplan_rengi),
           kampanya_kenarlik_rengi = COALESCE($13, kampanya_kenarlik_rengi),
           hazir_tema = $14
         WHERE restoran_id = $15
         RETURNING *`,
        [
          bgColor, fontFamily,
          categoryBgColor, categoryTextColor, activeCategoryColor,
          cardBgColor, cardBorderColor,
          cardBorderRadius !== undefined ? Number(cardBorderRadius) : undefined,
          productNameColor, descriptionColor, priceColor,
          campaignBgColor, campaignBorderColor, presetTheme ?? null,
          req.restaurantId,
        ]
      );
    } else {
      theme = await one<any>(
        `INSERT INTO tema_ayarlari (
           restoran_id, arkaplan_rengi, yazi_tipi,
           kategori_arkaplan_rengi, kategori_yazi_rengi, aktif_kategori_rengi,
           kart_arkaplan_rengi, kart_kenarlik_rengi, kart_kenarlik_radius,
           urun_adi_rengi, aciklama_rengi, fiyat_rengi,
           kampanya_arkaplan_rengi, kampanya_kenarlik_rengi, hazir_tema
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING *`,
        [
          req.restaurantId, bgColor ?? "#ffffff", fontFamily ?? "inter",
          categoryBgColor ?? "#f3f4f6", categoryTextColor ?? "#111827", activeCategoryColor ?? "#3b82f6",
          cardBgColor ?? "#ffffff", cardBorderColor ?? "#e5e7eb", cardBorderRadius ? Number(cardBorderRadius) : 8,
          productNameColor ?? "#111827", descriptionColor ?? "#6b7280", priceColor ?? "#ef4444",
          campaignBgColor ?? "#fef3c7", campaignBorderColor ?? "#f59e0b", presetTheme ?? null,
        ]
      );
    }

    res.json(mapTheme(theme));
  } catch (err) {
    console.error("Theme save error:", err);
    res.status(500).json({ error: "Tema kaydedilemedi" });
  }
});

// ─── ÖDEME GEÇMİŞİ ────────────────────────────────────────────────────────────

router.get("/odemeler", async (req: AuthRequest, res) => {
  const odemeler = await many<any>(
    "SELECT * FROM odemeler WHERE restoran_id = $1 ORDER BY odeme_tarihi DESC",
    [req.restaurantId]
  );
  res.json(odemeler.map(mapPayment));
});

// ─── TALEPLER ─────────────────────────────────────────────────────────────────

router.get("/talepler", async (req: AuthRequest, res) => {
  const talepler = await many<any>(
    "SELECT * FROM talepler WHERE restoran_id = $1 ORDER BY olusturma_tarihi DESC",
    [req.restaurantId]
  );
  res.json(talepler.map(mapTalep));
});

router.post("/talepler", validate(talepCreateRules), async (req: AuthRequest, res) => {
  const { subject, description } = req.body;
  const talep = await one<any>(
    "INSERT INTO talepler (restoran_id, konu, aciklama) VALUES ($1,$2,$3) RETURNING *",
    [req.restaurantId, subject, description]
  );
  res.status(201).json(mapTalep(talep));
});

export default router;
