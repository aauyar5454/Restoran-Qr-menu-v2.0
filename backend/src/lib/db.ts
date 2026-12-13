import "dotenv/config";
import { Pool } from "pg";
import { DATABASE_URL } from "./config.ts";

export const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export async function query<T = any>(text: string, params: any[] = []) {
  return pool.query<T>(text, params);
}

export async function one<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const r = await pool.query<T>(text, params);
  return r.rows[0] ?? null;
}

export async function many<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const r = await pool.query<T>(text, params);
  return r.rows;
}
