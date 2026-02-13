-- CreateEnum
CREATE TYPE "PhotoAspect" AS ENUM ('SQUARE', 'PORTRAIT_4_5', 'PORTRAIT_2_3');

-- CreateTable
CREATE TABLE "ValentineInvite" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "senderEmail" TEXT NOT NULL,
    "messageHtml" TEXT,
    "messageText" TEXT,
    "photoUrl" TEXT,
    "photoAspect" "PhotoAspect",
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ValentineInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ValentineResponse" (
    "id" TEXT NOT NULL,
    "inviteId" TEXT NOT NULL,
    "accepted" BOOLEAN NOT NULL DEFAULT true,
    "responderIpHash" TEXT,
    "respondedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ValentineResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AbuseEvent" (
    "id" SERIAL NOT NULL,
    "ipHash" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AbuseEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ValentineInvite_slug_key" ON "ValentineInvite"("slug");

-- CreateIndex
CREATE INDEX "ValentineInvite_slug_expiresAt_idx" ON "ValentineInvite"("slug", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ValentineResponse_inviteId_key" ON "ValentineResponse"("inviteId");

-- CreateIndex
CREATE INDEX "AbuseEvent_ipHash_action_createdAt_idx" ON "AbuseEvent"("ipHash", "action", "createdAt");

-- AddForeignKey
ALTER TABLE "ValentineResponse" ADD CONSTRAINT "ValentineResponse_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "ValentineInvite"("id") ON DELETE CASCADE ON UPDATE CASCADE;
