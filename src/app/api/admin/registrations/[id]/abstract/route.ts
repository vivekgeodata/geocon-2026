import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { abstractSchema, countWords } from "@/lib/validators";

/**
 * Admin Secretariat Correction Endpoint (PATCH)
 * Allows committee admins to correct abstract metadata/text even on locked registrations.
 * Records editedByAdminId and editedByAdminAt; sends NO automatic email to the participant.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { abstract: true },
    });

    if (!user || user.role !== "USER") {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }

    if (!user.abstract) {
      return NextResponse.json(
        { error: "Participant has not submitted an abstract yet." },
        { status: 400 }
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

    const updatedAbstract = await prisma.abstract.update({
      where: { userId: user.id },
      data: {
        title: parsed.data.title,
        authors: parsed.data.authors,
        affiliations: parsed.data.affiliations,
        keywords: parsed.data.keywords,
        legacyAuthorsText: null,
        correspondingEmail: parsed.data.correspondingEmail,
        mode: parsed.data.mode,
        body: parsed.data.body,
        wordCount,
        editedByAdminId: admin.id,
        editedByAdminAt: new Date(),
      },
    });

    return NextResponse.json({
      message: "Abstract updated by Secretariat.",
      abstract: updatedAbstract,
    });
  } catch (error) {
    console.error("Admin abstract update error:", error);
    return NextResponse.json(
      { error: "Unable to update abstract" },
      { status: 500 }
    );
  }
}
