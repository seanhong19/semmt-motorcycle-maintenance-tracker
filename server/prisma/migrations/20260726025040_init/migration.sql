-- CreateTable
CREATE TABLE "user" (
    "id" UUID NOT NULL,
    "user_name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "user_contact" TEXT NOT NULL,
    "user_birthdate" DATE NOT NULL,
    "location" TEXT,
    "profile_picture" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motorcycle" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plate_number" TEXT NOT NULL,
    "motorcycle_type" TEXT NOT NULL,
    "current_mileage" INTEGER NOT NULL,
    "avg_km_per_day" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motorcycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_interval" (
    "id" UUID NOT NULL,
    "motorcycle_id" UUID NOT NULL,
    "item_name" TEXT NOT NULL,
    "interval_km" INTEGER NOT NULL,
    "last_service_mileage" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_interval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workshop" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "workshop_name" TEXT NOT NULL,
    "workshop_address" TEXT NOT NULL,
    "workshop_contact" TEXT NOT NULL,
    "workshop_working_hour" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workshop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service" (
    "id" UUID NOT NULL,
    "motorcycle_id" UUID NOT NULL,
    "workshop_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "service_mileage" INTEGER NOT NULL,
    "invoice_photo" TEXT,
    "total_cost" DECIMAL(10,2) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_user_email_key" ON "user"("user_email");

-- CreateIndex
CREATE UNIQUE INDEX "motorcycle_plate_number_key" ON "motorcycle"("plate_number");

-- AddForeignKey
ALTER TABLE "motorcycle" ADD CONSTRAINT "motorcycle_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_interval" ADD CONSTRAINT "service_interval_motorcycle_id_fkey" FOREIGN KEY ("motorcycle_id") REFERENCES "motorcycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workshop" ADD CONSTRAINT "workshop_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service" ADD CONSTRAINT "service_motorcycle_id_fkey" FOREIGN KEY ("motorcycle_id") REFERENCES "motorcycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service" ADD CONSTRAINT "service_workshop_id_fkey" FOREIGN KEY ("workshop_id") REFERENCES "workshop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
