/*
  Warnings:

  - A unique constraint covering the columns `[id,companyId]` on the table `Invoice` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Invoice_id_companyId_idx";

-- DropIndex
DROP INDEX "Invoice_invoiceNumber_companyId_key";

-- CreateIndex
CREATE INDEX "Invoice_companyId_idx" ON "Invoice"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_id_companyId_key" ON "Invoice"("id", "companyId");
