import { createHash } from "crypto";
import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";

export const ABUSE_ACTIONS = {
  CREATE_INVITE: "CREATE_INVITE",
  REQUEST_UPLOAD_SIGNATURE: "REQUEST_UPLOAD_SIGNATURE",
  RESPOND_INVITE: "RESPOND_INVITE",
} as const;

export async function getClientIp() {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() ?? "unknown";
  }

  return headerStore.get("x-real-ip") ?? "unknown";
}

export function hashIp(ip: string) {
  return createHash("sha256").update(ip).digest("hex");
}

export async function enforceRateLimit(params: {
  ip: string;
  action: string;
  windowMs: number;
  maxHits: number;
}) {
  const since = new Date(Date.now() - params.windowMs);
  const ipHash = hashIp(params.ip);

  const hits = await prisma.abuseEvent.count({
    where: {
      ipHash,
      action: params.action,
      createdAt: {
        gte: since,
      },
    },
  });

  if (hits >= params.maxHits) {
    throw new Error("Rate limit exceeded. Please try again later.");
  }

  await prisma.abuseEvent.create({
    data: {
      ipHash,
      action: params.action,
    },
  });
}
