import express from "express";
import asyncHandler from "express-async-handler";
import prisma from "../prisma/client";
import dayjs from "dayjs";
import { requireAdmin } from "../middleware/auth";

const router = express.Router();

/**
 * Helper: Check staff availability
 */
async function isStaffAvailable(
  staffId: number,
  start: Date,
  durationMinutes: number,
  excludeAppointmentId?: number
) {
  const end = dayjs(start).add(durationMinutes, "minute").toDate();

  const where: any = {
    staffId,
    isActive: true,
    NOT: [{ status: "cancelled" }],
  };

  if (excludeAppointmentId) {
    where.NOT.push({ id: excludeAppointmentId });
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: { service: true },
  });

  for (const appt of appointments) {
    if (!appt.service || !appt.appointmentDate) continue;

    const apptStart = appt.appointmentDate;
    const apptEnd = dayjs(apptStart)
      .add(appt.service.durationMinutes, "minute")
      .toDate();

    // Overlap
    if (start < apptEnd && apptStart < end) {
      return false;
    }
  }

  return true;
}

/**
 * Create appointment (customer-facing)
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const {
      customerId,
      firstName,
      lastName,
      email,
      phone,
      staffId,
      serviceId,
      appointmentDate,
    } = req.body;

    if (!serviceId || !appointmentDate) {
      res
        .status(400)
        .json({ error: "serviceId and appointmentDate required" });
      return;
    }

    const service = await prisma.service.findUnique({
      where: { id: Number(serviceId) },
    });

    if (!service || !service.isActive) {
      res.status(400).json({ error: "Service not available" });
      return;
    }

    let assignedStaffId = staffId ? Number(staffId) : undefined;

    // Create or find customer
    let customer = null;

    if (!customerId) {
      if (!firstName || !lastName) {
        res.status(400).json({
          error: "firstName and lastName required for new customer",
        });
        return;
      }

      customer = await prisma.customer.create({
        data: { firstName, lastName, email, phone },
      });
    } else {
      customer = await prisma.customer.findUnique({
        where: { id: Number(customerId) },
      });

      if (!customer) {
        res.status(400).json({ error: "Customer not found" });
        return;
      }
    }

    // If staffId provided → validate
    if (assignedStaffId) {
      const staff = await prisma.staff.findUnique({
        where: { id: assignedStaffId },
      });

      if (!staff || !staff.isActive) {
        res.status(400).json({ error: "Selected staff not available" });
        return;
      }
    } else {
      // Auto-assign first available staff
      const staffList = await prisma.staff.findMany({
        where: { isActive: true },
      });

      const requestedStart = new Date(appointmentDate);
      let found = false;

      for (const s of staffList) {
        const free = await isStaffAvailable(
          s.id,
          requestedStart,
          service.durationMinutes
        );

        if (free) {
          assignedStaffId = s.id;
          found = true;
          break;
        }
      }

      if (!found) {
        res.status(400).json({
          error: "No staff available at the selected time",
        });
        return;
      }
    }

    // Create appointment
    const appointment = await prisma.appointment.create({
      data: {
        customerId: customer.id,
        staffId: assignedStaffId!,
        serviceId: Number(serviceId),
        appointmentDate: new Date(appointmentDate),
        status: "pending",
        isActive: true,
      },
    });

    res.status(201).json(appointment);
  })
);

/**
 * Get all appointments (admin)
 */
router.get(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const appts = await prisma.appointment.findMany({
      include: { customer: true, staff: true, service: true },
      orderBy: { appointmentDate: "desc" },
    });

    res.json(appts);
  })
);

/**
 * Update appointment
 */
router.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;

    const updated = await prisma.appointment.update({
      where: { id },
      data,
    });

    res.json(updated);
  })
);

/**
 * Cancel appointment
 */
router.post(
  "/:id/cancel",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);

    const appt = await prisma.appointment.update({
      where: { id },
      data: { status: "cancelled" },
    });

    res.json(appt);
  })
);

export default router;
