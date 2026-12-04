import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedParticipant } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getLockedMessageForType, isRegistrationLocked } from "@/lib/registration";
import { profileUpdateSchema } from "@/lib/validators";

export async function PUT(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedParticipant();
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

    const [userRecord, existingPayment, existingAbstract] = await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { lockedAt: true, participationType: true },
      }),
      prisma.payment.findUnique({
        where: { userId: sessionUser.id },
        select: { status: true },
      }),
      prisma.abstract.findUnique({
        where: { userId: sessionUser.id },
        select: { id: true },
      }),
    ]);

    if (
      isRegistrationLocked({
        participationType: userRecord?.participationType,
        lockedAt: userRecord?.lockedAt,
        hasAbstract: Boolean(existingAbstract),
        paymentStatus: existingPayment?.status,
      })
    ) {
      return NextResponse.json(
        {
          error: getLockedMessageForType(
            userRecord?.participationType,
            Boolean(existingAbstract)
          ),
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

    const categoryChanged = parsed.data.category !== sessionUser.category;

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        institution: parsed.data.institution,
        category: parsed.data.category,
        cityCountry: parsed.data.cityCountry,
        // Clear any uncommitted fee snapshot if unpaid/rejected category changes
        ...(categoryChanged && (!existingPayment || existingPayment.status === "REJECTED")
          ? { feeDue: null }
          : {}),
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
