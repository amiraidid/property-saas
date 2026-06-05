/*
  Warnings:

  - You are about to drop the `PaidMonths` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "PaidMonths" DROP CONSTRAINT "PaidMonths_paymentId_fkey";

-- DropIndex
DROP INDEX "Invoice_companyId_idx";

-- DropIndex
DROP INDEX "Payment_companyId_idx";

-- DropTable
DROP TABLE "PaidMonths";

-- CreateIndex
CREATE INDEX "Invoice_id_companyId_idx" ON "Invoice"("id", "companyId");

-- CreateIndex
CREATE INDEX "Payment_companyId_receiptNumber_idx" ON "Payment"("companyId", "receiptNumber");
