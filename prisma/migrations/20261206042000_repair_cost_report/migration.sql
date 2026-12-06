-- CreateTable
CREATE TABLE "RepairCostReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "appliance" TEXT NOT NULL,
    "brand" TEXT,
    "faultCategory" TEXT NOT NULL,
    "errorCode" TEXT,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "diyOrPro" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voterHash" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "RepairCostReport_appliance_faultCategory_country_city_voterHash_key" ON "RepairCostReport"("appliance", "faultCategory", "country", "city", "voterHash");

-- CreateIndex
CREATE INDEX "RepairCostReport_appliance_faultCategory_country_currency_city_amountMinor_idx" ON "RepairCostReport"("appliance", "faultCategory", "country", "currency", "city", "amountMinor");

-- CreateIndex
CREATE INDEX "RepairCostReport_appliance_faultCategory_country_currency_amountMinor_idx" ON "RepairCostReport"("appliance", "faultCategory", "country", "currency", "amountMinor");

-- CreateIndex
CREATE INDEX "RepairCostReport_createdAt_idx" ON "RepairCostReport"("createdAt");
