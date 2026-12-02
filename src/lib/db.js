import { Pool } from "pg";

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  return new Pool({
    connectionString,
    // Supabase and most hosted Postgres databases require SSL
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

// Reuse the pool across Next.js hot reloads in development
const pool = globalThis._pgPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalThis._pgPool = pool;
}

export default pool;
