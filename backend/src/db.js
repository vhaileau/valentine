import dotenv from "dotenv";
dotenv.config(); // ✅ charge .env avant d'utiliser process.env

import pkg from "pg";
const { Pool } = pkg;

function mustEnv(name) {
  const v = process.env[name];
  if (typeof v !== "string" || v.trim() === "") {
    throw new Error(`[db] Missing env var: ${name}`);
  }
  return v;
}

export const pool = new Pool({
  host: mustEnv("DB_HOST"),
  port: Number(process.env.DB_PORT || 5432),
  user: mustEnv("DB_USER"),
  password: mustEnv("DB_PASSWORD"), // ✅ string garanti
  database: mustEnv("DB_NAME"),
});
