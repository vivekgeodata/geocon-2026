import { NextResponse } from "next/server";
import { getAuthenticatedParticipant } from "@/lib/auth";
import { generateRegistrationCode } from "@/lib/crypto";
import { generateConfirmationPdf } from "@/lib/pdf";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessionUser = await getAuthenticatedParticipant();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: {
      abstract: true,
      payment: true,
    },
  });

  if (!user || !user.payment || user.payment.status !== "APPROVED") {
    return NextResponse.json(
      { error: "Confirmation PDF is available only after payment approval." },
      { status: 403 }
    );
  }

  let registrationCode = user.registrationCode;
  if (!registrationCode) {
    registrationCode = generateRegistrationCode(user.id);
    await prisma.user.update({
      where: { id: user.id },
      data: { registrationCode },
    });
  }

  const pdfBytes = await generateConfirmationPdf({
    registrationCode,
    name: user.name,
    email: user.email,
    phone: user.phone,
    institution: user.institution,
    category: user.category,
    cityCountry: user.cityCountry,
    participationType: user.participationType,
    abstract: user.abstract,
    payment: user.payment,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="GEOCON-2026-Confirmation-${registrationCode}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
