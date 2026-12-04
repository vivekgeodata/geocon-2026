import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedParticipant } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { isRegistrationLocked } from "@/lib/registration";
import { getDelegateRegistrationAvailability, getSiteSettings } from "@/lib/settings";
import { participationTypeSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const sessionUser = await getAuthenticatedParticipant();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401, headers: NO_STORE }
    );
  }

  try {
    const body = await request.json();
    const parsed = participationTypeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid participation type" },
        { status: 400, headers: NO_STORE }
      );
    }

    const [settings, userRecord] = await Promise.all([
      getSiteSettings(),
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: {
          lockedAt: true,
          participationType: true,
          abstract: { select: { id: true } },
          payment: { select: { status: true } },
        },
      }),
    ]);

    if (!userRecord) {
      return NextResponse.json({ error: "User not found" }, { status: 404, headers: NO_STORE });
    }

    const locked = isRegistrationLocked({
      participationType: userRecord.participationType,
      lockedAt: userRecord.lockedAt,
      hasAbstract: Boolean(userRecord.abstract),
      paymentStatus: userRecord.payment?.status,
    });

    if (locked) {
      return NextResponse.json(
        { error: "Your registration is already locked and cannot be changed." },
        { status: 403, headers: NO_STORE }
      );
    }

    if (parsed.data.participationType === "DELEGATE") {
      if (userRecord.abstract) {
        return NextResponse.json(
          {
            error:
              "You have already saved an abstract. Contact the Secretariat if you need to switch to Delegate (No Abstract).",
          },
          { status: 400, headers: NO_STORE }
        );
      }
      const avail = getDelegateRegistrationAvailability(settings);
      if (!avail.open) {
        return NextResponse.json(
          { error: avail.reason || "Delegate registration is closed." },
          { status: 403, headers: NO_STORE }
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: { participationType: parsed.data.participationType },
      select: { id: true, participationType: true },
    });

    return NextResponse.json(
      {
        message: "Participation path saved.",
        participationType: updated.participationType,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error("Save participation type error:", error);
    return NextResponse.json(
      { error: "Unable to save participation choice" },
      { status: 500, headers: NO_STORE }
    );
  }
}
