-- CreateEnum
CREATE TYPE "AdjustRule" AS ENUM ('IPCA', 'INPC', 'IGPM', 'FIXO');

-- AlterTable
ALTER TABLE "contract" ADD COLUMN     "adjustBy" "AdjustRule",
ADD COLUMN     "adjustPercent" INTEGER;

-- CreateTable
CREATE TABLE "quote" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "forEndsOn" DATE NOT NULL,
    "supplier" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "billing" "Billing" NOT NULL,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "index_rate" (
    "index" "AdjustRule" NOT NULL,
    "month" TEXT NOT NULL,
    "percent" INTEGER NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "index_rate_pkey" PRIMARY KEY ("index")
);

-- CreateIndex
CREATE INDEX "quote_contractId_forEndsOn_idx" ON "quote"("contractId", "forEndsOn");

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote" ADD CONSTRAINT "quote_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

