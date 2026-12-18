-- AlterTable
ALTER TABLE "CourseOffer" ADD COLUMN     "eventDate" DATE;

-- CreateTable
CREATE TABLE "CampaignRegistration" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'HOLD',
    "amountPaise" INTEGER NOT NULL,
    "paymentLinkId" TEXT,
    "paymentLinkUrl" TEXT,
    "paymentId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "seatNumber" INTEGER,
    "batchName" TEXT,
    "batchTime" TEXT,
    "participantName" TEXT NOT NULL,
    "participantEmail" TEXT NOT NULL,
    "registrationData" JSONB NOT NULL,
    "emailStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRegistration_paymentLinkId_key" ON "CampaignRegistration"("paymentLinkId");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRegistration_paymentId_key" ON "CampaignRegistration"("paymentId");

-- CreateIndex
CREATE INDEX "CampaignRegistration_offerId_status_expiresAt_idx" ON "CampaignRegistration"("offerId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "CampaignRegistration_userId_offerId_status_idx" ON "CampaignRegistration"("userId", "offerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRegistration_offerId_seatNumber_key" ON "CampaignRegistration"("offerId", "seatNumber");

-- AddForeignKey
ALTER TABLE "CampaignRegistration" ADD CONSTRAINT "CampaignRegistration_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "CourseOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignRegistration" ADD CONSTRAINT "CampaignRegistration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

