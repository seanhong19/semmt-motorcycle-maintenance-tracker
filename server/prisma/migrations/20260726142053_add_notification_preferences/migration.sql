-- AlterTable
ALTER TABLE "user" ADD COLUMN     "notify_email" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notify_service_due" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notify_service_overdue" BOOLEAN NOT NULL DEFAULT true;
