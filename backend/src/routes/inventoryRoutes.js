const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const { authenticate, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const inventorySchema = z.object({
  name: z.string().min(2),
  unit: z.string().min(1),
  quantity: z.number().nonnegative(),
  reorderLevel: z.number().nonnegative(),
  purchasePrice: z.number().nonnegative()
});

const purchaseSchema = z.object({
  quantity: z.number().positive(),
  unitCost: z.number().nonnegative(),
  notes: z.string().optional()
});

router.get("/", authenticate, async (_req, res) => {
  const items = await prisma.inventoryItem.findMany({
    orderBy: { name: "asc" },
    include: { purchases: true }
  });
  return res.json(items);
});

router.post("/", authenticate, authorize("ADMIN"), async (req, res) => {
  try {
    const data = inventorySchema.parse(req.body);
    const created = await prisma.inventoryItem.create({ data });
    return res.status(201).json(created);
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Invalid request", issues: error.errors });
    }
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Inventory item already exists" });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

router.post("/:id/purchase", authenticate, authorize("ADMIN"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = purchaseSchema.parse(req.body);

    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({ where: { id } });
      if (!item) {
        throw new Error("NOT_FOUND");
      }

      const purchase = await tx.purchase.create({
        data: {
          inventoryItemId: id,
          quantity: data.quantity,
          unitCost: data.unitCost,
          totalCost: data.quantity * data.unitCost,
          notes: data.notes
        }
      });

      const updatedItem = await tx.inventoryItem.update({
        where: { id },
        data: {
          quantity: { increment: data.quantity },
          purchasePrice: data.unitCost
        }
      });

      return { purchase, updatedItem };
    });

    return res.status(201).json(result);
  } catch (error) {
    if (error.message === "NOT_FOUND") {
      return res.status(404).json({ message: "Inventory item not found" });
    }
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Invalid request", issues: error.errors });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
