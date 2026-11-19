const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.color.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.admin.deleteMany();

  const casio = await prisma.brand.create({ data: { name: "Casio" } });
  const fossil = await prisma.brand.create({ data: { name: "Fossil" } });
  const citizen = await prisma.brand.create({ data: { name: "Citizen" } });

  const products = [
    {
      name: "Reloj clásico plateado",
      description: "Reloj análogo con acabado metálico.",
      price: 189900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+1",
      active: true,
      brandId: casio.id,
      colors: [
        { name: "Plateado", stock: 10 },
        { name: "Negro", stock: 5 },
      ],
    },
    {
      name: "Reloj deportivo azul",
      description: "Resistente al agua para uso diario.",
      price: 249900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+2",
      active: true,
      brandId: fossil.id,
      colors: [
        { name: "Azul", stock: 7 },
        { name: "Rojo", stock: 3 },
      ],
    },
    {
      name: "Reloj elegante dorado",
      description: "Diseño formal con correa metálica.",
      price: 329900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+3",
      active: true,
      brandId: citizen.id,
      colors: [{ name: "Dorado", stock: 4 }],
    },
    {
      name: "Reloj casual marrón",
      description: "Correa cómoda para uso diario.",
      price: 199900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+4",
      active: true,
      brandId: fossil.id,
      colors: [
        { name: "Marrón", stock: 6 },
        { name: "Negro", stock: 4 },
      ],
    },
    {
      name: "Reloj digital negro",
      description: "Pantalla digital con múltiples funciones.",
      price: 149900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+5",
      active: true,
      brandId: casio.id,
      colors: [{ name: "Negro", stock: 8 }],
    },
    {
      name: "Reloj automático acero",
      description: "Movimiento automático con reserva de marcha.",
      price: 459900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+6",
      active: true,
      brandId: citizen.id,
      colors: [{ name: "Plateado", stock: 3 }],
    },
    {
      name: "Reloj cronógrafo gris",
      description: "Cronógrafo con acabado moderno.",
      price: 279900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+7",
      active: true,
      brandId: fossil.id,
      colors: [
        { name: "Gris", stock: 5 },
        { name: "Negro", stock: 2 },
      ],
    },
    {
      name: "Reloj vintage cuero",
      description: "Estilo clásico con correa de cuero.",
      price: 219900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+8",
      active: true,
      brandId: casio.id,
      colors: [{ name: "Marrón", stock: 6 }],
    },
    {
      name: "Reloj ejecutivo negro",
      description: "Diseño sobrio para ocasiones formales.",
      price: 299900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+9",
      active: true,
      brandId: citizen.id,
      colors: [
        { name: "Negro", stock: 4 },
        { name: "Plateado", stock: 3 },
      ],
    },
    {
      name: "Reloj sport rojo",
      description: "Ligero y resistente para actividad física.",
      price: 169900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+10",
      active: true,
      brandId: fossil.id,
      colors: [{ name: "Rojo", stock: 7 }],
    },
    {
      name: "Reloj minimalista negro",
      description: "Modelo inactivo para pruebas de filtrado.",
      price: 159900,
      imageUrl: "https://placehold.co/600x600/png?text=Reloj+11",
      active: false,
      brandId: casio.id,
      colors: [{ name: "Negro", stock: 2 }],
    },
  ];

  for (const product of products) {
    await prisma.product.create({
      data: {
        name: product.name,
        description: product.description,
        price: product.price,
        imageUrl: product.imageUrl,
        active: product.active,
        brandId: product.brandId,
        colors: {
          create: product.colors,
        },
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
