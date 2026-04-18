-- AlterTable
ALTER TABLE "Unit" ADD COLUMN     "availableFrom" TIMESTAMP(3),
ADD COLUMN     "hasBalcony" BOOLEAN DEFAULT false,
ADD COLUMN     "isFurnished" BOOLEAN DEFAULT false,
ADD COLUMN     "leaseTermMonths" INTEGER,
ADD COLUMN     "parkingSpaces" INTEGER;
