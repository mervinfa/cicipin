-- AlterTable
ALTER TABLE "PreOrder" ADD COLUMN     "escrowStatus" TEXT NOT NULL DEFAULT 'NONE',
ADD COLUMN     "releasedAt" TIMESTAMP(3);
