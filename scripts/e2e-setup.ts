import "dotenv/config";

import { execFileSync } from "node:child_process";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/server/auth/password";

/**
 * Uçtan uca test ortamını hazırlar (şartname 39.3).
 *
 * - Şemayı E2E veritabanına uygular.
 * - Seed verisini yükler (4 kategori, 2 marka, 3 ürün, 2 örnek talep).
 * - Testlerin giriş yapacağı yöneticiyi sabit parolayla oluşturur.
 *
 * Bu veritabanı yalnızca testler içindir; geliştirme verisine dokunulmaz.
 * Parola üretim değeri değildir ve yalnızca yerel test veritabanında geçerlidir.
 */
export const E2E_ADMIN = {
  username: "e2e-yonetici",
  email: "e2e@ornek.test",
  fullName: "E2E Yöneticisi",
  password: "E2eTest-Parola-2026!",
};

const connectionString = process.env.E2E_DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "E2E_DATABASE_URL tanımlı değil. .env dosyasına E2E test veritabanı adresini ekleyin " +
      "(bkz. .env.example).",
  );
}

if (connectionString === process.env.DATABASE_URL) {
  throw new Error("E2E_DATABASE_URL, DATABASE_URL ile aynı olamaz. Ayrı bir veritabanı kullanın.");
}

function run(command: string, args: string[]): void {
  execFileSync(command, args, {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: connectionString },
  });
}

async function main(): Promise<void> {
  run("npx", ["prisma", "migrate", "deploy"]);
  run("npx", ["prisma", "db", "seed"]);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const passwordHash = await hashPassword(E2E_ADMIN.password);

    await prisma.adminUser.upsert({
      where: { username: E2E_ADMIN.username },
      update: { passwordHash, isActive: true },
      create: {
        fullName: E2E_ADMIN.fullName,
        username: E2E_ADMIN.username,
        email: E2E_ADMIN.email,
        passwordHash,
      },
    });

    // Önceki çalıştırmalardan kalan geçici kayıtlar temizlenir; böylece testler
    // her koşuda aynı durumdan başlar.
    await prisma.importRowResult.deleteMany();
    await prisma.importJob.deleteMany();
    await prisma.loginAttempt.deleteMany();
    await prisma.inquirySubmissionAttempt.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.redirect.deleteMany();

    console.log("E2E veritabanı hazır.");
  } finally {
    await prisma.$disconnect();
  }
}

void main();
