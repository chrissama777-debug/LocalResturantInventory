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

    // Delete all Purchases
    const deletedPurchases = await prisma.purchase.deleteMany({});
    console.log(`Deleted ${deletedPurchases.count} purchases`);

    // Delete all InventoryItems
    const deletedItems = await prisma.inventoryItem.deleteMany({});
    console.log(`Deleted ${deletedItems.count} inventory items`);

    console.log("\n✓ All inventory and related data cleared successfully");
  } catch (error) {
    console.error("Error clearing data:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
