-- O projeto trocou ordens de serviço por contratos. As contas e as empresas continuam.

-- A demonstração é montada de novo na próxima entrada.
DELETE FROM "company" WHERE "id" = 'demo';
DELETE FROM "user" WHERE "email" LIKE '%@demo.invalid';

ALTER TYPE "Role" RENAME VALUE 'DONO' TO 'ADMIN';
ALTER TYPE "Role" RENAME VALUE 'ATENDENTE' TO 'GESTOR';
ALTER TYPE "Role" RENAME VALUE 'TECNICO' TO 'LEITOR';

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('IMOVEL', 'INTERNET_TELEFONE', 'SISTEMAS', 'SEGUROS', 'SERVICOS', 'EQUIPAMENTOS', 'OUTROS');

-- CreateEnum
CREATE TYPE "Billing" AS ENUM ('MENSAL', 'ANUAL');

-- CreateEnum
CREATE TYPE "ContractDecision" AS ENUM ('NENHUMA', 'RENEGOCIAR', 'ENCERRAR');

-- CreateEnum
CREATE TYPE "ContractEventType" AS ENUM ('CRIADO', 'EDITADO', 'RENOVADO', 'RENEGOCIACAO', 'ENCERRAMENTO', 'REABERTO', 'NOTA');

-- DropForeignKey
ALTER TABLE "customer" DROP CONSTRAINT "customer_companyId_fkey";

-- DropForeignKey
ALTER TABLE "device" DROP CONSTRAINT "device_companyId_fkey";

-- DropForeignKey
ALTER TABLE "device" DROP CONSTRAINT "device_customerId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_companyId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_customerId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_assigneeId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_warrantyOfId_fkey";

-- DropForeignKey
ALTER TABLE "service_order" DROP CONSTRAINT "service_order_createdById_fkey";

-- DropForeignKey
ALTER TABLE "order_event" DROP CONSTRAINT "order_event_companyId_fkey";

-- DropForeignKey
ALTER TABLE "order_event" DROP CONSTRAINT "order_event_orderId_fkey";

-- DropForeignKey
ALTER TABLE "order_event" DROP CONSTRAINT "order_event_authorId_fkey";

-- AlterTable
ALTER TABLE "company" DROP COLUMN "nextOrderNumber";

-- DropTable
DROP TABLE "customer";

-- DropTable
DROP TABLE "device";

-- DropTable
DROP TABLE "service_order";

-- DropTable
DROP TABLE "order_event";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "OrderEventType";

-- CreateTable
CREATE TABLE "contract" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "supplier" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "amountCents" INTEGER,
    "billing" "Billing" NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "noticeDays" INTEGER NOT NULL,
    "decideBy" DATE NOT NULL,
    "autoRenews" BOOLEAN NOT NULL,
    "decision" "ContractDecision" NOT NULL DEFAULT 'NENHUMA',
    "ownerId" TEXT,
    "documentUrl" TEXT,
    "notes" TEXT,
    "search" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_period" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "amountCents" INTEGER,
    "billing" "Billing" NOT NULL,

    CONSTRAINT "contract_period_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_event" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "type" "ContractEventType" NOT NULL,
    "text" TEXT,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contract_companyId_decideBy_idx" ON "contract"("companyId", "decideBy");

-- CreateIndex
CREATE UNIQUE INDEX "contract_companyId_requestId_key" ON "contract"("companyId", "requestId");

-- CreateIndex
CREATE INDEX "contract_period_contractId_idx" ON "contract_period"("contractId");

-- CreateIndex
CREATE INDEX "contract_event_contractId_createdAt_idx" ON "contract_event"("contractId", "createdAt");

-- AddForeignKey
ALTER TABLE "contract" ADD CONSTRAINT "contract_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract" ADD CONSTRAINT "contract_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract" ADD CONSTRAINT "contract_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_period" ADD CONSTRAINT "contract_period_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_event" ADD CONSTRAINT "contract_event_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_event" ADD CONSTRAINT "contract_event_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_event" ADD CONSTRAINT "contract_event_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

