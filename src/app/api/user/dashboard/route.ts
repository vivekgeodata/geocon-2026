import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings, isDeadlinePassed } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const [fullUser, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        institution: true,
        category: true,
        cityCountry: true,
        role: true,
        isVerified: true,
        registrationCode: true,
        lockedAt: true,
        createdAt: true,
        abstract: true,
        payment: true,
      },
    }),
    getSiteSettings(),
  ]);

  if (!fullUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const expectedFee = getFeeForCategory(fullUser.category, settings.fees);
  const deadlinePassed = isDeadlinePassed(settings.deadline);

  return NextResponse.json({
    user: {
      id: fullUser.id,
      name: fullUser.name,
      email: fullUser.email,
      phone: fullUser.phone,
      institution: fullUser.institution,
      category: fullUser.category,
      cityCountry: fullUser.cityCountry,
      role: fullUser.role,
      isVerified: fullUser.isVerified,
      registrationCode: fullUser.registrationCode,
      lockedAt: fullUser.lockedAt,
      createdAt: fullUser.createdAt,
    },
    abstract: fullUser.abstract,
    payment: fullUser.payment,
    settings,
    expectedFee,
    deadlinePassed,
  });
}
