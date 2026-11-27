import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG, getRegistrationProgress } from "@/config/site";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { generateAllAbstractsPdf } from "@/lib/pdf";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const format = (new URL(request.url).searchParams.get("format") || "pdf").toLowerCase();

  const abstracts = await prisma.abstract.findMany({
    where: { user: { role: "USER" } },
    orderBy: { submittedAt: "asc" },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          institution: true,
          category: true,
          registrationCode: true,
          payment: { select: { status: true } },
        },
      },
    },
  });

  if (format === "txt") {
    const blocks = abstracts.map((a, idx) => {
      const progress = getRegistrationProgress(true, a.user.payment?.status);
      return [
        `========================================================================`,
        `ABSTRACT #${idx + 1} | MODE: ${a.mode} | WORDS: ${a.wordCount} | STATUS: ${progress.label}`,
        `Title: ${a.title}`,
        `Authors: ${a.authors}`,
        `Presenting Author Email: ${a.presentingEmail}`,
        `Registrant: ${a.user.name} (${a.user.institution}) <${a.user.email}>`,
        `Submitted: ${a.submittedAt.toISOString()}`,
        ``,
        a.body,
        ``,
      ].join("\n");
    });

    const content =
      blocks.length > 0
        ? `${SITE_CONFIG.shortName} — SUBMITTED ABSTRACTS (${abstracts.length})\n\n` + blocks.join("\n")
        : "No abstracts have been submitted yet.";

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${SITE_CONFIG.shortName}-Abstracts.txt"`,
      },
    });
  }

  const pdfBytes = await generateAllAbstractsPdf(
    abstracts.map((a) => ({
      registrationCode: a.user.registrationCode,
      userName: a.user.name,
      userEmail: a.user.email,
      institution: a.user.institution,
      category: a.user.category,
      paymentStatus: getRegistrationProgress(true, a.user.payment?.status).label,
      title: a.title,
      authors: a.authors,
      presentingEmail: a.presentingEmail,
      mode: a.mode,
      wordCount: a.wordCount,
      body: a.body,
      submittedAt: a.submittedAt,
    }))
  );

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="GEOCON-2026-Book-of-Abstracts.pdf"`,
    },
  });
}
