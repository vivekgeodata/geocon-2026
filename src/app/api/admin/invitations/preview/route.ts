import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { renderInvitationEmail } from "@/lib/invitations/render";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { invitationPreviewSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess("invitations:read");
  if (access.error) return access.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const parsed = invitationPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid preview request" },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const [settings, attachmentRes, sampleUser] = await Promise.all([
    getSiteSettings(),
    loadAndValidateScheduleAttachment(),
    parsed.data.sampleUserId
      ? prisma.user.findUnique({
          where: { id: parsed.data.sampleUserId },
          select: {
            name: true,
            category: true,
            registrationCode: true,
            abstract: { select: { title: true, mode: true } },
          },
        })
      : prisma.user.findFirst({
          where: {
            role: "USER",
            deletedAt: null,
            disabledAt: null,
            payment: { is: { status: "APPROVED" } },
            ...(parsed.data.segment === "DELEGATE"
              ? { participationType: "DELEGATE", abstract: { is: null } }
              : {
                  participationType: "ABSTRACT",
                  abstract: { is: { mode: parsed.data.segment } },
                }),
          },
          select: {
            name: true,
            category: true,
            registrationCode: true,
            abstract: { select: { title: true, mode: true } },
          },
        }),
  ]);

  const sampleRecipient = sampleUser
    ? {
        name: sampleUser.name,
        regId: sampleUser.registrationCode || "GEOCON26-SAMPLE",
        category: sampleUser.category,
        abstractTitle: sampleUser.abstract?.title || null,
      }
    : {
        name: "Dr. Ananya Menon",
        regId: "GEOCON26-0101",
        category: "FACULTY_SCIENTIST",
        abstractTitle:
          parsed.data.segment === "DELEGATE"
            ? null
            : `${SITE_CONFIG.shortName} Sample Abstract Submission Title`,
      };

  const rendered = renderInvitationEmail({
    segment: parsed.data.segment,
    recipient: sampleRecipient,
    subjectTemplate: parsed.data.subject,
    customNote: parsed.data.customNote,
    importantDates: settings.importantDates,
  });

  return NextResponse.json(
    {
      ...rendered,
      sampleRecipient,
      attachment: attachmentRes.meta,
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
