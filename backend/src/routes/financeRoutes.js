const express = require("express");
const prisma = require("../db");
const { authenticate, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/summary", authenticate, authorize("ADMIN"), async (_req, res) => {
  const [orders, purchases] = await Promise.all([
    prisma.order.findMany({ where: { status: { not: "CANCELLED" } } }),
    prisma.purchase.findMany()
  ]);

  const totalRevenue = orders.reduce((sum, order) => sum + order.totalRevenue, 0);
  const orderCosts = orders.reduce((sum, order) => sum + order.totalCost, 0);
  const purchaseExpenses = purchases.reduce((sum, purchase) => sum + purchase.totalCost, 0);
  const totalExpenses = orderCosts + purchaseExpenses;
  const net = totalRevenue - totalExpenses;

  return res.json({
    totalRevenue,
    orderCosts,
    purchaseExpenses,
    totalExpenses,
    netProfit: net > 0 ? net : 0,
    netLoss: net < 0 ? Math.abs(net) : 0,
    status: net >= 0 ? "PROFIT" : "LOSS"
  });
});

module.exports = router;
