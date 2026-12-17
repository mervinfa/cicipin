-- DropIndex
DROP INDEX "menu_name_trgm_idx";

-- DropIndex
DROP INDEX "menu_tags_gin_idx";

-- DropIndex
DROP INDEX "vendor_name_trgm_idx";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "birthDate" TIMESTAMP(3),
ADD COLUMN     "gender" TEXT;
