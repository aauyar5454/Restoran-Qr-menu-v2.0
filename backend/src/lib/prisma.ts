import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.ts";
import { DATABASE_URL } from "./config.ts";

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 20,                     // Aynı anda max 20 bağlantı
  idleTimeoutMillis: 30_000,   // 30 saniye boş kalan bağlantı kapanır
  connectionTimeoutMillis: 5_000, // 5 saniyede kurulamazsa hata
});

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
