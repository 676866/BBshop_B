import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Create an admin
  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.admin.upsert({
    where: { username: "admin" },
    update: {},
    create: { username: "admin", password: passwordHash },
  });

  // Add some services
  await prisma.service.createMany({
    data: [
      { serviceName: "Haircut", description: "Standard haircut", durationMinutes: 30, price: 8.0 },
      { serviceName: "Beard Trim", description: "Neat beard shaping", durationMinutes: 15, price: 5.0 },
      { serviceName: "Grooming Package", description: "Haircut + Beard + Hot towel", durationMinutes: 60, price: 20.0 }
    ],
  });

  // Add sample staff
  await prisma.staff.createMany({
    data: [
      { firstName: "Paul", lastName: "Mwangi", specialization: "Fade Specialist", phone: "0711000001" },
      { firstName: "James", lastName: "Otieno", specialization: "Beard Expert", phone: "0711000002" }
    ],
  });

  console.log("Seed data created.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
