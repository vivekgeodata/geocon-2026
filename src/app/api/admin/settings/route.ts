import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { siteSettingsUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

const MAX_QR_BYTES = 5 * 1024 * 1024;

function detectImageType(buffer: Buffer): "png" | "jpg" | null {
  if (buffer.length < 8) return null;
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  return null;
}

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

    const current = await getSiteSettings();
    await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        fees: JSON.stringify(parsed.data.fees),
        deadline: new Date(parsed.data.deadline),
        importantDates: JSON.stringify(parsed.data.importantDates),
      },
      create: {
        id: "default",
        qrImageUrl: current.qrImageUrl,
        fees: JSON.stringify(parsed.data.fees),
        deadline: new Date(parsed.data.deadline),
        importantDates: JSON.stringify(parsed.data.importantDates),
      },
    });

    const updated = await getSiteSettings();
    return NextResponse.json({
      message: "Conference settings updated successfully.",
      settings: updated,
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("qrImage");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a QR image (PNG/JPG)." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_QR_BYTES) {
      return NextResponse.json({ error: "QR image must be between 1 B and 5 MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImageType(buffer);
    if (!ext) {
      return NextResponse.json(
        { error: "Invalid image format. Only PNG and JPG files are accepted." },
        { status: 400 }
      );
    }

    const qrDir = path.join(process.cwd(), "public", "qr");
    await fs.mkdir(qrDir, { recursive: true });
    const filename = `payment-qr-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(qrDir, filename), buffer);

    const qrImageUrl = `/qr/${filename}`;
    const current = await getSiteSettings();
    await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: { qrImageUrl },
      create: {
        id: "default",
        qrImageUrl,
        fees: JSON.stringify(current.fees),
        deadline: new Date(current.deadline),
        importantDates: JSON.stringify(current.importantDates),
      },
    });

    return NextResponse.json({
      message: "Payment QR code image updated successfully.",
      qrImageUrl,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to upload QR code";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
