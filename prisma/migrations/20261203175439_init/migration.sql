-- CreateTable
CREATE TABLE "VoteRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "treeId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "fixed" BOOLEAN NOT NULL,
    "actualCostMinor" INTEGER,
    "currency" TEXT,
    "voterHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ResolutionAggregate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "treeId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "totalReports" INTEGER NOT NULL DEFAULT 0,
    "fixedCount" INTEGER NOT NULL DEFAULT 0,
    "notFixedCount" INTEGER NOT NULL DEFAULT 0,
    "costReportCount" INTEGER NOT NULL DEFAULT 0,
    "costSumMinorUsd" INTEGER NOT NULL DEFAULT 0,
    "costSumMinorGbp" INTEGER NOT NULL DEFAULT 0,
    "needsEditorialReview" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "VoteRecord_treeId_nodeId_idx" ON "VoteRecord"("treeId", "nodeId");

-- CreateIndex
CREATE INDEX "VoteRecord_createdAt_idx" ON "VoteRecord"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VoteRecord_treeId_nodeId_voterHash_key" ON "VoteRecord"("treeId", "nodeId", "voterHash");

-- CreateIndex
CREATE INDEX "ResolutionAggregate_needsEditorialReview_idx" ON "ResolutionAggregate"("needsEditorialReview");

-- CreateIndex
CREATE UNIQUE INDEX "ResolutionAggregate_treeId_nodeId_key" ON "ResolutionAggregate"("treeId", "nodeId");
