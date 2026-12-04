import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import {
  ADMIN_NO_STORE_HEADERS,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { getSiteSettings } from "@/lib/settings";
import { siteSettingsUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("settings:read");
  if (access.error) return access.error;
  const settings = await getSiteSettings();
  return NextResponse.json(settings, { headers: ADMIN_NO_STORE_HEADERS });
}

export async function PUT(request: NextRequest) {
  const res = await runAdminMutation(
    request,
    {
      permission: "settings:write",
      schema: siteSettingsUpdateSchema,
    },
    async ({ input, tx }) => {
      const before = await getSiteSettings();
      const delegateDeadlineDate = input.registrationDeadline
        ? new Date(input.registrationDeadline)
        : null;

      await tx.siteSettings.upsert({
        where: { id: "default" },
        update: {
          qrImageUrl: SITE_CONFIG.qrImagePath,
          fees: JSON.stringify(input.fees),
          deadline: new Date(input.deadline),
          registrationOpen: input.registrationOpen,
          registrationDeadline: delegateDeadlineDate,
          importantDates: JSON.stringify(input.importantDates),
        },
        create: {
          id: "default",
          qrImageUrl: SITE_CONFIG.qrImagePath,
          fees: JSON.stringify(input.fees),
          deadline: new Date(input.deadline),
          registrationOpen: input.registrationOpen,
          registrationDeadline: delegateDeadlineDate,
          importantDates: JSON.stringify(input.importantDates),
        },
      });

      const afterSettings = {
        ...before,
        fees: input.fees,
        deadline: new Date(input.deadline).toISOString(),
        registrationOpen: input.registrationOpen,
        registrationDeadline: delegateDeadlineDate
          ? delegateDeadlineDate.toISOString()
          : null,
        importantDates: input.importantDates,
      };

      return {
        result: {
          message: "Conference settings updated successfully.",
          settings: afterSettings,
        },
        audit: {
          action: "SETTINGS_UPDATED",
          entityType: "SiteSettings",
          entityId: "default",
          summary: "Updated conference fees, deadlines, and venue settings",
          before,
          after: afterSettings,
        },
      };
    }
  );

  if (res.ok) {
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/important-dates");
    revalidatePath("/registration");
    revalidatePath("/call-for-abstracts");
    revalidatePath("/faq");
    revalidatePath("/admin/settings");
    revalidatePath("/dashboard");
  }

  return res;
}
