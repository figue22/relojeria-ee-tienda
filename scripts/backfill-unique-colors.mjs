import { PrismaClient } from "@prisma/client";
import { existsSync, readFileSync } from "node:fs";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  const env = readFileSync(".env", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith("\"") && value.endsWith("\"")) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && !process.env[key]) process.env[key] = value;
  }
}

const prisma = new PrismaClient();

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta DATABASE_URL en las variables de entorno.");
  }

  const products = await prisma.product.findMany({
    where: { colors: { none: {} } },
    select: { id: true },
  });

  if (products.length === 0) {
    console.log("No hay productos sin colores. Nada que hacer.");
    return;
  }

  const result = await prisma.color.createMany({
    data: products.map((product) => ({
      name: "Único",
      stock: 0,
      productId: product.id,
    })),
    skipDuplicates: true,
  });

  console.log(
    `Productos sin colores encontrados: ${products.length}. Colores "Único" (stock 0) creados: ${result.count}.`
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
