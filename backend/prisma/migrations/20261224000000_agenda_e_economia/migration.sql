-- AlterTable
ALTER TABLE "membership" ADD COLUMN     "calendarTokenHash" TEXT;

-- AlterTable
ALTER TABLE "contract" ADD COLUMN     "proposedCents" INTEGER;

-- AlterTable
ALTER TABLE "contract_period" ADD COLUMN     "proposedCents" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "membership_calendarTokenHash_key" ON "membership"("calendarTokenHash");
