import { z } from "zod";
import sanitizeHtml from "sanitize-html";

const BLOCKED_TERMS = [
  "viagra",
  "casino",
  "crypto giveaway",
  "xxx",
  "escort",
  "porn",
  "onlyfans",
] as const;

export const createInviteSchema = z.object({
  senderName: z.string().trim().min(2).max(80),
  recipientName: z.string().trim().min(2).max(80),
  senderEmail: z.string().trim().email().max(320),
  messageHtml: z.string().max(4000).optional().nullable(),
  photoUrl: z.string().url().max(2048).optional().nullable(),
  photoAspect: z.enum(["SQUARE", "PORTRAIT_4_5", "PORTRAIT_2_3"]).optional().nullable(),
  honeypot: z.string().max(0).optional(),
});

export const respondInviteSchema = z.object({
  responderMessage: z.string().trim().max(300).optional().nullable(),
});

export const uploadSignatureSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png"]),
  sizeInBytes: z.number().int().positive().max(5 * 1024 * 1024),
});

export function sanitizeMessage(messageHtml: string | null | undefined) {
  if (!messageHtml) {
    return { html: null, plainText: null };
  }

  const html = sanitizeHtml(messageHtml, {
    allowedTags: ["b", "strong", "i", "em", "u", "p", "br", "ul", "ol", "li", "span"],
    allowedAttributes: {
      span: ["style"],
    },
    allowedStyles: {
      span: {
        color: [/^#[0-9a-fA-F]{3,6}$/],
      },
    },
    disallowedTagsMode: "discard",
  }).trim();

  const plainText = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();

  if (plainText.length > 1000) {
    throw new Error("Message must be 1000 characters or fewer.");
  }

  return {
    html: html.length > 0 ? html : null,
    plainText: plainText.length > 0 ? plainText : null,
  };
}

export function hasBlockedTerms(value: string) {
  const normalized = value.toLowerCase();
  return BLOCKED_TERMS.some((term) => normalized.includes(term));
}

export function isCloudinaryUrl(url: string | null | undefined) {
  if (!url) {
    return true;
  }

  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith("res.cloudinary.com");
  } catch {
    return false;
  }
}
