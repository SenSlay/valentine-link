import { customAlphabet } from "nanoid";
import { NextResponse } from "next/server";

import { ABUSE_ACTIONS, enforceRateLimit, getClientIp } from "@/lib/abuse";
import { prisma } from "@/lib/prisma";
import {
  createInviteSchema,
  hasBlockedTerms,
  isCloudinaryUrl,
  sanitizeMessage,
} from "@/lib/validators";

const nanoid = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 10);

async function generateUniqueSlug() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const slug = nanoid();
    const exists = await prisma.valentineInvite.findUnique({ where: { slug } });

    if (!exists) {
      return slug;
    }
  }

  throw new Error("Unable to generate unique link id.");
}

export async function POST(request: Request) {
  try {
    const ip = await getClientIp();
    await enforceRateLimit({
      ip,
      action: ABUSE_ACTIONS.CREATE_INVITE,
      windowMs: 60 * 60 * 1000,
      maxHits: 12,
    });

    const payload = await request.json();
    const validation = createInviteSchema.safeParse(payload);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
    }

    const {
      senderName,
      recipientName,
      senderEmail,
      messageHtml,
      photoUrl,
      photoAspect,
      honeypot,
    } = validation.data;

    if (honeypot && honeypot.length > 0) {
      return NextResponse.json({ error: "Unable to process request." }, { status: 400 });
    }

    if (!isCloudinaryUrl(photoUrl)) {
      return NextResponse.json({ error: "Photo must be hosted on Cloudinary." }, { status: 400 });
    }

    const sanitizedMessage = sanitizeMessage(messageHtml);

    const combinedText = `${senderName} ${recipientName} ${sanitizedMessage.plainText ?? ""}`;
    if (hasBlockedTerms(combinedText)) {
      return NextResponse.json({ error: "Message contains blocked content." }, { status: 400 });
    }

    const slug = await generateUniqueSlug();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invite = await prisma.valentineInvite.create({
      data: {
        slug,
        senderName,
        recipientName,
        senderEmail,
        messageHtml: sanitizedMessage.html,
        messageText: sanitizedMessage.plainText,
        photoUrl: photoUrl ?? null,
        photoAspect: photoAspect ?? null,
        expiresAt,
      },
      select: {
        slug: true,
        expiresAt: true,
      },
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    return NextResponse.json({
      url: `${origin}/love/${invite.slug}`,
      expiresAt: invite.expiresAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create invite.";
    const statusCode = message.toLowerCase().includes("rate limit") ? 429 : 500;

    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
