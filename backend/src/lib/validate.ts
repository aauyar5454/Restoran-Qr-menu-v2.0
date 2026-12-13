import { body, query, validationResult, type ValidationChain } from "express-validator";
import type { Request, Response, NextFunction } from "express";

// Validation hatalarını yakala ve döndür
export function validate(chains: ValidationChain[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(chains.map((c) => c.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(400).json({ error: (first as any).msg });
    }
    next();
  };
}

// ── Restoran ekleme/güncelleme ─────────────────────────────────────────────
export const restaurantCreateRules = [
  body("name").trim().notEmpty().withMessage("İşletme adı zorunludur").isLength({ max: 200 }).withMessage("İşletme adı 200 karakteri geçemez"),
  body("ownerName").trim().notEmpty().withMessage("Sahip adı zorunludur").isLength({ max: 200 }),
  body("email").isEmail().withMessage("Geçerli bir e-posta girin").normalizeEmail(),
  body("phone").trim().notEmpty().withMessage("Telefon zorunludur").isLength({ max: 20 }),
  body("username").trim().notEmpty().withMessage("Kullanıcı adı zorunludur").isLength({ min: 3, max: 50 }).withMessage("Kullanıcı adı 3-50 karakter arasında olmalı").matches(/^[a-z0-9_]+$/).withMessage("Kullanıcı adı sadece küçük harf, rakam ve _ içerebilir"),
  body("password").isLength({ min: 6, max: 100 }).withMessage("Şifre en az 6 karakter olmalıdır"),
];

// ── Şifre sıfırlama ────────────────────────────────────────────────────────
export const resetPasswordRules = [
  body("newPassword").isLength({ min: 6, max: 100 }).withMessage("Şifre en az 6 karakter olmalıdır"),
];

// ── Abonelik güncelleme ────────────────────────────────────────────────────
export const subscriptionRules = [
  body("subscriptionEnd").isISO8601().withMessage("Geçerli bir tarih girin").toDate(),
];

// ── Ürün ekleme/güncelleme ─────────────────────────────────────────────────
export const productRules = [
  body("name").trim().notEmpty().withMessage("Ürün adı zorunludur").isLength({ max: 200 }),
  body("price").isFloat({ min: 0.01 }).withMessage("Fiyat 0'dan büyük olmalıdır"),
  body("calories").optional({ nullable: true }).isInt({ min: 0, max: 9999 }).withMessage("Kalori 0-9999 arasında olmalıdır"),
  body("prepTime").optional({ nullable: true }).isInt({ min: 0, max: 999 }).withMessage("Hazırlanma süresi 0-999 dakika arasında olmalıdır"),
  body("description").optional().isLength({ max: 1000 }).withMessage("Açıklama 1000 karakteri geçemez"),
];

// ── Şifre değiştirme (restoran) ────────────────────────────────────────────
export const changePasswordRules = [
  body("currentPassword").notEmpty().withMessage("Mevcut şifre zorunludur"),
  body("newPassword").isLength({ min: 6, max: 100 }).withMessage("Yeni şifre en az 6 karakter olmalıdır"),
];

// ── Sayfalama sorgu parametreleri ──────────────────────────────────────────
export const paginationRules = [
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit 1-100 arasında olmalıdır").toInt(),
  query("page").optional().isInt({ min: 1 }).withMessage("Geçersiz sayfa numarası").toInt(),
];

// ── Reorder array boyut sınırı ─────────────────────────────────────────────
export const reorderRules = [
  body("items").isArray({ max: 300 }).withMessage("Sıralama listesi 300 elemandan fazla olamaz"),
];

// ── Talep oluşturma (restoran) ──────────────────────────────────────────────
export const talepCreateRules = [
  body("subject").trim().notEmpty().withMessage("Konu zorunludur").isLength({ max: 150 }).withMessage("Konu 150 karakteri geçemez"),
  body("description").trim().notEmpty().withMessage("Açıklama zorunludur").isLength({ max: 2000 }).withMessage("Açıklama 2000 karakteri geçemez"),
];

// ── Talep yanıtlama (admin) ─────────────────────────────────────────────────
export const talepYanitRules = [
  body("status").isIn(["BEKLEMEDE", "INCELENIYOR", "COZULDU", "REDDEDILDI"]).withMessage("Geçersiz durum"),
  body("reply").optional({ nullable: true }).isLength({ max: 2000 }).withMessage("Yanıt 2000 karakteri geçemez"),
];
