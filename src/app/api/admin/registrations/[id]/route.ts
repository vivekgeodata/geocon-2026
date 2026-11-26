import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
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
        createdAt: true,
        abstract: true,
        payment: true,
      },
    }),
    getSiteSettings(),
  ]);

  if (!user || user.role !== "USER") {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  }

  return NextResponse.json({
    user,
    expectedFee: getFeeForCategory(user.category, settings.fees),
  });
}
