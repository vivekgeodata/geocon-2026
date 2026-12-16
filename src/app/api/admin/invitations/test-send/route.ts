import { NextRequest } from "next/server";
import { INVITATION_CONFIG } from "@/config/invitations";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { sendInvitationMail } from "@/lib/email";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { renderInvitationEmail } from "@/lib/invitations/render";
import { getSiteSettings } from "@/lib/settings";
import { invitationTestSendSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let pendingTestMail: {
    to: string;
    subject: string;
    html: string;
    text: string;
    attachment: {
      filename: string;
      content: Buffer;
      contentType: "application/pdf";
    };
  } | null = null;

  const res = await runAdminMutation(
    request,
    {
      permission: "invitations:send",
      requireStepUp: true,
      schema: invitationTestSendSchema,
    },
    async ({ admin, input }) => {
      const attachmentRes = await loadAndValidateScheduleAttachment();
      if (!attachmentRes.meta.valid || !attachmentRes.buffer) {
        throw new AdminMutationError(
          attachmentRes.meta.error || "Schedule PDF attachment is missing or invalid.",
          400
        );
      }

      const settings = await getSiteSettings();
      const rendered = renderInvitationEmail({
        segment: input.segment,
        recipient: {
          name: admin.name,
          regId: "GEOCON26-TEST",
          category: "FACULTY_SCIENTIST",
          abstractTitle:
            input.segment === "DELEGATE"
              ? null
              : `Sample ${input.segment === "POSTER" ? "Poster" : "Oral"} Presentation Title for Test Preview`,
        },
        subjectTemplate: input.subject,
        customNote: input.customNote,
        importantDates: settings.importantDates,
        isTest: true,
      });

      pendingTestMail = {
        to: admin.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        attachment: {
          filename: attachmentRes.meta.fileName,
          content: attachmentRes.buffer,
          contentType: "application/pdf",
        },
      };

      return {
        result: {
          message: `Test ${input.segment} invitation dispatched to ${admin.email} with ${attachmentRes.meta.fileName}.`,
          to: admin.email,
          subject: rendered.subject,
        },
        audit: {
          action: INVITATION_CONFIG.auditActions.testSend,
          entityType: "EmailCampaign",
          entityId: "test-send",
          summary: `Sent [TEST] ${input.segment} invitation email to admin ${admin.email}`,
          after: {
            segment: input.segment,
            toEmail: admin.email,
            subject: rendered.subject,
            attachmentName: attachmentRes.meta.fileName,
          },
        },
      };
    }
  );

  if (res.ok && pendingTestMail) {
    try {
      await sendInvitationMail(pendingTestMail);
    } catch (err) {
      console.error("Admin test invitation send failed:", err);
      const shortErr = err instanceof Error ? err.message.slice(0, 180) : "SMTP error";
      return new Response(
        JSON.stringify({
          error: `Test email audit recorded, but SMTP delivery failed: ${shortErr}`,
        }),
        { status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    }
  }

  return res;
}
