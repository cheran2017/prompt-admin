-- CreateEnum
CREATE TYPE "PromptStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('Spam', 'Inappropriate', 'Misleading', 'BrokenWrongContent', 'Other');

-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('free', 'premium');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('active', 'canceled', 'expired');

-- CreateEnum
CREATE TYPE "SubscriptionSource" AS ENUM ('mock', 'store', 'admin');

-- AlterTable Prompt
ALTER TABLE "Prompt" ADD COLUMN "status" "PromptStatus" NOT NULL DEFAULT 'published';
ALTER TABLE "Prompt" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Convert PromptReport.reason string -> enum
ALTER TABLE "PromptReport" ADD COLUMN "reason_new" "ReportReason";

UPDATE "PromptReport"
SET "reason_new" = CASE
  WHEN "reason" = 'Spam' THEN 'Spam'::"ReportReason"
  WHEN "reason" = 'Inappropriate' THEN 'Inappropriate'::"ReportReason"
  WHEN "reason" = 'Misleading' THEN 'Misleading'::"ReportReason"
  WHEN "reason" = 'Broken / wrong content' THEN 'BrokenWrongContent'::"ReportReason"
  WHEN "reason" = 'Other' THEN 'Other'::"ReportReason"
  ELSE 'Other'::"ReportReason"
END;

ALTER TABLE "PromptReport" DROP COLUMN "reason";
ALTER TABLE "PromptReport" RENAME COLUMN "reason_new" TO "reason";
ALTER TABLE "PromptReport" ALTER COLUMN "reason" SET NOT NULL;

-- AlterTable admins / app_users
ALTER TABLE "admins" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "app_users" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "app_users" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateTable unlock_grants
CREATE TABLE "unlock_grants" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "promptId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "unlock_grants_pkey" PRIMARY KEY ("id")
);

-- CreateTable subscriptions
CREATE TABLE "subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "SubscriptionPlan" NOT NULL DEFAULT 'free',
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'active',
    "source" "SubscriptionSource" NOT NULL DEFAULT 'mock',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "unlock_grants_userId_promptId_idx" ON "unlock_grants"("userId", "promptId");
CREATE INDEX "unlock_grants_tokenHash_idx" ON "unlock_grants"("tokenHash");
CREATE UNIQUE INDEX "subscriptions_userId_key" ON "subscriptions"("userId");
CREATE UNIQUE INDEX "app_users_providerSub_key" ON "app_users"("providerSub");

ALTER TABLE "unlock_grants" ADD CONSTRAINT "unlock_grants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "unlock_grants" ADD CONSTRAINT "unlock_grants_promptId_fkey" FOREIGN KEY ("promptId") REFERENCES "Prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
