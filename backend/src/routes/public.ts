import { Router } from "express";
import { pool, one, many } from "../lib/db.ts";
import { FRONTEND_URL } from "../lib/config.ts";
import { mapCategory, mapProduct, mapCampaign, mapCampaignItem, mapTheme } from "../lib/mappers.ts";

const router = Router();

// QR kod yönlendirme: /q/:shortCode
router.get("/q/:shortCode", async (req, res) => {
  const { shortCode } = req.params;

  const qr = await one<any>(
    `SELECT q.*, r.slug AS restoran_slug, r.aktif_mi AS restoran_aktif_mi, r.abonelik_bitis AS restoran_abonelik_bitis
     FROM qr_kodlari q LEFT JOIN restoranlar r ON r.id = q.restoran_id
     WHERE q.kisa_kod = $1`,
    [shortCode]
  );

  if (!qr || !qr.restoran_slug) {
    return res.status(404).json({ error: "QR kod geçersiz veya henüz atanmamış" });
  }

  const subscriptionExpired = new Date(qr.restoran_abonelik_bitis) < new Date();
  if (!qr.restoran_aktif_mi || subscriptionExpired) {
    return res.redirect(`${FRONTEND_URL}/suspended`);
  }

  res.redirect(`${FRONTEND_URL}/menu/${qr.restoran_slug}`);
});

// Menü görüntüleme: /menu/:slug
router.get("/menu/:slug", async (req, res) => {
  const restaurant = await one<any>(
    `SELECT r.id, r.ad, r.slug, r.logo_url, r.aktif_mi, r.abonelik_bitis, s.ad AS city_ad
     FROM restoranlar r LEFT JOIN sehirler s ON s.id = r.sehir_id
     WHERE r.slug = $1`,
    [req.params.slug]
  );

  if (!restaurant) return res.status(404).json({ error: "Menü bulunamadı" });

  // Abonelik süresi dolmuşsa otomatik askıya al
  if (restaurant.aktif_mi && new Date(restaurant.abonelik_bitis) < new Date()) {
    await pool.query("UPDATE restoranlar SET aktif_mi = FALSE WHERE slug = $1", [req.params.slug]);
    restaurant.aktif_mi = false;
  }

  if (!restaurant.aktif_mi) return res.status(403).json({ error: "Bu işletmenin menüsü geçici olarak durdurulmuştur" });

  const [categories, products, campaigns, campaignItems, theme] = await Promise.all([
    many<any>("SELECT * FROM kategoriler WHERE restoran_id = $1 AND aktif_mi = TRUE ORDER BY sira ASC", [restaurant.id]),
    many<any>("SELECT * FROM urunler WHERE restoran_id = $1 AND stokta_mi = TRUE ORDER BY sira ASC", [restaurant.id]),
    many<any>("SELECT * FROM kampanya_menuleri WHERE restoran_id = $1 AND aktif_mi = TRUE", [restaurant.id]),
    many<any>(
      `SELECT kmu.*, u.id AS urun_id, u.ad AS urun_ad, u.gorsel_url AS urun_gorsel_url
       FROM kampanya_menu_urunleri kmu
       JOIN urunler u ON u.id = kmu.urun_id
       JOIN kampanya_menuleri k ON k.id = kmu.kampanya_id
       WHERE k.restoran_id = $1`,
      [restaurant.id]
    ),
    one<any>("SELECT * FROM tema_ayarlari WHERE restoran_id = $1", [restaurant.id]),
  ]);

  res.json({
    id: String(restaurant.id),
    name: restaurant.ad,
    slug: restaurant.slug,
    logoUrl: restaurant.logo_url,
    isActive: restaurant.aktif_mi,
    subscriptionEnd: restaurant.abonelik_bitis,
    city: restaurant.city_ad ? { name: restaurant.city_ad } : null,
    categories: categories.map((c) => ({
      ...mapCategory(c),
      products: products.filter((p) => String(p.kategori_id) === String(c.id)).map(mapProduct),
    })),
    campaignMenus: campaigns.map((c) => ({
      ...mapCampaign(c),
      items: campaignItems
        .filter((i) => String(i.kampanya_id) === String(c.id))
        .map((i) => ({
          ...mapCampaignItem(i),
          product: { id: String(i.urun_id), name: i.urun_ad, imageUrl: i.urun_gorsel_url },
        })),
    })),
    themeSettings: theme ? mapTheme(theme) : null,
  });
});

export default router;
