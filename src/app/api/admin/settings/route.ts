import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { siteSettingsUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json(settings);
}

export async function PUT(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = siteSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid settings values" },
        { status: 400 }
      );
    }

    await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        qrImageUrl: SITE_CONFIG.qrImagePath,
        fees: JSON.stringify(parsed.data.fees),
        deadline: new Date(parsed.data.deadline),
        importantDates: JSON.stringify(parsed.data.importantDates),
      },
      create: {
        id: "default",
        qrImageUrl: SITE_CONFIG.qrImagePath,
        fees: JSON.stringify(parsed.data.fees),
        deadline: new Date(parsed.data.deadline),
        importantDates: JSON.stringify(parsed.data.importantDates),
      },
    });

    const updated = await getSiteSettings();
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/important-dates");
    revalidatePath("/registration");
    revalidatePath("/call-for-abstracts");
    revalidatePath("/faq");
    revalidatePath("/admin/settings");
    revalidatePath("/dashboard");

    return NextResponse.json({
      message: "Conference settings updated successfully.",
      settings: updated,
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
