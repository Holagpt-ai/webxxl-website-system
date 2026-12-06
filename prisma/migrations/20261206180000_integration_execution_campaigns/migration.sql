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

ALTER TABLE "CommunicationIntent" ADD COLUMN IF NOT EXISTS "contentVersion" TEXT;
ALTER TABLE "CommunicationIntent" ADD COLUMN IF NOT EXISTS "policyVersion" TEXT;
ALTER TABLE "CommunicationIntent" ADD COLUMN IF NOT EXISTS "approvedMessageDigest" TEXT;

CREATE TABLE "OAuthStateNonce" (
    "id" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OAuthStateNonce_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OAuthStateNonce_expiresAt_idx" ON "OAuthStateNonce"("expiresAt");

CREATE TABLE "GoogleProviderOAuthBundle" (
    "id" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "managedSiteId" TEXT NOT NULL,
    "propertyRef" TEXT NOT NULL,
    "ciphertext" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GoogleProviderOAuthBundle_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GoogleProviderOAuthBundle_customerAccountId_managedSiteId_propertyRef_key" ON "GoogleProviderOAuthBundle"("customerAccountId", "managedSiteId", "propertyRef");
CREATE INDEX "GoogleProviderOAuthBundle_customerAccountId_managedSiteId_idx" ON "GoogleProviderOAuthBundle"("customerAccountId", "managedSiteId");
ALTER TABLE "GoogleProviderOAuthBundle" ADD CONSTRAINT "GoogleProviderOAuthBundle_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleProviderOAuthBundle" ADD CONSTRAINT "GoogleProviderOAuthBundle_managedSiteId_fkey" FOREIGN KEY ("managedSiteId") REFERENCES "ManagedSite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CommunicationIntentDispatchClaim" (
    "intentId" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunicationIntentDispatchClaim_pkey" PRIMARY KEY ("intentId")
);
CREATE UNIQUE INDEX "CommunicationIntentDispatchClaim_idempotencyKey_key" ON "CommunicationIntentDispatchClaim"("idempotencyKey");
CREATE INDEX "CommunicationIntentDispatchClaim_customerAccountId_idx" ON "CommunicationIntentDispatchClaim"("customerAccountId");
ALTER TABLE "CommunicationIntentDispatchClaim" ADD CONSTRAINT "CommunicationIntentDispatchClaim_intentId_fkey" FOREIGN KEY ("intentId") REFERENCES "CommunicationIntent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "MarketingStudioQuotaCounter" (
    "customerAccountId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "usedUnits" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingStudioQuotaCounter_pkey" PRIMARY KEY ("customerAccountId","periodKey","operation")
);
