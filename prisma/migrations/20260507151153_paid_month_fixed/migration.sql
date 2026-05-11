/*
  Warnings:

  - You are about to drop the column `PaidMonths` on the `Payment` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Payment" DROP COLUMN "PaidMonths",
ADD COLUMN     "paidMonths" TIMESTAMP(3)[];
