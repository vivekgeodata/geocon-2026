import { NextResponse } from "next/server";
import { getAuthenticatedParticipant, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getDelegateRegistrationAvailability,
  getFeeForCategory,
  getSiteSettings,
  isDeadlinePassed,
} from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (sessionUser.mustChangePassword) {
    return NextResponse.json(
      { error: "Password change required", code: "MUST_CHANGE_PASSWORD" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (sessionUser.role !== "USER") {
    return NextResponse.json(
      {
        user: { role: sessionUser.role },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const participant = await getAuthenticatedParticipant();
  if (!participant) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const [fullUser, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: participant.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        institution: true,
        category: true,
        cityCountry: true,
        role: true,
        participationType: true,
        feeDue: true,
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
    return NextResponse.json(
      { error: "User not found" },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const expectedFee =
    fullUser.feeDue ??
    fullUser.payment?.amount ??
    getFeeForCategory(fullUser.category, settings.fees);
  const deadlinePassed = isDeadlinePassed(settings.deadline);
  const delegateAvailability = getDelegateRegistrationAvailability(settings);

  return NextResponse.json(
    {
      user: {
        id: fullUser.id,
        name: fullUser.name,
        email: fullUser.email,
        phone: fullUser.phone,
        institution: fullUser.institution,
        category: fullUser.category,
        cityCountry: fullUser.cityCountry,
        role: fullUser.role,
        participationType: fullUser.participationType,
        feeDue: fullUser.feeDue,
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
      delegateAvailability,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
