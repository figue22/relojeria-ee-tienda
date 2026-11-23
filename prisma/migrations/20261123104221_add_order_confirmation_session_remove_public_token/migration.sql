-- CreateTable
CREATE TABLE "OrderConfirmationSession" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderConfirmationSession_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderConfirmationSession_orderId_idx" ON "OrderConfirmationSession"("orderId");
CREATE INDEX "OrderConfirmationSession_expiresAt_idx" ON "OrderConfirmationSession"("expiresAt");

ALTER TABLE "OrderConfirmationSession"
  ADD CONSTRAINT "OrderConfirmationSession_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Drop old public token access
DROP INDEX IF EXISTS "Order_publicToken_key";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "publicToken";
