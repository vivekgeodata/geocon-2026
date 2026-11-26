import { NextRequest, NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/csrf";
import { sendContactFormEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid contact form submission" },
        { status: 400 }
      );
    }

    await sendContactFormEmail(parsed.data);
    return NextResponse.json({
      message: "Your inquiry has been sent to geocon.cusat@gmail.com. We will respond shortly.",
    });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { error: "Unable to send your message right now. Please email geocon.cusat@gmail.com directly." },
      { status: 500 }
    );
  }
}
