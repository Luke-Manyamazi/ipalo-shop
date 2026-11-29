import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { escapeHtml, sendEmail, SHOP_EMAIL } from "@/lib/email";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(5).max(5000),
  // Honeypot — real users never fill this in
  website: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = contactSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Please fill in your name, email and message." }, { status: 400 });
    }
    const { name, email, subject, message, website } = parsed.data;

    // Silently accept bot submissions without sending anything
    if (website) return NextResponse.json({ success: true });

    const sent = await sendEmail({
      to: SHOP_EMAIL,
      replyTo: email,
      subject: `Contact form: ${subject || "New message"} — ${name}`,
      html: `<p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
        <p><strong>Subject:</strong> ${escapeHtml(subject || "—")}</p>
        <p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
      text: `From: ${name} <${email}>\nSubject: ${subject || "—"}\n\n${message}`,
    });

    if (!sent) {
      return NextResponse.json(
        { error: `We couldn't send your message right now. Please email us at ${SHOP_EMAIL}.` },
        { status: 503 }
      );
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
