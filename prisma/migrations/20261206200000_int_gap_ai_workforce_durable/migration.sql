-- INT-GAP-AI: durable Batch 6 orchestration, execution records, worker heartbeats (source-only).

CREATE TYPE "AiWorkforcePreparationStatus" AS ENUM ('PENDING_APPROVAL', 'PREPARED', 'APPROVED_EFFECT_BLOCKED', 'REJECTED');
CREATE TYPE "AiWorkforceApprovalStatus" AS ENUM ('ACTIVE', 'CONSUMED', 'REVOKED', 'EXPIRED');
CREATE TYPE "CustomerAiExecutionStatus" AS ENUM ('QUEUED', 'CLAIMED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'RECONCILIATION_REQUIRED');

CREATE TABLE "AiWorkforcePreparationRecord" (
    "id" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "managedSiteId" TEXT,
    "actorUserId" TEXT NOT NULL,
    "toolKey" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestFingerprint" TEXT NOT NULL,
    "actionHash" TEXT NOT NULL,
    "status" "AiWorkforcePreparationStatus" NOT NULL,
    "executionState" TEXT NOT NULL,
    "coverageState" TEXT NOT NULL,
    "customerChargeUsd" INTEGER NOT NULL DEFAULT 0,
    "estimatedInternalSubunits" INTEGER NOT NULL,
    "outbound" TEXT NOT NULL,
    "moneyEffect" TEXT NOT NULL,
    "liveInference" TEXT NOT NULL,
    "persistenceLabel" TEXT NOT NULL,
    "externalEffectCount" INTEGER NOT NULL DEFAULT 0,
    "workflowJson" JSONB NOT NULL,
    "draftJson" JSONB NOT NULL,
    "approvalId" TEXT,
    "approverUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiWorkforcePreparationRecord_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AiWorkforcePreparationRecord_customerAccountId_idempotencyKey_key" ON "AiWorkforcePreparationRecord"("customerAccountId", "idempotencyKey");
CREATE INDEX "AiWorkforcePreparationRecord_customerAccountId_createdAt_idx" ON "AiWorkforcePreparationRecord"("customerAccountId", "createdAt");
ALTER TABLE "AiWorkforcePreparationRecord" ADD CONSTRAINT "AiWorkforcePreparationRecord_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AiWorkforcePreparationApprovalRecord" (
    "id" TEXT NOT NULL,
    "preparationId" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "toolKey" TEXT NOT NULL,
    "actionHash" TEXT NOT NULL,
    "allowedDecision" TEXT NOT NULL,
    "status" "AiWorkforceApprovalStatus" NOT NULL DEFAULT 'ACTIVE',
    "issuerUserId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "maxUses" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiWorkforcePreparationApprovalRecord_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiWorkforcePreparationApprovalApprovalRecord_preparationId_idx" ON "AiWorkforcePreparationApprovalRecord"("preparationId");
CREATE INDEX "AiWorkforcePreparationApprovalRecord_customerAccountId_createdAt_idx" ON "AiWorkforcePreparationApprovalRecord"("customerAccountId", "createdAt");
ALTER TABLE "AiWorkforcePreparationApprovalRecord" ADD CONSTRAINT "AiWorkforcePreparationApprovalRecord_preparationId_fkey" FOREIGN KEY ("preparationId") REFERENCES "AiWorkforcePreparationRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiWorkforcePreparationApprovalRecord" ADD CONSTRAINT "AiWorkforcePreparationApprovalRecord_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AiWorkforceAccountPause" (
    "customerAccountId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL,
    "reason" TEXT,
    "setByUserId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiWorkforceAccountPause_pkey" PRIMARY KEY ("customerAccountId")
);
ALTER TABLE "AiWorkforceAccountPause" ADD CONSTRAINT "AiWorkforceAccountPause_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AiWorkforceBudgetPeriod" (
    "customerAccountId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "usedSubunits" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiWorkforceBudgetPeriod_pkey" PRIMARY KEY ("customerAccountId","periodKey")
);
ALTER TABLE "AiWorkforceBudgetPeriod" ADD CONSTRAINT "AiWorkforceBudgetPeriod_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AiWorkforceBudgetReservation" (
    "id" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestFingerprint" TEXT NOT NULL,
    "amountSubunits" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiWorkforceBudgetReservation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerAiExecutionBudgetReservation" (
    "id" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestFingerprint" TEXT NOT NULL,
    "amountSubunits" INTEGER NOT NULL DEFAULT 0,
    "consumed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerAiExecutionBudgetReservation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomerAiExecutionBudgetReservation_customerAccountId_employeeId_idempotencyKey_key" ON "CustomerAiExecutionBudgetReservation"("customerAccountId", "employeeId", "idempotencyKey");
CREATE INDEX "CustomerAiExecutionBudgetReservation_customerAccountId_periodKey_idx" ON "CustomerAiExecutionBudgetReservation"("customerAccountId", "periodKey");
ALTER TABLE "CustomerAiExecutionBudgetReservation" ADD CONSTRAINT "CustomerAiExecutionBudgetReservation_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "AiWorkforceBudgetReservation_customerAccountId_periodKey_idempotencyKey_key" ON "AiWorkforceBudgetReservation"("customerAccountId", "periodKey", "idempotencyKey");
ALTER TABLE "AiWorkforceBudgetReservation" ADD CONSTRAINT "AiWorkforceBudgetReservation_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CustomerAiExecutionRecord" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "customerAccountId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "managedSiteId" TEXT,
    "taskKind" TEXT NOT NULL,
    "toolKey" TEXT,
    "status" "CustomerAiExecutionStatus" NOT NULL DEFAULT 'QUEUED',
    "idempotencyKey" TEXT NOT NULL,
    "requestFingerprint" TEXT NOT NULL,
    "inputJson" JSONB NOT NULL DEFAULT '{}',
    "outputJson" JSONB,
    "failureClass" TEXT,
    "provenanceKind" TEXT NOT NULL,
    "leaseOwner" TEXT,
    "leaseToken" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "claimedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerAiExecutionRecord_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomerAiExecutionRecord_publicId_key" ON "CustomerAiExecutionRecord"("publicId");
CREATE UNIQUE INDEX "CustomerAiExecutionRecord_customerAccountId_idempotencyKey_key" ON "CustomerAiExecutionRecord"("customerAccountId", "idempotencyKey");
CREATE INDEX "CustomerAiExecutionRecord_status_leaseExpiresAt_idx" ON "CustomerAiExecutionRecord"("status", "leaseExpiresAt");
CREATE INDEX "CustomerAiExecutionRecord_customerAccountId_createdAt_idx" ON "CustomerAiExecutionRecord"("customerAccountId", "createdAt");
ALTER TABLE "CustomerAiExecutionRecord" ADD CONSTRAINT "CustomerAiExecutionRecord_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CustomerAiExecutionRecord" ADD CONSTRAINT "CustomerAiExecutionRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "CustomerAiEmployee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CustomerAiAccountBudgetCounter" (
    "customerAccountId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "reservedSubunits" INTEGER NOT NULL DEFAULT 0,
    "executionCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerAiAccountBudgetCounter_pkey" PRIMARY KEY ("customerAccountId","periodKey")
);
ALTER TABLE "CustomerAiAccountBudgetCounter" ADD CONSTRAINT "CustomerAiAccountBudgetCounter_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AutomationWorkerHeartbeat" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "customerAccountId" TEXT,
    "claimedJobs" INTEGER NOT NULL DEFAULT 0,
    "completedJobs" INTEGER NOT NULL DEFAULT 0,
    "detailJson" JSONB NOT NULL DEFAULT '{}',
    "heartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AutomationWorkerHeartbeat_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AutomationWorkerHeartbeat_workerId_heartbeatAt_idx" ON "AutomationWorkerHeartbeat"("workerId", "heartbeatAt");
ALTER TABLE "AutomationWorkerHeartbeat" ADD CONSTRAINT "AutomationWorkerHeartbeat_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;