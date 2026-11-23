-- AlterTable
ALTER TABLE "Order"
  ADD COLUMN "publicToken" TEXT,
  ADD COLUMN "paidAt" TIMESTAMP(3),
  ADD COLUMN "paidByAdminId" TEXT,
  ADD COLUMN "inPreparationAt" TIMESTAMP(3),
  ADD COLUMN "shippedAt" TIMESTAMP(3),
  ADD COLUMN "deliveredAt" TIMESTAMP(3),
  ADD COLUMN "canceledAt" TIMESTAMP(3);

-- Backfill existing rows (legacy/dev) with unique tokens
UPDATE "Order"
SET "publicToken" = md5(random()::text || clock_timestamp()::text || id::text)
WHERE "publicToken" IS NULL;

ALTER TABLE "Order" ALTER COLUMN "publicToken" SET NOT NULL;

CREATE UNIQUE INDEX "Order_publicToken_key" ON "Order"("publicToken");
