import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("invitations:read");
  if (access.error) return access.error;

  const { buffer, meta } = await loadAndValidateScheduleAttachment();
  if (!meta.valid || !buffer) {
    return NextResponse.json(
      { error: meta.error || "Schedule PDF not available" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      ...ADMIN_NO_STORE_HEADERS,
      "Content-Type": "application/pdf",
      "Content-Length": String(buffer.length),
      "Content-Disposition": `inline; filename="${meta.fileName}"`,
    },
  });
}
