-- CreateTable
CREATE TABLE "BillingConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "receiptSeries" TEXT NOT NULL DEFAULT 'B001',
    "invoiceSeries" TEXT NOT NULL DEFAULT 'F001',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ApiToken" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "apiName" TEXT NOT NULL,
    "clientId" TEXT,
    "secretKey" TEXT,
    "webhookType" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ApiToken" ("apiName", "clientId", "createdAt", "id", "secretKey", "shop", "updatedAt", "webhookType") SELECT "apiName", "clientId", "createdAt", "id", "secretKey", "shop", "updatedAt", "webhookType" FROM "ApiToken";
DROP TABLE "ApiToken";
ALTER TABLE "new_ApiToken" RENAME TO "ApiToken";
CREATE UNIQUE INDEX "ApiToken_shop_key" ON "ApiToken"("shop");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "BillingConfig_shop_key" ON "BillingConfig"("shop");
