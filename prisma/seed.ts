import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEFAULT_FEES = {
  FACULTY_SCIENTIST: 2000,
  POST_DOC: 1500,
  RESEARCH_SCHOLAR: 1000,
  STUDENT: 500,
};

const DEFAULT_IMPORTANT_DATES = {
  abstractDeadlineLabel: "5 December 2026",
  acceptanceNotification: "15 December 2026 (Tentative)",
  registrationDeadline: "22 December 2026 (Tentative)",
  conferenceDates: "To be announced (January 2027)",
  venueName: "School of Marine Sciences, Lakeside Campus, CUSAT",
  venueAddress:
    "Department of Marine Geology and Geophysics, School of Marine Sciences, Cochin University of Science and Technology, Kochi, Keralam – 682016",
  paymentInstructions:
    "Pay using the QR code, then enter your transaction details below. Your registration will be verified by the organising committee.",
};

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@geocon2026.cusat.ac.in").toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminGeoCon#2026";
  const adminName = process.env.ADMIN_NAME || "GEOCON-2026 Secretariat";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: "ADMIN",
      isVerified: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      phone: "+91 484 2363950",
      institution: "Department of Marine Geology and Geophysics, CUSAT",
      category: "FACULTY_SCIENTIST",
      cityCountry: "Kochi, India",
      role: "ADMIN",
      isVerified: true,
      registrationCode: "GEOCON26-ADMIN",
    },
  });

  const defaultDeadline = new Date("2026-12-05T23:59:59+05:30");

  const settings = await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      qrImageUrl: "/payment-qr.png",
      fees: JSON.stringify(DEFAULT_FEES),
      deadline: defaultDeadline,
      importantDates: JSON.stringify(DEFAULT_IMPORTANT_DATES),
    },
  });

  console.log("Seeded GEOCON-2026 admin:", admin.email);
  console.log("Seeded GEOCON-2026 settings deadline:", settings.deadline.toISOString());
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
