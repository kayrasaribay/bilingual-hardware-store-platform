import "dotenv/config";

import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/server/auth/password";
import { adminUserSchema } from "../src/server/auth/schemas";

/**
 * İlk yönetici hesabını oluşturur (şartname 19.3, 37.2).
 *
 * Kullanım:
 *   npm run create-admin
 *   npm run create-admin -- --name="Ad Soyad" --username=admin --email=admin@ornek.test
 *
 * Parola: ADMIN_PASSWORD ortam değişkeni verilirse o kullanılır, verilmezse
 * güçlü bir parola üretilip bir kez ekrana yazılır. Parola açık metin saklanmaz.
 */

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL tanımlı değil. .env dosyasını kontrol edin.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** --anahtar=değer biçimindeki komut satırı argümanlarını okur. */
function readArgument(name: string): string | undefined {
  const prefix = `--${name}=`;
  const match = process.argv.find((argument) => argument.startsWith(prefix));

  return match?.slice(prefix.length);
}

function generatePassword(): string {
  // Base64url alfabesi büyük harf, küçük harf ve rakam içerir; parola
  // politikasını karşılaması için üretim sonrası doğrulanır.
  return randomBytes(18).toString("base64url");
}

async function main() {
  const readline = createInterface({ input: stdin, output: stdout });

  try {
    const fullName = readArgument("name") ?? (await readline.question("Ad soyad: "));
    const username = readArgument("username") ?? (await readline.question("Kullanıcı adı: "));
    const email = readArgument("email") ?? (await readline.question("E-posta: "));

    const providedPassword = process.env.ADMIN_PASSWORD;
    let password = providedPassword ?? generatePassword();

    // Üretilen parolanın politikayı karşıladığından emin olunur.
    while (!providedPassword && !adminUserSchema.shape.password.safeParse(password).success) {
      password = generatePassword();
    }

    const parsed = adminUserSchema.safeParse({ fullName, username, email, password });

    if (!parsed.success) {
      console.error("Girilen bilgiler geçersiz:");
      for (const issue of parsed.error.issues) {
        console.error(`- ${String(issue.path[0] ?? "form")}: ${issue.message}`);
      }
      process.exitCode = 1;
      return;
    }

    const existing = await prisma.adminUser.findFirst({
      where: {
        OR: [{ username: parsed.data.username }, { email: parsed.data.email }],
      },
    });

    if (existing) {
      console.error("Bu kullanıcı adı veya e-posta zaten kayıtlı.");
      process.exitCode = 1;
      return;
    }

    const admin = await prisma.adminUser.create({
      data: {
        fullName: parsed.data.fullName,
        username: parsed.data.username,
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
      },
    });

    console.log(`\nYönetici oluşturuldu: ${admin.username} <${admin.email}>`);

    if (!providedPassword) {
      console.log(`Geçici parola: ${parsed.data.password}`);
      console.log("Bu parolayı güvenli bir yerde saklayın ve ilk girişten sonra değiştirin.");
    }
  } finally {
    readline.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
