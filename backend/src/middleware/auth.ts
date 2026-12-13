import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { one } from "../lib/db.ts";
import { JWT_SECRET } from "../lib/config.ts";

export interface AuthRequest extends Request {
  adminId?: string;
  restaurantId?: string;
  role?: "admin" | "restaurant";
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Token gerekli" });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    if (payload.role !== "admin") return res.status(403).json({ error: "Yetkisiz erişim" });
    req.adminId = payload.id;
    req.role = "admin";
    next();
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
}

export async function requireRestaurant(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Token gerekli" });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    if (payload.role !== "restaurant") return res.status(403).json({ error: "Yetkisiz erişim" });

    // Abonelik ve aktiflik kontrolü
    const restaurant = await one<{ id: string; aktif_mi: boolean; abonelik_bitis: string }>(
      "SELECT id, aktif_mi, abonelik_bitis FROM restoranlar WHERE id = $1",
      [payload.id]
    );

    if (!restaurant) return res.status(401).json({ error: "Hesap bulunamadı" });

    // Abonelik süresi dolmuşsa otomatik askıya al
    if (new Date(restaurant.abonelik_bitis) < new Date()) {
      if (restaurant.aktif_mi) {
        await one("UPDATE restoranlar SET aktif_mi = FALSE WHERE id = $1", [payload.id]);
      }
      return res.status(403).json({ error: "subscription_expired" });
    }

    if (!restaurant.aktif_mi) {
      return res.status(403).json({ error: "account_suspended" });
    }

    req.restaurantId = payload.id;
    req.role = "restaurant";
    next();
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Token gerekli" });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    if (payload.role === "admin") req.adminId = payload.id;
    if (payload.role === "restaurant") req.restaurantId = payload.id;
    req.role = payload.role as "admin" | "restaurant";
    next();
  } catch {
    res.status(401).json({ error: "Geçersiz token" });
  }
}

export function signToken(id: string, role: "admin" | "restaurant") {
  return jwt.sign({ id, role }, JWT_SECRET, { expiresIn: "7d" });
}
