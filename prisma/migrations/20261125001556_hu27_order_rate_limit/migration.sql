-- CreateTable
CREATE TABLE "OrderRateLimitHit" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderRateLimitHit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderRateLimitHit_keyHash_createdAt_idx" ON "OrderRateLimitHit"("keyHash", "createdAt");
