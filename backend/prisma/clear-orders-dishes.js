const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  try {
    // Delete all OrderItems first (due to foreign key constraints)
    const deletedOrderItems = await prisma.orderItem.deleteMany({});
    console.log(`Deleted ${deletedOrderItems.count} order items`);

    // Delete all Orders
    const deletedOrders = await prisma.order.deleteMany({});
    console.log(`Deleted ${deletedOrders.count} orders`);

    // Delete all DishIngredients
    const deletedDishIngredients = await prisma.dishIngredient.deleteMany({});
    console.log(`Deleted ${deletedDishIngredients.count} dish ingredients`);

    // Delete all Dishes
    const deletedDishes = await prisma.dish.deleteMany({});
    console.log(`Deleted ${deletedDishes.count} dishes`);

    console.log("\n✓ All orders and dishes removed successfully");
  } catch (error) {
    console.error("Error removing orders and dishes:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
