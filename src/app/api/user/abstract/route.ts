import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedParticipant } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getLockedMessageForType, isRegistrationLocked } from "@/lib/registration";
import { getSiteSettings, isDeadlinePassed } from "@/lib/settings";
import { trySendSubmissionReceivedEmail } from "@/lib/submission-email";
import { abstractSchema, countWords } from "@/lib/validators";

async function handleSaveAbstract(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedParticipant();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const [settings, userRecord, existingPayment, existingAbstract] = await Promise.all([
      getSiteSettings(),
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { lockedAt: true, participationType: true },
      }),
      prisma.payment.findUnique({ where: { userId: sessionUser.id } }),
      prisma.abstract.findUnique({ where: { userId: sessionUser.id } }),
    ]);

    if (userRecord?.participationType === "DELEGATE") {
      return NextResponse.json(
        {
          error:
            "Your registration path is set to Register Without Abstract. Switch your registration path first to submit an abstract.",
        },
        { status: 403 }
      );
    }

    if (!existingAbstract && isDeadlinePassed(settings.deadline)) {
      return NextResponse.json(
        { error: "The abstract submission deadline has passed. Submissions are closed." },
        { status: 403 }
      );
    }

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

    const body = await request.json();
    const parsed = abstractSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid abstract fields",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const wordCount = countWords(parsed.data.body);
    const isUpdate = Boolean(existingAbstract);

    const [abstract] = await prisma.$transaction([
      prisma.abstract.upsert({
        where: { userId: sessionUser.id },
        update: {
          title: parsed.data.title,
          focalTheme: parsed.data.focalTheme,
          authors: parsed.data.authors,
          affiliations: parsed.data.affiliations,
          keywords: parsed.data.keywords,
          legacyAuthorsText: null,
          correspondingEmail: parsed.data.correspondingEmail,
          mode: parsed.data.mode,
          body: parsed.data.body,
          wordCount,
        },
        create: {
          userId: sessionUser.id,
          title: parsed.data.title,
          focalTheme: parsed.data.focalTheme,
          authors: parsed.data.authors,
          affiliations: parsed.data.affiliations,
          keywords: parsed.data.keywords,
          legacyAuthorsText: null,
          correspondingEmail: parsed.data.correspondingEmail,
          mode: parsed.data.mode,
          body: parsed.data.body,
          wordCount,
        },
      }),
      prisma.user.update({
        where: { id: sessionUser.id },
        data: { participationType: "ABSTRACT" },
      }),
    ]);

    await trySendSubmissionReceivedEmail(sessionUser.id);
    const refreshedUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { lockedAt: true, registrationCode: true, participationType: true },
    });

    return NextResponse.json({
      message: isUpdate
        ? "Abstract updated successfully."
        : "Abstract submitted successfully.",
      abstract,
      participationType: refreshedUser?.participationType ?? "ABSTRACT",
      lockedAt: refreshedUser?.lockedAt ?? null,
      registrationCode: refreshedUser?.registrationCode ?? null,
    });
  } catch (error) {
    console.error("Save abstract error:", error);
    return NextResponse.json({ error: "Failed to save abstract" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return handleSaveAbstract(request);
}

export async function PUT(request: NextRequest) {
  return handleSaveAbstract(request);
}
