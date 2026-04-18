/*
  Warnings:

  - You are about to drop the column `name` on the `Landlord` table. All the data in the column will be lost.
  - Added the required column `address` to the `Landlord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `city` to the `Landlord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `firstName` to the `Landlord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `Landlord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `middleName` to the `Landlord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `nationality` to the `Landlord` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Landlord" DROP COLUMN "name",
ADD COLUMN     "address" TEXT NOT NULL,
ADD COLUMN     "city" TEXT NOT NULL,
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "lastName" TEXT NOT NULL,
ADD COLUMN     "middleName" TEXT NOT NULL,
ADD COLUMN     "nationality" TEXT NOT NULL;
