// prisma/seed.ts
import "dotenv/config";
import { PrismaClient, DepartmentType, UserRole } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

// ══════════════════════════════════════════════
// Prisma Client — نفس الـ adapter setup
// ══════════════════════════════════════════════
const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ══════════════════════════════════════════════
// DATA
// ══════════════════════════════════════════════
const departments = [
  {
    name: DepartmentType.WEB_DEV,
    slug: "web-dev",
    color: "#4F46E5",
  },
  {
    name: DepartmentType.SALES,
    slug: "sales",
    color: "#EA580C",
  },
  {
    name: DepartmentType.GRAPHIC_DESIGN,
    slug: "graphic-design",
    color: "#DB2777",
  },
  {
    name: DepartmentType.DATA_ENTRY,
    slug: "data-entry",
    color: "#0284C7",
  },
  {
    name: DepartmentType.HR,
    slug: "hr",
    color: "#0891B2",
  },
  {
    name: DepartmentType.ACCOUNTANT,
    slug: "accountant",
    color: "#059669",
  },
];

// ══════════════════════════════════════════════
// SEED FUNCTION
// ══════════════════════════════════════════════
async function main() {
  console.log("🌱 Starting seed...\n");

  // ── 1. Departments ────────────────────────────
  console.log("📂 Seeding departments...");

  for (const dept of departments) {
    const created = await prisma.department.upsert({
      where: { name: dept.name },
      update: { color: dept.color },   // يحدّث اللون لو تغيّر
      create: dept,
    });
    console.log(`   ✅ ${created.name} (${created.slug})`);
  }

  // ── 2. Owner Account ──────────────────────────
  console.log("\n👤 Seeding owner account...");

  const ownerPassword = process.env.OWNER_PASSWORD ?? "SpaceK@Owner2026";
  const hashedPassword = await bcrypt.hash(ownerPassword, 12);

  const owner = await prisma.user.upsert({
    where: { email: "owner@spacek.co" },
    update: {},   // لا نحدّث لو كان موجود — نحافظ على كلمة المرور
    create: {
      fullName:     "Space K Owner",
      email:        "owner@spacek.co",
      passwordHash: hashedPassword,
      role:         UserRole.owner,
      isActive:     true,
    },
  });

  console.log(`   ✅ ${owner.fullName} — ${owner.email}`);
  console.log(`   🔑 Password: ${ownerPassword}`);
  console.log(`      (غيّره بعد أول تسجيل دخول)`);

  // ── 3. GM Account ─────────────────────────────
  console.log("\n👤 Seeding GM account...");

  const gmPassword = process.env.GM_PASSWORD ?? "SpaceK@GM2026";
  const hashedGmPassword = await bcrypt.hash(gmPassword, 12);

  const gm = await prisma.user.upsert({
    where: { email: "gm@spacek.co" },
    update: {},
    create: {
      fullName:     "General Manager",
      email:        "gm@spacek.co",
      passwordHash: hashedGmPassword,
      role:         UserRole.gm,
      isActive:     true,
    },
  });

  console.log(`   ✅ ${gm.fullName} — ${gm.email}`);
  console.log(`   🔑 Password: ${gmPassword}`);

  // ── Summary ───────────────────────────────────
  console.log("\n══════════════════════════════════════");
  console.log("✅ Seed completed successfully!");
  console.log("══════════════════════════════════════");

  const deptCount = await prisma.department.count();
  const userCount = await prisma.user.count();

  console.log(`   📂 Departments : ${deptCount}`);
  console.log(`   👥 Users       : ${userCount}`);
  console.log("══════════════════════════════════════\n");
}

// ══════════════════════════════════════════════
// RUN
// ══════════════════════════════════════════════
main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
    await prisma.$disconnect();
  });