-- Integration execution: communication campaigns with revisioned content and approvals.
-- Git only; do not apply to any environment without separate owner authorization.

CREATE TYPE "CommunicationCampaignStatus" AS ENUM ('DRAFT', 'AWAITING_APPROVAL', 'APPROVED', 'ENQUEUED', 'CANCELLED', 'FAILED');
CREATE TYPE "CommunicationCampaignApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'REVOKED');

CREATE TABLE "CommunicationCampaign" (
    "id" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "managedSiteId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channel" "CrmConsentChannel" NOT NULL,
    "purpose" "CrmConsentPurpose" NOT NULL,
    "status" "CommunicationCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "activeRevisionId" TEXT,
    "approvedRevisionId" TEXT,
    "createIdempotencyKey" TEXT,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunicationCampaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunicationCampaignRevision" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "contentHash" TEXT NOT NULL,
    "subject" TEXT,
    "bodyText" TEXT NOT NULL,
    "bodyHtml" TEXT,
    "senderIdentityId" TEXT,
    "audienceContactIds" JSONB NOT NULL,
    "contentVersion" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunicationCampaignRevision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommunicationCampaignApproval" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "status" "CommunicationCampaignApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "approverUserId" TEXT,
    "contentHash" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunicationCampaignApproval_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunicationCampaign_createIdempotencyKey_key" ON "CommunicationCampaign"("createIdempotencyKey");
CREATE INDEX "CommunicationCampaign_customerAccountId_status_idx" ON "CommunicationCampaign"("customerAccountId", "status");
CREATE INDEX "CommunicationCampaign_customerAccountId_createdAt_idx" ON "CommunicationCampaign"("customerAccountId", "createdAt");

CREATE UNIQUE INDEX "CommunicationCampaignRevision_campaignId_revisionNumber_key" ON "CommunicationCampaignRevision"("campaignId", "revisionNumber");
CREATE INDEX "CommunicationCampaignRevision_campaignId_contentHash_idx" ON "CommunicationCampaignRevision"("campaignId", "contentHash");

CREATE INDEX "CommunicationCampaignApproval_campaignId_status_idx" ON "CommunicationCampaignApproval"("campaignId", "status");
CREATE INDEX "CommunicationCampaignApproval_revisionId_idx" ON "CommunicationCampaignApproval"("revisionId");

ALTER TABLE "CommunicationCampaign" ADD CONSTRAINT "CommunicationCampaign_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommunicationCampaignRevision" ADD CONSTRAINT "CommunicationCampaignRevision_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CommunicationCampaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommunicationCampaignApproval" ADD CONSTRAINT "CommunicationCampaignApproval_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CommunicationCampaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommunicationCampaignApproval" ADD CONSTRAINT "CommunicationCampaignApproval_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "CommunicationCampaignRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
