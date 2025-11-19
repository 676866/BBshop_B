import express from "express";
import asyncHandler from "express-async-handler";
import prisma from "../prisma/client";
import { requireAdmin } from "../middleware/auth";

const router = express.Router();

// Create customer
router.post("/", asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone } = req.body;
  if (!firstName || !lastName)  res.status(400).json({ error: "firstName and lastName required" });

  const existingEmail = email ? await prisma.customer.findUnique({ where: { email } }) : null;
  if (existingEmail)  res.status(400).json({ error: "Email already in use" });

  const existingPhone = phone ? await prisma.customer.findUnique({ where: { phone } }) : null;
  if (existingPhone)  res.status(400).json({ error: "Phone already in use" });

  const customer = await prisma.customer.create({
    data: { firstName, lastName, email, phone }
  });
  res.status(201).json(customer);
}));

// Get list
router.get("/", asyncHandler(async (req, res) => {
  const customers = await prisma.customer.findMany({ orderBy: { createdAt: "desc" } });
  res.json(customers);
}));

// Get one
router.get("/:id", asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const customer = await prisma.customer.findUnique({ where: { id }, include: { appointments: true } });
  if (!customer) res.status(404).json({ error: "Customer not found" });
  res.json(customer);
}));

// Update (admin)
router.put("/:id", requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;
  const updated = await prisma.customer.update({ where: { id }, data });
  res.json(updated);
}));

// Deactivate (admin)
router.delete("/:id", requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.customer.update({ where: { id }, data: { isActive: false } });
  res.json({ message: "Customer deactivated" });
}));

export default router;
