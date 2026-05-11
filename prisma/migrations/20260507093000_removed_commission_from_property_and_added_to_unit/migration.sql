/*
  Warnings:

  - You are about to drop the column `commission` on the `Property` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Property" DROP COLUMN "commission";

-- AlterTable
ALTER TABLE "Unit" ADD COLUMN     "commission" INTEGER;
