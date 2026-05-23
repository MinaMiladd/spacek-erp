import "dotenv/config";
import { defineConfig } from "prisma/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    seed: "node --import tsx prisma/seed.ts",
  },

  datasource: {
    provider: "postgresql",
    // ✅ للـ Migrations — Pooler بدون pgbouncer (port 6543)
    url: process.env.MIGRATE_URL!,
    // ✅ للـ Runtime — Pooler مع pgbouncer
    adapter: () => {
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL!,
        ssl: { rejectUnauthorized: false },
      });
      return new PrismaPg(pool);
    },
  },
});