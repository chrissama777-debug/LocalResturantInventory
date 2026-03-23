const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 10);
  const workerPassword = await bcrypt.hash("worker123", 10);

  await prisma.user.upsert({
    where: { email: "admin@restaurant.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@restaurant.com",
      passwordHash: adminPassword,
      role: "ADMIN"
    }
  });

  await prisma.user.upsert({
    where: { email: "worker@restaurant.com" },
    update: {},
    create: {
      name: "Worker User",
      email: "worker@restaurant.com",
      passwordHash: workerPassword,
      role: "WORKER"
    }
  });

  const tomato = await prisma.inventoryItem.upsert({
    where: { name: "Tomato" },
    update: {},
    create: {
      name: "Tomato",
      unit: "kg",
      quantity: 30,
      reorderLevel: 10,
      purchasePrice: 2
    }
  });

  const cheese = await prisma.inventoryItem.upsert({
    where: { name: "Cheese" },
    update: {},
    create: {
      name: "Cheese",
      unit: "kg",
      quantity: 15,
      reorderLevel: 5,
      purchasePrice: 8
    }
  });

  const dough = await prisma.inventoryItem.upsert({
    where: { name: "Dough" },
    update: {},
    create: {
      name: "Dough",
      unit: "kg",
      quantity: 25,
      reorderLevel: 8,
      purchasePrice: 3
    }
  });

  const pizza = await prisma.dish.upsert({
    where: { name: "Margherita Pizza" },
    update: {},
    create: {
      name: "Margherita Pizza",
      price: 18
    }
  });

  await prisma.dishIngredient.upsert({
    where: { dishId_inventoryItemId: { dishId: pizza.id, inventoryItemId: tomato.id } },
    update: {},
    create: { dishId: pizza.id, inventoryItemId: tomato.id, quantityNeeded: 0.2 }
  });

  await prisma.dishIngredient.upsert({
    where: { dishId_inventoryItemId: { dishId: pizza.id, inventoryItemId: cheese.id } },
    update: {},
    create: { dishId: pizza.id, inventoryItemId: cheese.id, quantityNeeded: 0.15 }
  });

  await prisma.dishIngredient.upsert({
    where: { dishId_inventoryItemId: { dishId: pizza.id, inventoryItemId: dough.id } },
    update: {},
    create: { dishId: pizza.id, inventoryItemId: dough.id, quantityNeeded: 0.3 }
  });

  console.log("Seed completed");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
