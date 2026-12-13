import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool, one, many } from "../lib/db.ts";
import { requireAdmin, type AuthRequest } from "../middleware/auth.ts";
import { JWT_SECRET } from "../lib/config.ts";
import { validate, restaurantCreateRules, resetPasswordRules, subscriptionRules, paginationRules, talepYanitRules } from "../lib/validate.ts";
import { mapRestaurant, mapCity, mapDistrict, mapNeighborhood, mapQrCode, mapTalep } from "../lib/mappers.ts";

const router = Router();
router.use(requireAdmin);

function turkceSlug(text: string) {
  return text
    .toLowerCase()
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function fetchFullRestaurant(id: string) {
  const row = await one<any>(
    `SELECT r.*, h.kullanici_adi,
            s.id AS city_id, s.ad AS city_ad,
            i.id AS district_id, i.ad AS district_ad, i.sehir_id AS district_sehir_id,
            m.id AS neighborhood_id, m.ad AS neighborhood_ad, m.ilce_id AS neighborhood_ilce_id,
            q.id AS qr_id, q.kisa_kod AS qr_kisa_kod, q.durum AS qr_durum,
            q.restoran_id AS qr_restoran_id, q.olusturma_tarihi AS qr_olusturma, q.guncelleme_tarihi AS qr_guncelleme
     FROM restoranlar r
     JOIN hesaplar h ON h.id = r.id
     LEFT JOIN sehirler s ON s.id = r.sehir_id
     LEFT JOIN ilceler i ON i.id = r.ilce_id
     LEFT JOIN mahalleler m ON m.id = r.mahalle_id
     LEFT JOIN qr_kodlari q ON q.restoran_id = r.id
     WHERE r.id = $1`,
    [id]
  );
  if (!row) return null;

  return {
    ...mapRestaurant(row),
    city: row.city_id ? { id: row.city_id, name: row.city_ad } : null,
    district: row.district_id ? { id: row.district_id, name: row.district_ad, cityId: row.district_sehir_id } : null,
    neighborhood: row.neighborhood_id
      ? { id: row.neighborhood_id, name: row.neighborhood_ad, districtId: row.neighborhood_ilce_id }
      : null,
    qrCode: row.qr_id
      ? mapQrCode({
          id: row.qr_id, kisa_kod: row.qr_kisa_kod, durum: row.qr_durum,
          restoran_id: row.qr_restoran_id, olusturma_tarihi: row.qr_olusturma, guncelleme_tarihi: row.qr_guncelleme,
        })
      : null,
  };
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

router.get("/dashboard", async (_req, res) => {
  const now = new Date();
  const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

  const [totalRow, activeRow, inactiveRow, expiringSoon, recent] = await Promise.all([
    one<{ count: string }>("SELECT COUNT(*) FROM restoranlar"),
    one<{ count: string }>("SELECT COUNT(*) FROM restoranlar WHERE aktif_mi = TRUE"),
    one<{ count: string }>("SELECT COUNT(*) FROM restoranlar WHERE aktif_mi = FALSE"),
    many<any>(
      `SELECT id, ad, sahip_adi, telefon, abonelik_bitis
       FROM restoranlar
       WHERE aktif_mi = TRUE AND abonelik_bitis <= $1 AND abonelik_bitis >= $2
       ORDER BY abonelik_bitis ASC`,
      [in15Days, now]
    ),
    many<any>(
      `SELECT r.id, r.ad, r.sahip_adi, r.aktif_mi, r.olusturma_tarihi, s.ad AS city_ad, i.ad AS district_ad
       FROM restoranlar r
       LEFT JOIN sehirler s ON s.id = r.sehir_id
       LEFT JOIN ilceler i ON i.id = r.ilce_id
       ORDER BY r.olusturma_tarihi DESC
       LIMIT 10`
    ),
  ]);

  const expiringSoonWithDays = expiringSoon.map((r) => ({
    id: String(r.id),
    name: r.ad,
    ownerName: r.sahip_adi,
    phone: r.telefon,
    subscriptionEnd: r.abonelik_bitis,
    daysLeft: Math.ceil((new Date(r.abonelik_bitis).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
  }));

  const recentMapped = recent.map((r) => ({
    id: String(r.id),
    name: r.ad,
    ownerName: r.sahip_adi,
    isActive: r.aktif_mi,
    createdAt: r.olusturma_tarihi,
    city: r.city_ad ? { name: r.city_ad } : null,
    district: r.district_ad ? { name: r.district_ad } : null,
  }));

  res.json({
    total: Number(totalRow?.count ?? 0),
    active: Number(activeRow?.count ?? 0),
    inactive: Number(inactiveRow?.count ?? 0),
    expiringSoon: expiringSoonWithDays,
    recent: recentMapped,
  });
});

// ─── LOKASYON ─────────────────────────────────────────────────────────────────

router.get("/cities", async (_req, res) => {
  const cities = await many("SELECT * FROM sehirler ORDER BY ad ASC");
  res.json(cities.map(mapCity));
});

router.get("/cities/:cityId/districts", async (req, res) => {
  const districts = await many("SELECT * FROM ilceler WHERE sehir_id = $1 ORDER BY ad ASC", [Number(req.params.cityId)]);
  res.json(districts.map(mapDistrict));
});

router.get("/districts/:districtId/neighborhoods", async (req, res) => {
  const neighborhoods = await many("SELECT * FROM mahalleler WHERE ilce_id = $1 ORDER BY ad ASC", [Number(req.params.districtId)]);
  res.json(neighborhoods.map(mapNeighborhood));
});

// ─── RESTORAN LİSTESİ / ARAMA ─────────────────────────────────────────────────

router.get("/restaurants", validate(paginationRules), async (req, res) => {
  const { search, cityId, districtId, status, page = "1", limit = "20" } = req.query as Record<string, string>;

  const safeLimit = Math.min(Number(limit) || 20, 100);
  const safePage = Number(page) || 1;
  const offset = (safePage - 1) * safeLimit;

  const rows = await many<any>(
    `SELECT * FROM fn_restoran_ara($1, $2, $3, $4, $5, $6)`,
    [search || null, cityId ? Number(cityId) : null, districtId ? Number(districtId) : null, status || null, safeLimit, offset]
  );

  const total = rows.length > 0 ? Number(rows[0].toplam_sayi) : 0;

  const restaurants = rows.map((r) => ({
    id: String(r.id),
    name: r.ad,
    ownerName: r.sahip_adi,
    phone: r.telefon,
    email: r.eposta,
    slug: r.slug,
    isActive: r.aktif_mi,
    subscriptionStart: r.abonelik_baslangic,
    subscriptionEnd: r.abonelik_bitis,
    city: r.sehir_adi ? { name: r.sehir_adi } : null,
    district: r.ilce_adi ? { name: r.ilce_adi } : null,
    qrCode: r.qr_kisa_kod ? { shortCode: r.qr_kisa_kod, status: r.qr_durum } : null,
    createdAt: r.olusturma_tarihi,
  }));

  res.json({ restaurants, total, page: safePage, pages: Math.ceil(total / Number(limit)) });
});

// ─── RESTORAN DETAY ───────────────────────────────────────────────────────────

router.get("/restaurants/:id", async (req, res) => {
  const restaurant = await fetchFullRestaurant(req.params.id);
  if (!restaurant) return res.status(404).json({ error: "Restoran bulunamadı" });
  res.json(restaurant);
});

// ─── RESTORAN EKLE ────────────────────────────────────────────────────────────

router.post("/restaurants", validate(restaurantCreateRules), async (req, res) => {
  const {
    name, ownerName, phone, email, username, password,
    cityId, districtId, neighborhoodId, streetAddress, latitude, longitude, fullAddress,
    subscriptionStart, subscriptionEnd,
    qrShortCode,
  } = req.body;

  try {
    const baseSlug = turkceSlug(name);
    const passwordHash = await bcrypt.hash(password, 10);
    const subStart = subscriptionStart ? new Date(subscriptionStart) : new Date();
    const subEnd = subscriptionEnd
      ? new Date(subscriptionEnd)
      : new Date(subStart.getTime() + 365 * 24 * 60 * 60 * 1000);

    const result = await one<{ p_restoran_id: string }>(
      `CALL sp_restoran_olustur($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NULL)`,
      [
        username, passwordHash, baseSlug, name, ownerName, phone, email,
        cityId ? Number(cityId) : null, districtId ? Number(districtId) : null, neighborhoodId ? Number(neighborhoodId) : null,
        streetAddress || null, latitude ? Number(latitude) : null, longitude ? Number(longitude) : null, fullAddress || null,
        subStart, subEnd,
        qrShortCode || null,
      ]
    );

    const restaurant = await fetchFullRestaurant(result!.p_restoran_id);
    res.status(201).json(restaurant);
  } catch (err: any) {
    console.error("[post /restaurants] hata:", err);
    res.status(400).json({ error: err?.message || "Restoran oluşturulamadı" });
  }
});

// ─── RESTORAN GÜNCELLE ────────────────────────────────────────────────────────

router.put("/restaurants/:id", async (req, res) => {
  const {
    name, ownerName, phone, email,
    cityId, districtId, neighborhoodId, streetAddress,
    latitude, longitude, fullAddress,
  } = req.body;

  await pool.query(
    `UPDATE restoranlar SET
       ad = $1, sahip_adi = $2, telefon = $3, eposta = $4,
       sehir_id = $5, ilce_id = $6, mahalle_id = $7,
       sokak_adresi = $8, enlem = $9, boylam = $10, tam_adres = $11
     WHERE id = $12`,
    [
      name, ownerName, phone, email,
      cityId ? Number(cityId) : null, districtId ? Number(districtId) : null, neighborhoodId ? Number(neighborhoodId) : null,
      streetAddress ?? null, latitude ? Number(latitude) : null, longitude ? Number(longitude) : null, fullAddress ?? null,
      req.params.id,
    ]
  );

  const restaurant = await fetchFullRestaurant(req.params.id);
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });
  res.json(restaurant);
});

// ─── ABONELİK YENİLE ──────────────────────────────────────────────────────────

router.patch("/restaurants/:id/subscription", validate(subscriptionRules), async (req, res) => {
  const { subscriptionEnd } = req.body;
  try {
    await one("SELECT fn_abonelik_yenile($1, $2, 0, NULL)", [req.params.id, new Date(subscriptionEnd)]);
    const restaurant = await fetchFullRestaurant(req.params.id);
    if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });
    res.json(restaurant);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || "Abonelik güncellenemedi" });
  }
});

// ─── HESABI ASKIYA AL / AKTİF ET ─────────────────────────────────────────────

router.patch("/restaurants/:id/toggle-active", async (req, res) => {
  const current = await one<{ aktif_mi: boolean }>("SELECT aktif_mi FROM restoranlar WHERE id = $1", [req.params.id]);
  if (!current) return res.status(404).json({ error: "Bulunamadı" });

  await pool.query("UPDATE restoranlar SET aktif_mi = $1 WHERE id = $2", [!current.aktif_mi, req.params.id]);
  const restaurant = await fetchFullRestaurant(req.params.id);
  res.json(restaurant);
});

// ─── ŞİFRE SIFIRLA ───────────────────────────────────────────────────────────

router.patch("/restaurants/:id/reset-password", validate(resetPasswordRules), async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword) return res.status(400).json({ error: "Yeni şifre gerekli" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query("UPDATE hesaplar SET parola_hash = $1 WHERE id = $2", [passwordHash, req.params.id]);
  res.json({ message: "Şifre başarıyla sıfırlandı" });
});

// ─── GHOST LOGIN ──────────────────────────────────────────────────────────────

router.post("/restaurants/:id/ghost-login", async (req, res) => {
  const restaurant = await one<any>(
    `SELECT h.id, h.kullanici_adi, r.ad, r.slug FROM hesaplar h JOIN restoranlar r ON r.id = h.id WHERE h.id = $1`,
    [req.params.id]
  );
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });

  const { default: jwt } = await import("jsonwebtoken");
  const token = jwt.sign(
    { id: restaurant.id, role: "restaurant", ghost: true },
    JWT_SECRET,
    { expiresIn: "2h" }
  );
  res.json({
    token,
    user: { id: restaurant.id, username: restaurant.kullanici_adi, name: restaurant.ad, slug: restaurant.slug, role: "restaurant" },
  });
});

// ─── KALICI SİL ───────────────────────────────────────────────────────────────

router.delete("/restaurants/:id", async (req, res) => {
  const id = String(req.params.id);
  try {
    const exists = await one("SELECT id FROM restoranlar WHERE id = $1", [id]);
    if (!exists) return res.status(404).json({ error: "Restoran bulunamadı" });

    await pool.query("CALL sp_restoran_sil($1)", [id]);
    res.json({ message: "Restoran kalıcı olarak silindi" });
  } catch (err) {
    console.error("[DELETE restaurant] HATA:", err);
    res.status(500).json({ error: "Silme işlemi başarısız" });
  }
});

// ─── QR KODU DEĞİŞTİR ────────────────────────────────────────────────────────

router.patch("/restaurants/:id/assign-qr", async (req, res) => {
  const { qrShortCode } = req.body;

  const restaurant = await one<any>(
    `SELECT r.id, q.id AS qr_id FROM restoranlar r LEFT JOIN qr_kodlari q ON q.restoran_id = r.id WHERE r.id = $1`,
    [req.params.id]
  );
  if (!restaurant) return res.status(404).json({ error: "Bulunamadı" });

  const newQr = await one<any>("SELECT * FROM qr_kodlari WHERE kisa_kod = $1", [qrShortCode]);
  if (!newQr) return res.status(400).json({ error: "QR kod bulunamadı" });
  if (newQr.durum !== "AVAILABLE") return res.status(400).json({ error: "Bu QR kod kullanımda" });

  if (restaurant.qr_id) {
    await pool.query("UPDATE qr_kodlari SET restoran_id = NULL, durum = 'AVAILABLE' WHERE id = $1", [restaurant.qr_id]);
  }

  await pool.query("UPDATE qr_kodlari SET restoran_id = $1, durum = 'ASSIGNED' WHERE kisa_kod = $2", [restaurant.id, qrShortCode]);

  res.json({ message: "QR kod başarıyla atandı" });
});

// ─── QR HAVUZU ────────────────────────────────────────────────────────────────

router.get("/qr-pool", async (req, res) => {
  const { status, page = "1", limit = "50" } = req.query as Record<string, string>;
  const safeLimit = Number(limit) || 50;
  const offset = (Number(page) - 1) * safeLimit;
  const durum = status ? status.toUpperCase() : null;

  const [codes, totalRow, stats] = await Promise.all([
    many<any>(
      `SELECT q.*, r.ad AS restoran_ad, r.slug AS restoran_slug
       FROM qr_kodlari q LEFT JOIN restoranlar r ON r.id = q.restoran_id
       WHERE ($1::qr_durum_enum IS NULL OR q.durum = $1::qr_durum_enum)
       ORDER BY q.olusturma_tarihi DESC
       LIMIT $2 OFFSET $3`,
      [durum, safeLimit, offset]
    ),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM qr_kodlari WHERE ($1::qr_durum_enum IS NULL OR durum = $1::qr_durum_enum)`,
      [durum]
    ),
    many<any>("SELECT durum, COUNT(*) AS adet FROM qr_kodlari GROUP BY durum"),
  ]);

  const total = Number(totalRow?.count ?? 0);
  const statMap: Record<string, number> = { AVAILABLE: 0, ASSIGNED: 0, CANCELLED: 0 };
  for (const s of stats) statMap[s.durum] = Number(s.adet);

  const mappedCodes = codes.map((c) => ({
    ...mapQrCode(c),
    restaurant: c.restoran_ad ? { name: c.restoran_ad, slug: c.restoran_slug } : null,
  }));

  res.json({ codes: mappedCodes, total, page: Number(page), pages: Math.ceil(total / safeLimit), stats: statMap });
});

router.post("/qr-pool/generate", async (req, res) => {
  const { count = 10 } = req.body;
  if (count < 1 || count > 500) return res.status(400).json({ error: "1-500 arası bir değer girin" });

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const generateCode = () => Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");

  const created: any[] = [];
  for (let i = 0; i < count; i++) {
    let shortCode: string;
    let exists = true;
    do {
      shortCode = generateCode();
      exists = !!(await one("SELECT 1 FROM qr_kodlari WHERE kisa_kod = $1", [shortCode]));
    } while (exists);

    const qr = await one<any>(
      "INSERT INTO qr_kodlari (kisa_kod) VALUES ($1) RETURNING *",
      [shortCode]
    );
    created.push(mapQrCode(qr));
  }

  res.status(201).json({ created: created.length, codes: created });
});

router.patch("/qr-pool/:id/cancel", async (req, res) => {
  await pool.query("UPDATE qr_kodlari SET durum = 'CANCELLED', restoran_id = NULL WHERE id = $1", [req.params.id]);
  res.json({ message: "QR kod iptal edildi" });
});

// ─── TALEPLER ─────────────────────────────────────────────────────────────────

router.get("/talepler", async (req, res) => {
  const { search, status } = req.query as Record<string, string>;

  const rows = await many<any>(
    `SELECT t.*, r.ad AS restoran_ad
     FROM talepler t
     JOIN restoranlar r ON r.id = t.restoran_id
     WHERE ($1::VARCHAR IS NULL OR r.ad ILIKE '%' || $1 || '%' OR t.konu ILIKE '%' || $1 || '%')
       AND ($2::talep_durum_enum IS NULL OR t.durum = $2::talep_durum_enum)
     ORDER BY t.olusturma_tarihi DESC`,
    [search || null, status || null]
  );

  res.json(rows.map(mapTalep));
});

router.patch("/talepler/:id", validate(talepYanitRules), async (req, res) => {
  const { status, reply } = req.body;
  try {
    await pool.query("CALL sp_talep_yanitla($1,$2,$3)", [req.params.id, status, reply ?? null]);
    const updated = await one<any>(
      `SELECT t.*, r.ad AS restoran_ad FROM talepler t JOIN restoranlar r ON r.id = t.restoran_id WHERE t.id = $1`,
      [req.params.id]
    );
    if (!updated) return res.status(404).json({ error: "Talep bulunamadı" });
    res.json(mapTalep(updated));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || "Talep güncellenemedi" });
  }
});

router.delete("/talepler/:id", async (req, res) => {
  const existing = await one("SELECT id FROM talepler WHERE id = $1", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "Talep bulunamadı" });

  await pool.query("DELETE FROM talepler WHERE id = $1", [req.params.id]);
  res.json({ message: "Talep silindi" });
});

export default router;
