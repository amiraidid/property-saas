/*
  Warnings:

  - The values [BED_SITTER] on the enum `UnitType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "UnitType_new" AS ENUM ('APARTMENT', 'STUDIO', 'ROOM', 'HOUSE', 'VILLA', 'OFFICE', 'SHOP');
ALTER TABLE "public"."Unit" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "Unit" ALTER COLUMN "type" TYPE "UnitType_new" USING ("type"::text::"UnitType_new");
ALTER TYPE "UnitType" RENAME TO "UnitType_old";
ALTER TYPE "UnitType_new" RENAME TO "UnitType";
DROP TYPE "public"."UnitType_old";
ALTER TABLE "Unit" ALTER COLUMN "type" SET DEFAULT 'APARTMENT';
COMMIT;

-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "commission" INTEGER;
