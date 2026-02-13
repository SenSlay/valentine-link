import { NextResponse } from "next/server";

import { ABUSE_ACTIONS, enforceRateLimit, getClientIp } from "@/lib/abuse";
import { cloudinary } from "@/lib/cloudinary";
import { uploadSignatureSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const ip = await getClientIp();
    await enforceRateLimit({
      ip,
      action: ABUSE_ACTIONS.REQUEST_UPLOAD_SIGNATURE,
      windowMs: 60 * 60 * 1000,
      maxHits: 30,
    });

    const payload = await request.json();
    const validation = uploadSignatureSchema.safeParse(payload);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid upload metadata." }, { status: 400 });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "valentine-app";

    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder,
      },
      process.env.CLOUDINARY_API_SECRET ?? ""
    );

    return NextResponse.json({
      timestamp,
      folder,
      signature,
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to sign upload.";
    const statusCode = message.toLowerCase().includes("rate limit") ? 429 : 500;

    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
