import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
    return NextResponse.json({ error: "Link expired." }, { status: 410 });
  }

  return NextResponse.json({
    senderName: invite.senderName,
    recipientName: invite.recipientName,
    messageHtml: invite.messageHtml,
    photoUrl: invite.photoUrl,
    photoAspect: invite.photoAspect,
    expiresAt: invite.expiresAt,
    accepted: Boolean(invite.response?.accepted),
    respondedAt: invite.response?.respondedAt ?? null,
    responderMessage: invite.response?.responderMessage ?? null,
  });
}
