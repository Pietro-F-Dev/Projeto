-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('GRATIS', 'PRO', 'EMPRESA');

-- As empresas que já existem ficam sem limite. As novas começam no Grátis.
ALTER TABLE "company" ADD COLUMN "plan" "Plan" NOT NULL DEFAULT 'EMPRESA';
ALTER TABLE "company" ALTER COLUMN "plan" SET DEFAULT 'GRATIS';
