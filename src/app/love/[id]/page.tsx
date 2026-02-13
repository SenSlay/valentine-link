import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LoveResponseCard } from "@/components/love-response-card";
import { prisma } from "@/lib/prisma";

async function loadInviteBySlug(id: string) {
  return prisma.valentineInvite.findUnique({
    where: { slug: id },
    include: {
      response: true,
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const invite = await loadInviteBySlug(id);

  if (!invite) {
    return {
      title: "Valentine Link",
      description: "A valentine invite link.",
    };
  }

  const title = `${invite.senderName} asks ${invite.recipientName} to be their valentine`;
  const description =
    invite.messageText?.slice(0, 160) || `A sweet valentine message from ${invite.senderName}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: invite.photoUrl ? [{ url: invite.photoUrl }] : undefined,
    },
    twitter: {
      card: invite.photoUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: invite.photoUrl ? [invite.photoUrl] : undefined,
    },
  };
}

export default async function LovePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const invite = await loadInviteBySlug(id);

  if (!invite) {
    notFound();
  }

  const isExpired = invite.expiresAt < new Date();

  if (isExpired) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center justify-center px-4 py-10">
        <section className="glass-card w-full rounded-3xl p-8 text-center">
          <h1 className="text-4xl font-bold text-rose-900">This love link has expired 💔</h1>
          <p className="mt-3 text-base font-semibold text-rose-800">
            Links are valid for 7 days. Ask your valentine to send a fresh one.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-rose-700 px-5 py-3 text-sm font-black text-white hover:bg-rose-800"
          >
            Create New Link
          </Link>
        </section>
      </main>
    );
  }

  return (
    <LoveResponseCard
      inviteId={invite.slug}
      senderName={invite.senderName}
      recipientName={invite.recipientName}
      messageHtml={invite.messageHtml}
      photoUrl={invite.photoUrl}
      photoAspect={invite.photoAspect}
      initiallyAccepted={Boolean(invite.response?.accepted)}
      initialResponderMessage={invite.response?.responderMessage ?? null}
    />
  );
}
