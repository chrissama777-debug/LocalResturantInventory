const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const { authenticate, authorize } = require("../middleware/authMiddleware");
const { calculateOrderTotals } = require("../utils/financials");

const router = express.Router();

const createOrderSchema = z.object({
  items: z.array(
    z.object({
      dishId: z.number().int().positive(),
      quantity: z.number().int().positive()
    })
  ).min(1)
});

const updateStatusSchema = z.object({
  status: z.enum(["PENDING", "PREPARING", "SERVED", "CANCELLED"])
});

router.get("/", authenticate, async (_req, res) => {
  const orders = await prisma.order.findMany({
    orderBy: { orderedAt: "desc" },
    include: {
      worker: { select: { id: true, name: true, email: true } },
      items: { include: { dish: true } }
    }
  });
  return res.json(orders);
});

router.post("/", authenticate, authorize("WORKER", "ADMIN"), async (req, res) => {
  try {
    const data = createOrderSchema.parse(req.body);

    const order = await prisma.$transaction(async (tx) => {
      const orderItems = [];

      for (const requestedItem of data.items) {
        const dish = await tx.dish.findUnique({
          where: { id: requestedItem.dishId },
          include: {
            ingredients: {
              include: { inventoryItem: true }
            }
          }
        });

        if (!dish) {
          throw new Error(`DISH_NOT_FOUND:${requestedItem.dishId}`);
        }

        let unitCost = 0;

        for (const ingredient of dish.ingredients) {
          const requiredQty = ingredient.quantityNeeded * requestedItem.quantity;
          if (ingredient.inventoryItem.quantity < requiredQty) {
            throw new Error(`INSUFFICIENT_STOCK:${ingredient.inventoryItem.name}`);
          }
          unitCost += ingredient.quantityNeeded * ingredient.inventoryItem.purchasePrice;
        }

        for (const ingredient of dish.ingredients) {
          const deduction = ingredient.quantityNeeded * requestedItem.quantity;
          await tx.inventoryItem.update({
            where: { id: ingredient.inventoryItemId },
            data: { quantity: { decrement: deduction } }
          });
        }

        orderItems.push({
          dishId: dish.id,
          quantity: requestedItem.quantity,
          unitPrice: dish.price,
          unitCost,
          totalPrice: dish.price * requestedItem.quantity,
          totalCost: unitCost * requestedItem.quantity
        });
      }

      const totals = calculateOrderTotals(orderItems);

      const createdOrder = await tx.order.create({
        data: {
          workerId: req.user.id,
          status: "PENDING",
          totalRevenue: totals.totalRevenue,
          totalCost: totals.totalCost,
          items: {
            create: orderItems
          }
        },
        include: {
          items: { include: { dish: true } },
          worker: { select: { id: true, name: true, email: true } }
        }
      });

      return createdOrder;
    });

    return res.status(201).json(order);
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Invalid request", issues: error.errors });
    }
    if (error.message.startsWith("DISH_NOT_FOUND")) {
      return res.status(404).json({ message: "Dish not found" });
    }
    if (error.message.startsWith("INSUFFICIENT_STOCK")) {
      const [, ingredientName] = error.message.split(":");
      return res.status(400).json({ message: `Insufficient stock for ${ingredientName}` });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

router.patch("/:id/status", authenticate, authorize("WORKER", "ADMIN"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = updateStatusSchema.parse(req.body);

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: "Order not found" });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status,
        servedAt: status === "SERVED" ? new Date() : existing.servedAt
      },
      include: {
        items: { include: { dish: true } },
        worker: { select: { id: true, name: true, email: true } }
      }
    });

    return res.json(updated);
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Invalid request", issues: error.errors });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
