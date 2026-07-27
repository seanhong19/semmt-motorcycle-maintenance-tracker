-- AlterTable
ALTER TABLE "motorcycle" ADD COLUMN     "last_nudged_at" TIMESTAMP(3),
ADD COLUMN     "mileage_updated_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "service_interval" ADD COLUMN     "last_notified_at" TIMESTAMP(3),
ADD COLUMN     "last_notified_status" TEXT;
