import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SITE_CONFIG } from "../src/config/site";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || SITE_CONFIG.adminEmailDefault)
    .toLowerCase()
    .trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminGeoCon#2026";
  const adminName = process.env.ADMIN_NAME || SITE_CONFIG.adminNameDefault;

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: "SUPER_ADMIN",
      isVerified: true,
      disabledAt: null,
      deletedAt: null,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      phone: "+91 484 2363950",
      institution: "Department of Marine Geology and Geophysics, CUSAT",
      category: "FACULTY_SCIENTIST",
      cityCountry: "Kochi, India",
      role: "SUPER_ADMIN",
      isVerified: true,
      registrationCode: "GEOCON26-ADMIN",
    },
  });

  const defaultDeadline = new Date(SITE_CONFIG.defaultDeadlineIso);

  const settings = await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      qrImageUrl: SITE_CONFIG.qrImagePath,
      fees: JSON.stringify(SITE_CONFIG.defaultFees),
      deadline: defaultDeadline,
      registrationOpen: true,
      registrationDeadline: null,
      importantDates: JSON.stringify(SITE_CONFIG.defaultImportantDates),
    },
  });

  console.info("Seeded admin:", admin.email);
  console.info("Seeded settings deadline:", settings.deadline.toISOString());
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
