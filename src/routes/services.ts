import express from "express";
import asyncHandler from "express-async-handler";
import prisma from "../prisma/client";
import { requireAdmin } from "../middleware/auth";

const router = express.Router();

// Create service (admin)
router.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { serviceName, description, durationMinutes, price } = req.body;

    if (!serviceName || !durationMinutes || !price) {
      res.status(400).json({
        error: "serviceName, durationMinutes and price required",
      });
      return;
    }

    const service = await prisma.service.create({
      data: {
        serviceName,
        description,
        durationMinutes: Number(durationMinutes),
        price: Number(price),
      },
    });

    res.status(201).json(service);
  })
);

// List services
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const services = await prisma.service.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json(services);
  })
);

// Update service (admin)
router.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;

    if (data.durationMinutes)
      data.durationMinutes = Number(data.durationMinutes);

    if (data.price) data.price = Number(data.price);

    const updated = await prisma.service.update({
      where: { id },
      data,
    });

    res.json(updated);
  })
);

// Activate / deactivate (admin)
router.post(
  "/:id/toggle",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const service = await prisma.service.findUnique({ where: { id } });

    if (!service) {
      res.status(404).json({ error: "Service not found" });
      return;
    }

    const updated = await prisma.service.update({
      where: { id },
      data: { isActive: !service.isActive },
    });

    res.json(updated);
  })
);

export default router;
