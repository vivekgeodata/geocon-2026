import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, isDeadlinePassed } from "@/lib/settings";
import { trySendSubmissionReceivedEmail } from "@/lib/submission-email";
import { abstractSchema, countWords } from "@/lib/validators";

async function handleSaveAbstract(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const [settings, existingPayment, existingAbstract] = await Promise.all([
      getSiteSettings(),
      prisma.payment.findUnique({ where: { userId: sessionUser.id } }),
      prisma.abstract.findUnique({ where: { userId: sessionUser.id } }),
    ]);

    if (isDeadlinePassed(settings.deadline)) {
      return NextResponse.json(
        { error: "The abstract submission deadline has passed. Submissions are closed." },
        { status: 403 }
      );
    }

    if (existingPayment?.status === "APPROVED") {
      return NextResponse.json(
        { error: "Abstract cannot be modified after your registration has been approved." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = abstractSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid abstract fields" },
        { status: 400 }
      );
    }

    const wordCount = countWords(parsed.data.body);
    const isUpdate = Boolean(existingAbstract);

    const abstract = await prisma.abstract.upsert({
      where: { userId: sessionUser.id },
      update: {
        title: parsed.data.title,
        authors: parsed.data.authors,
        presentingEmail: parsed.data.presentingEmail,
        mode: parsed.data.mode,
        body: parsed.data.body,
        wordCount,
      },
      create: {
        userId: sessionUser.id,
        title: parsed.data.title,
        authors: parsed.data.authors,
        presentingEmail: parsed.data.presentingEmail,
        mode: parsed.data.mode,
        body: parsed.data.body,
        wordCount,
      },
    });

    // Sends ONE "Submission Received" email only if payment details also exist
    // and receivedEmailSentAt is still empty.
    await trySendSubmissionReceivedEmail(sessionUser.id);

    return NextResponse.json({
      message: isUpdate
        ? "Abstract updated successfully."
        : "Abstract submitted successfully.",
      abstract,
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
