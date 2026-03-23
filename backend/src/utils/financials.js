function calculateOrderTotals(items) {
  const totalRevenue = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const totalCost = items.reduce((sum, item) => sum + item.totalCost, 0);
  const profit = totalRevenue - totalCost;
  return { totalRevenue, totalCost, profit };
}

module.exports = { calculateOrderTotals };
