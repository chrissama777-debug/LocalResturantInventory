const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const { authenticate, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const dishSchema = z.object({
  name: z.string().min(2),
  price: z.number().nonnegative(),
  quantity: z.number().int().nonnegative().default(0),
  ingredients: z.array(
    z.object({
      inventoryItemId: z.number().int().positive(),
      quantityNeeded: z.number().positive()
    })
  ).default([])
});

const dishQuantitySchema = z.object({
  delta: z.number().int().optional(),
  quantity: z.number().int().nonnegative().optional()
}).refine((data) => typeof data.delta === "number" || typeof data.quantity === "number", {
  message: "Either delta or quantity is required"
});

router.get("/", authenticate, async (_req, res) => {
  const dishes = await prisma.dish.findMany({
    orderBy: { name: "asc" },
    include: {
      ingredients: {
        include: { inventoryItem: true }
      }
    }
  });
  return res.json(dishes);
});

router.post("/", authenticate, authorize("ADMIN"), async (req, res) => {
  try {
    const data = dishSchema.parse(req.body);

    const created = await prisma.dish.create({
      data: {
        name: data.name,
        price: data.price,
        quantity: data.quantity,
        ingredients: {
          create: data.ingredients.map((ingredient) => ({
            inventoryItemId: ingredient.inventoryItemId,
            quantityNeeded: ingredient.quantityNeeded
          }))
        }
      },
      include: {
        ingredients: {
          include: { inventoryItem: true }
        }
      }
    });

    return res.status(201).json(created);
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Invalid request", issues: error.errors });
    }
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Dish already exists" });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

router.patch("/:id/quantity", authenticate, authorize("ADMIN"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = dishQuantitySchema.parse(req.body);

    const existingDish = await prisma.dish.findUnique({ where: { id } });
    if (!existingDish) {
      return res.status(404).json({ message: "Dish not found" });
    }

    const nextQuantity = typeof data.quantity === "number"
      ? data.quantity
      : Math.max(0, existingDish.quantity + data.delta);

    const updated = await prisma.dish.update({
      where: { id },
      data: { quantity: nextQuantity }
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
