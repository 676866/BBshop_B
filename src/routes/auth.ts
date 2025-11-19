import express from "express";
import asyncHandler from "express-async-handler";
import prisma from "../prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();
const SECRET = process.env.JWT_SECRET || "secret";

const router = express.Router();

// Admin login
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "username and password required" });
      return;
    }

    const admin = await prisma.admin.findUnique({ where: { username } });

    if (!admin) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const ok = await bcrypt.compare(password, admin.password);
    if (!ok) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username },
      SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      admin: { id: admin.id, username: admin.username },
    });
  })
);

// Admin sign up (optional; protect or disable in production)
router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "username and password required" });
      return;
    }

    const hashed = await bcrypt.hash(password, 10);

    const admin = await prisma.admin.create({
      data: { username, password: hashed },
    });

    res.status(201).json({
      id: admin.id,
      username: admin.username,
    });
  })
);

export default router;
