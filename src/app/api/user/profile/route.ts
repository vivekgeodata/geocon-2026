import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { profileUpdateSchema } from "@/lib/validators";

export async function PUT(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid profile details" },
        { status: 400 }
      );
    }

    const [userRecord, existingPayment] = await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { lockedAt: true },
      }),
      prisma.payment.findUnique({
        where: { userId: sessionUser.id },
        select: { status: true },
      }),
    ]);

    if (userRecord?.lockedAt) {
      return NextResponse.json(
        {
          error:
            "Your registration is locked after submitting both your abstract and payment details.",
        },
        { status: 403 }
      );
    }

    if (
      existingPayment &&
      existingPayment.status !== "REJECTED" &&
      parsed.data.category !== sessionUser.category
    ) {
      return NextResponse.json(
        {
          error:
            "Participant category cannot be changed while a payment is under review or approved.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        institution: parsed.data.institution,
        category: parsed.data.category,
        cityCountry: parsed.data.cityCountry,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        institution: true,
        category: true,
        cityCountry: true,
        registrationCode: true,
      },
    });

    return NextResponse.json({
      message: "Profile updated successfully",
      user: updated,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
