-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UnitStatus" ADD VALUE 'RESERVED';
ALTER TYPE "UnitStatus" ADD VALUE 'UNDER_RENOVATION';
ALTER TYPE "UnitStatus" ADD VALUE 'UNAVAILABLE';
ALTER TYPE "UnitStatus" ADD VALUE 'LISTED';
ALTER TYPE "UnitStatus" ADD VALUE 'OFF_MARKET';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UnitType" ADD VALUE 'BED_SITTER';
ALTER TYPE "UnitType" ADD VALUE 'ROOM';
ALTER TYPE "UnitType" ADD VALUE 'HOUSE';
ALTER TYPE "UnitType" ADD VALUE 'VILLA';
ALTER TYPE "UnitType" ADD VALUE 'DUPLEX';
ALTER TYPE "UnitType" ADD VALUE 'TOWNHOUSE';
ALTER TYPE "UnitType" ADD VALUE 'PENTHOUSE';
ALTER TYPE "UnitType" ADD VALUE 'OFFICE';
ALTER TYPE "UnitType" ADD VALUE 'SHOP';
ALTER TYPE "UnitType" ADD VALUE 'WAREHOUSE';
ALTER TYPE "UnitType" ADD VALUE 'SHOWROOM';
ALTER TYPE "UnitType" ADD VALUE 'RESTAURANT_SPACE';
ALTER TYPE "UnitType" ADD VALUE 'KIOSK';
ALTER TYPE "UnitType" ADD VALUE 'CO_WORKING_SPACE';
ALTER TYPE "UnitType" ADD VALUE 'LIVE_WORK_UNIT';
