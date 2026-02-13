/*
  Warnings:

  - Added the required column `recipientName` to the `ValentineInvite` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ValentineInvite" ADD COLUMN     "recipientName" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ValentineResponse" ADD COLUMN     "responderMessage" TEXT;
