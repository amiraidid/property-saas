/*
  Warnings:

  - You are about to drop the column `paidMonth` on the `Payment` table. All the data in the column will be lost.
  - You are about to drop the `PaymentAllocation` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "PaymentAllocation" DROP CONSTRAINT "PaymentAllocation_paymentId_fkey";

-- AlterTable
ALTER TABLE "Payment" DROP COLUMN "paidMonth";

-- DropTable
DROP TABLE "PaymentAllocation";

-- CreateTable
CREATE TABLE "PaidMonths" (
    "id" TEXT NOT NULL,
    "monthDate" TIMESTAMP(3) NOT NULL,
    "paidAmount" DECIMAL(10,2) NOT NULL,
    "paymentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaidMonths_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PaidMonths" ADD CONSTRAINT "PaidMonths_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
