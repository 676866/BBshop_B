import express from "express";
import asyncHandler from "express-async-handler";
import prisma from "../prisma/client";
import { requireAdmin } from "../middleware/auth";

const router = express.Router();

// Create staff (admin)
router.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { firstName, lastName, specialization, phone } = req.body;

    if (!firstName || !lastName || !phone) {
      res
        .status(400)
        .json({ error: "firstName, lastName and phone required" });
      return;
    }

    const existing = await prisma.staff.findUnique({ where: { phone } });

    if (existing) {
      res.status(400).json({ error: "Phone already in use" });
      return;
    }

    const staff = await prisma.staff.create({
      data: { firstName, lastName, specialization, phone },
    });

    res.status(201).json(staff);
  })
);

// List staff
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const staff = await prisma.staff.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json(staff);
  })
);

// Update staff (admin)
router.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;

    const updated = await prisma.staff.update({
      where: { id },
      data,
    });

    res.json(updated);
  })
);

// Toggle active (admin)
router.post(
  "/:id/toggle",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const staff = await prisma.staff.findUnique({ where: { id } });

    if (!staff) {
      res.status(404).json({ error: "Staff not found" });
      return;
    }

    const updated = await prisma.staff.update({
      where: { id },
      data: { isActive: !staff.isActive },
    });

    res.json(updated);
  })
);

export default router;
