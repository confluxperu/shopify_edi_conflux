/*
  Warnings:

  - A unique constraint covering the columns `[shop]` on the table `ApiToken` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ApiToken_shop_key" ON "ApiToken"("shop");
