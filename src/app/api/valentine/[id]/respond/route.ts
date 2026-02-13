import { NextResponse } from "next/server";

import { ABUSE_ACTIONS, enforceRateLimit, getClientIp, hashIp } from "@/lib/abuse";
import { sendResponseNotification } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { hasBlockedTerms, respondInviteSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = await getClientIp();
    await enforceRateLimit({
      ip,
      action: ABUSE_ACTIONS.RESPOND_INVITE,
      windowMs: 60 * 60 * 1000,
      maxHits: 60,
    });

    const payload = await request.json().catch(() => ({}));
    const validation = respondInviteSchema.safeParse(payload);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid response message." }, { status: 400 });
    }

    const responderMessage = validation.data.responderMessage?.trim() || null;
    if (responderMessage && hasBlockedTerms(responderMessage)) {
      return NextResponse.json({ error: "Message contains blocked content." }, { status: 400 });
    }

    const { id } = await params;

    const invite = await prisma.valentineInvite.findUnique({
      where: { slug: id },
      include: {
        response: true,
      },
    });

    if (!invite) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    if (invite.expiresAt < new Date()) {
      return NextResponse.json({ error: "This link has expired." }, { status: 410 });
    }

    if (invite.response) {
      return NextResponse.json({ accepted: true, respondedAt: invite.response.respondedAt });
    }

    const response = await prisma.valentineResponse.create({
      data: {
        inviteId: invite.id,
        accepted: true,
        responderMessage,
        responderIpHash: hashIp(ip),
      },
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    try {
      await sendResponseNotification({
        to: invite.senderEmail,
        senderName: invite.senderName,
        inviteUrl: `${origin}/love/${invite.slug}`,
        respondedAt: response.respondedAt,
      });
    } catch (mailError) {
      console.error("Failed to send response email:", mailError);
    }

    return NextResponse.json({
      accepted: true,
      respondedAt: response.respondedAt,
      responderMessage: response.responderMessage,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit response.";
    const statusCode = message.toLowerCase().includes("rate limit") ? 429 : 500;

    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
