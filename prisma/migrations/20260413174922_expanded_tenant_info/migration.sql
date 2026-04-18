/*
  Warnings:

  - Added the required column `address` to the `Tenant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `city` to the `Tenant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `nationality` to the `Tenant` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "address" TEXT NOT NULL,
ADD COLUMN     "city" TEXT NOT NULL,
ADD COLUMN     "nationality" TEXT NOT NULL;
